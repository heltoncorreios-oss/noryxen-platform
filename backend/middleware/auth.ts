import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { queryOne } from '../config/db.ts';

const FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getSigningSecret(): string {
  return process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : FALLBACK_SECRET;
}

export interface AdminUserPayload {
  id: number;
  name: string;
  email: string;
  role: string;
}

interface TokenClaims extends AdminUserPayload {
  iat: number;
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  admin?: AdminUserPayload;
}

export function hashPassword(password: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) return reject(err);
      resolve(`${salt}:${derivedKey.toString('hex')}`);
    });
  });
}

export function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const parts = storedHash.split(':');
    if (parts.length !== 2) return resolve(false);
    const [salt, expectedHex] = parts;
    if (!salt || !expectedHex) return resolve(false);

    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) return reject(err);
      const expectedBuf = Buffer.from(expectedHex, 'hex');
      if (expectedBuf.length !== derivedKey.length) return resolve(false);
      resolve(crypto.timingSafeEqual(derivedKey, expectedBuf));
    });
  });
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}

export function signAdminToken(admin: AdminUserPayload, ttlHours = 12): string {
  const now = Math.floor(Date.now() / 1000);
  const claims: TokenClaims = {
    ...admin,
    iat: now,
    exp: now + ttlHours * 3600,
  };
  const headerB64 = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'NXN' }));
  const payloadB64 = base64UrlEncode(JSON.stringify(claims));
  const data = `${headerB64}.${payloadB64}`;
  const signature = crypto
    .createHmac('sha256', getSigningSecret())
    .update(data)
    .digest('base64url');

  return `${data}.${signature}`;
}

export function verifyAdminToken(token: string): TokenClaims | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, signatureB64] = parts;
  if (!headerB64 || !payloadB64 || !signatureB64) return null;

  const data = `${headerB64}.${payloadB64}`;
  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(data)
    .digest('base64url');

  const sigBuf = Buffer.from(signatureB64);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const claims = JSON.parse(base64UrlDecode(payloadB64)) as TokenClaims;
    const now = Math.floor(Date.now() / 1000);
    if (!claims.id || !claims.email || claims.exp < now) {
      return null;
    }
    return claims;
  } catch {
    return null;
  }
}

export async function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Autenticação administrativa necessária.' });
      return;
    }

    const token = authHeader.slice(7).trim();
    const claims = verifyAdminToken(token);
    if (!claims) {
      res.status(401).json({ error: 'Sessão inválida ou expirada.' });
      return;
    }

    const dbAdmin = await queryOne<{
      id: number;
      name: string;
      email: string;
      role: string;
      active: number;
    }>('SELECT id, name, email, role, active FROM admins WHERE id = ? LIMIT 1', [claims.id]);

    if (!dbAdmin || Number(dbAdmin.active) !== 1) {
      res.status(401).json({ error: 'Conta administrativa inativa ou removida.' });
      return;
    }

    req.admin = {
      id: Number(dbAdmin.id),
      name: String(dbAdmin.name),
      email: String(dbAdmin.email),
      role: String(dbAdmin.role),
    };
    next();
  } catch (error) {
    console.error('Erro na verificação de autenticação:', error);
    res.status(500).json({ error: 'Falha ao validar sessão administrativa.' });
  }
}
