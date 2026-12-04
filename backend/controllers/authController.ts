import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import { execute, query, queryOne } from '../config/db.ts';
import {
  hashPassword,
  signAdminToken,
  verifyPassword,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { isValidEmail, sanitizeText } from '../utils/security.ts';

function hasBootstrapEnv(): boolean {
  return Boolean(
    process.env.ADMIN_BOOTSTRAP_EMAIL &&
    process.env.ADMIN_BOOTSTRAP_PASSWORD &&
    process.env.ADMIN_BOOTSTRAP_PASSWORD.length >= 6
  );
}

function timingSafeEqualStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export async function getAuthStatus(_req: Request, res: Response): Promise<void> {
  try {
    const row = await queryOne<{ total: number }>('SELECT COUNT(*) AS total FROM admins');
    const count = Number(row?.total ?? 0);
    const needsSetup = count === 0 && !hasBootstrapEnv();
    res.json({ needsSetup });
  } catch (error) {
    console.error('Erro ao consultar status de autenticação:', error);
    res.status(500).json({ error: 'Erro ao verificar status de configuração.' });
  }
}

export async function setupInitialAdmin(req: Request, res: Response): Promise<void> {
  try {
    if (hasBootstrapEnv()) {
      res.status(403).json({
        error: 'O acesso inicial está configurado via variáveis de ambiente do servidor.',
      });
      return;
    }

    const countRow = await queryOne<{ total: number }>('SELECT COUNT(*) AS total FROM admins');
    if (Number(countRow?.total ?? 0) > 0) {
      res.status(403).json({ error: 'Administrador inicial já configurado.' });
      return;
    }

    const name = sanitizeText(req.body?.name, 120);
    const email = sanitizeText(req.body?.email, 190).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2) {
      res.status(400).json({ error: 'Informe um nome válido com ao menos 2 caracteres.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Informe um e-mail válido.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'A senha deve possuir no mínimo 8 caracteres.' });
      return;
    }

    const passwordHash = await hashPassword(password);
    const result = await execute(
      'INSERT INTO admins (name, email, password_hash, role, active) VALUES (?, ?, ?, ?, ?)',
      [name, email, passwordHash, 'admin', 1]
    );

    const adminPayload = {
      id: result.insertId,
      name,
      email,
      role: 'admin',
    };

    const token = signAdminToken(adminPayload);
    res.status(201).json({ token, admin: adminPayload });
  } catch (error) {
    console.error('Erro no cadastro inicial do administrador:', error);
    res.status(500).json({ error: 'Não foi possível criar o administrador inicial.' });
  }
}

export async function loginAdmin(req: Request, res: Response): Promise<void> {
  try {
    const email = sanitizeText(req.body?.email, 190).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Informe e-mail e senha válidos.' });
      return;
    }

    // Environment bootstrap override (optional Hostinger env-driven credential)
    if (hasBootstrapEnv()) {
      const envEmail = process.env.ADMIN_BOOTSTRAP_EMAIL!.trim().toLowerCase();
      const envPassword = process.env.ADMIN_BOOTSTRAP_PASSWORD!;
      if (
        timingSafeEqualStrings(email, envEmail) &&
        timingSafeEqualStrings(password, envPassword)
      ) {
        let adminRow = await queryOne<{
          id: number;
          name: string;
          email: string;
          role: string;
          active: number;
        }>('SELECT id, name, email, role, active FROM admins WHERE email = ? LIMIT 1', [envEmail]);

        if (!adminRow) {
          const passwordHash = await hashPassword(envPassword);
          const inserted = await execute(
            'INSERT INTO admins (name, email, password_hash, role, active) VALUES (?, ?, ?, ?, ?)',
            ['Administrador NORYXEN', envEmail, passwordHash, 'admin', 1]
          );
          adminRow = {
            id: inserted.insertId,
            name: 'Administrador NORYXEN',
            email: envEmail,
            role: 'admin',
            active: 1,
          };
        } else if (Number(adminRow.active) !== 1) {
          res.status(401).json({ error: 'Conta administrativa inativa.' });
          return;
        }

        const adminPayload = {
          id: Number(adminRow.id),
          name: String(adminRow.name),
          email: String(adminRow.email),
          role: String(adminRow.role),
        };
        const token = signAdminToken(adminPayload);
        res.json({ token, admin: adminPayload });
        return;
      }
    }

    const admin = await queryOne<{
      id: number;
      name: string;
      email: string;
      password_hash: string;
      role: string;
      active: number;
    }>(
      'SELECT id, name, email, password_hash, role, active FROM admins WHERE email = ? LIMIT 1',
      [email]
    );

    if (!admin || Number(admin.active) !== 1) {
      res.status(401).json({ error: 'Credenciais inválidas.' });
      return;
    }

    const passwordMatches = await verifyPassword(password, String(admin.password_hash));
    if (!passwordMatches) {
      res.status(401).json({ error: 'Credenciais inválidas.' });
      return;
    }

    const adminPayload = {
      id: Number(admin.id),
      name: String(admin.name),
      email: String(admin.email),
      role: String(admin.role),
    };
    const token = signAdminToken(adminPayload);
    res.json({ token, admin: adminPayload });
  } catch (error) {
    console.error('Erro ao autenticar administrador:', error);
    res.status(500).json({ error: 'Erro interno ao processar autenticação.' });
  }
}

export async function getCurrentAdmin(req: AuthenticatedRequest, res: Response): Promise<void> {
  res.json({ admin: req.admin });
}

export async function changeAdminPassword(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    if (!req.admin) {
      res.status(401).json({ error: 'Não autenticado.' });
      return;
    }

    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!currentPassword || newPassword.length < 8) {
      res.status(400).json({
        error: 'Informe a senha atual e uma nova senha com no mínimo 8 caracteres.',
      });
      return;
    }

    const row = await queryOne<{ password_hash: string }>(
      'SELECT password_hash FROM admins WHERE id = ? LIMIT 1',
      [req.admin.id]
    );

    if (!row) {
      res.status(404).json({ error: 'Administrador não encontrado.' });
      return;
    }

    const valid = await verifyPassword(currentPassword, String(row.password_hash));
    if (!valid) {
      res.status(401).json({ error: 'Senha atual incorreta.' });
      return;
    }

    const newHash = await hashPassword(newPassword);
    await execute("UPDATE admins SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", [
      newHash,
      req.admin.id,
    ]);

    res.json({ message: 'Senha atualizada com sucesso.' });
  } catch (error) {
    console.error('Erro ao alterar senha:', error);
    res.status(500).json({ error: 'Falha ao atualizar a senha.' });
  }
}

export async function listAdmins(_req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const admins = await query<{
      id: number;
      name: string;
      email: string;
      role: string;
      active: number;
      created_at: string;
    }>('SELECT id, name, email, role, active, created_at FROM admins ORDER BY id ASC');
    res.json({ admins });
  } catch (error) {
    console.error('Erro ao listar administradores:', error);
    res.status(500).json({ error: 'Falha ao listar administradores.' });
  }
}

export async function createAdmin(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const name = sanitizeText(req.body?.name, 120);
    const email = sanitizeText(req.body?.email, 190).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2 || !isValidEmail(email) || password.length < 8) {
      res.status(400).json({
        error: 'Informe nome válido, e-mail válido e senha com no mínimo 8 caracteres.',
      });
      return;
    }

    const existing = await queryOne<{ id: number }>(
      'SELECT id FROM admins WHERE email = ? LIMIT 1',
      [email]
    );
    if (existing) {
      res.status(409).json({ error: 'Já existe um administrador cadastrado com este e-mail.' });
      return;
    }

    const passwordHash = await hashPassword(password);
    const result = await execute(
      'INSERT INTO admins (name, email, password_hash, role, active) VALUES (?, ?, ?, ?, ?)',
      [name, email, passwordHash, 'admin', 1]
    );

    res.status(201).json({
      admin: {
        id: result.insertId,
        name,
        email,
        role: 'admin',
        active: 1,
      },
    });
  } catch (error) {
    console.error('Erro ao criar administrador:', error);
    res.status(500).json({ error: 'Não foi possível criar o administrador.' });
  }
}
