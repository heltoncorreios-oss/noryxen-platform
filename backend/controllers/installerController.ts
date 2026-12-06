import type { Response } from 'express';
import { execute, queryOne } from '../config/db.ts';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import { normalizeReleaseDate, sanitizeText, validateSafeUrl } from '../utils/security.ts';

export async function createInstallerRelease(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const solutionId = Number(req.params.id);
    if (!Number.isInteger(solutionId) || solutionId <= 0) {
      res.status(400).json({ error: 'ID de solução inválido.' });
      return;
    }

    const solution = await queryOne<{ id: number; name: string }>(
      'SELECT id, name FROM solutions WHERE id = ? LIMIT 1',
      [solutionId]
    );
    if (!solution) {
      res.status(404).json({ error: 'Solução não encontrada.' });
      return;
    }

    const fileName = sanitizeText(req.body?.file_name, 255);
    const version = sanitizeText(req.body?.version, 40);
    const fileSize = sanitizeText(req.body?.file_size, 40);
    const dateCheck = normalizeReleaseDate(req.body?.release_date);
    const changelog = sanitizeText(req.body?.changelog, 2500);
    const checksum = sanitizeText(req.body?.checksum_sha256, 128);
    const markAsLatest = req.body?.is_latest !== false;

    if (!fileName || !version || !fileSize) {
      res.status(400).json({
        error: 'Nome do arquivo, versão e tamanho são obrigatórios.',
      });
      return;
    }

    if (!dateCheck.valid) {
      res.status(400).json({ error: dateCheck.error });
      return;
    }
    const releaseDate = dateCheck.value;

    const urlCheck = validateSafeUrl(req.body?.public_url);
    if (!urlCheck.valid) {
      res.status(400).json({ error: urlCheck.error });
      return;
    }

    if (markAsLatest) {
      await execute('UPDATE installers SET is_latest = 0 WHERE solution_id = ?', [solutionId]);
    }

    const inserted = await execute(
      `INSERT INTO installers
        (solution_id, file_name, version, file_size, release_date, public_url, changelog, checksum_sha256, is_latest)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        solutionId,
        fileName,
        version,
        fileSize,
        releaseDate,
        urlCheck.value,
        changelog || null,
        checksum || null,
        markAsLatest ? 1 : 0,
      ]
    );

    if (markAsLatest) {
      await execute(
        'UPDATE solutions SET version = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [version, solutionId]
      );
    }

    await execute(
      `INSERT INTO version_history (solution_id, installer_id, version, release_notes, created_by)
       VALUES (?, ?, ?, ?, ?)`,
      [
        solutionId,
        inserted.insertId,
        version,
        changelog || `Atualização do instalador ${fileName} (v${version}).`,
        req.admin?.id ?? null,
      ]
    );

    const created = await queryOne(
      'SELECT id, solution_id, file_name, version, file_size, release_date, public_url, changelog, checksum_sha256, is_latest, created_at, updated_at FROM installers WHERE id = ? LIMIT 1',
      [inserted.insertId]
    );

    res.status(201).json({ installer: created });
  } catch (error) {
    console.error('Erro ao registrar instalador:', error);
    res.status(500).json({ error: 'Não foi possível registrar o instalador.' });
  }
}

export async function updateInstaller(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const installerId = Number(req.params.installerId);
    if (!Number.isInteger(installerId) || installerId <= 0) {
      res.status(400).json({ error: 'ID de instalador inválido.' });
      return;
    }

    const existing = await queryOne<{ id: number; solution_id: number }>(
      'SELECT id, solution_id FROM installers WHERE id = ? LIMIT 1',
      [installerId]
    );
    if (!existing) {
      res.status(404).json({ error: 'Instalador não encontrado.' });
      return;
    }

    const fileName = sanitizeText(req.body?.file_name, 255);
    const version = sanitizeText(req.body?.version, 40);
    const fileSize = sanitizeText(req.body?.file_size, 40);
    const dateCheck = normalizeReleaseDate(req.body?.release_date);
    const changelog = sanitizeText(req.body?.changelog, 2500);
    const checksum = sanitizeText(req.body?.checksum_sha256, 128);
    const isLatest = req.body?.is_latest !== false;

    if (!fileName || !version || !fileSize) {
      res.status(400).json({ error: 'Nome do arquivo, versão e tamanho são obrigatórios.' });
      return;
    }

    if (!dateCheck.valid) {
      res.status(400).json({ error: dateCheck.error });
      return;
    }
    const releaseDate = dateCheck.value;

    const urlCheck = validateSafeUrl(req.body?.public_url);
    if (!urlCheck.valid) {
      res.status(400).json({ error: urlCheck.error });
      return;
    }

    if (isLatest) {
      await execute('UPDATE installers SET is_latest = 0 WHERE solution_id = ?', [
        Number(existing.solution_id),
      ]);
      await execute(
        'UPDATE solutions SET version = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [version, Number(existing.solution_id)]
      );
    }

    await execute(
      `UPDATE installers SET
        file_name = ?, version = ?, file_size = ?, release_date = ?,
        public_url = ?, changelog = ?, checksum_sha256 = ?, is_latest = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        fileName,
        version,
        fileSize,
        releaseDate,
        urlCheck.value,
        changelog || null,
        checksum || null,
        isLatest ? 1 : 0,
        installerId,
      ]
    );

    const updated = await queryOne(
      'SELECT id, solution_id, file_name, version, file_size, release_date, public_url, changelog, checksum_sha256, is_latest, created_at, updated_at FROM installers WHERE id = ? LIMIT 1',
      [installerId]
    );

    res.json({ installer: updated });
  } catch (error) {
    console.error('Erro ao atualizar instalador:', error);
    res.status(500).json({ error: 'Não foi possível atualizar o instalador.' });
  }
}

export async function updateInstallerUrl(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const installerId = Number(req.params.installerId);
    if (!Number.isInteger(installerId) || installerId <= 0) {
      res.status(400).json({ error: 'ID de instalador inválido.' });
      return;
    }

    const existing = await queryOne<{ id: number }>(
      'SELECT id FROM installers WHERE id = ? LIMIT 1',
      [installerId]
    );
    if (!existing) {
      res.status(404).json({ error: 'Instalador não encontrado.' });
      return;
    }

    const urlCheck = validateSafeUrl(req.body?.public_url);
    if (!urlCheck.valid) {
      res.status(400).json({ error: urlCheck.error });
      return;
    }

    await execute(
      'UPDATE installers SET public_url = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [urlCheck.value, installerId]
    );

    const updated = await queryOne(
      'SELECT id, solution_id, file_name, version, file_size, release_date, public_url, changelog, checksum_sha256, is_latest, created_at, updated_at FROM installers WHERE id = ? LIMIT 1',
      [installerId]
    );

    res.json({ installer: updated });
  } catch (error) {
    console.error('Erro ao atualizar URL do instalador:', error);
    res.status(500).json({ error: 'Não foi possível atualizar a URL do instalador.' });
  }
}

export async function deleteInstaller(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const installerId = Number(req.params.installerId);
    if (!Number.isInteger(installerId) || installerId <= 0) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }

    const result = await execute('DELETE FROM installers WHERE id = ?', [installerId]);
    if (result.affectedRows === 0) {
      res.status(404).json({ error: 'Instalador não encontrado.' });
      return;
    }

    res.json({ deleted: true, id: installerId });
  } catch (error) {
    console.error('Erro ao excluir instalador:', error);
    res.status(500).json({ error: 'Falha ao excluir o instalador.' });
  }
}

export async function addVersionHistoryEntry(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const solutionId = Number(req.params.id);
    if (!Number.isInteger(solutionId) || solutionId <= 0) {
      res.status(400).json({ error: 'ID de solução inválido.' });
      return;
    }

    const version = sanitizeText(req.body?.version, 40);
    const releaseNotes = sanitizeText(req.body?.release_notes, 2500);
    const updateSolutionVersion = req.body?.update_solution_version !== false;

    if (!version || !releaseNotes) {
      res.status(400).json({ error: 'Informe a versão e a descrição da atualização.' });
      return;
    }

    const inserted = await execute(
      `INSERT INTO version_history (solution_id, installer_id, version, release_notes, created_by)
       VALUES (?, NULL, ?, ?, ?)`,
      [solutionId, version, releaseNotes, req.admin?.id ?? null]
    );

    if (updateSolutionVersion) {
      await execute(
        'UPDATE solutions SET version = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [version, solutionId]
      );
    }

    res.status(201).json({
      entry: {
        id: inserted.insertId,
        solution_id: solutionId,
        installer_id: null,
        version,
        release_notes: releaseNotes,
        released_at: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Erro ao registrar histórico de versão:', error);
    res.status(500).json({ error: 'Falha ao registrar histórico de versão.' });
  }
}
