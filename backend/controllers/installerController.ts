import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Response } from 'express';
import { execute, queryOne } from '../config/db.ts';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import {
  ALLOWED_INSTALLER_PLATFORMS,
  type InstallerPlatform,
  normalizeReleaseDate,
  sanitizeApkFileName,
  sanitizeText,
  validateSafeUrl,
} from '../utils/security.ts';

const MAX_APK_BYTES = 250 * 1024 * 1024; // 250 MB

function parsePlatform(raw: unknown, fallback: InstallerPlatform = 'windows'): InstallerPlatform {
  if (typeof raw === 'string' && (ALLOWED_INSTALLER_PLATFORMS as readonly string[]).includes(raw)) {
    return raw as InstallerPlatform;
  }
  return fallback;
}

function decodeHeaderText(raw: string | string[] | undefined, maxLength: number): string {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (!val) return '';
  try {
    return sanitizeText(decodeURIComponent(val), maxLength);
  } catch {
    return sanitizeText(val, maxLength);
  }
}

function formatByteSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getDownloadsRoot(): string {
  const appRoot = process.env.NORYXEN_APP_ROOT || process.cwd();
  return path.resolve(appRoot, 'public', 'downloads');
}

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

    const solution = await queryOne<{
      id: number;
      name: string;
      publication_type: string;
    }>('SELECT id, name, publication_type FROM solutions WHERE id = ? LIMIT 1', [solutionId]);
    if (!solution) {
      res.status(404).json({ error: 'Solução não encontrada.' });
      return;
    }

    const platform = parsePlatform(
      req.body?.platform,
      solution.publication_type === 'android' ? 'android' : 'windows'
    );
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
      await execute('UPDATE installers SET is_latest = 0 WHERE solution_id = ? AND platform = ?', [
        solutionId,
        platform,
      ]);
    }

    const inserted = await execute(
      `INSERT INTO installers
        (solution_id, platform, file_name, version, file_size, release_date, public_url, changelog, checksum_sha256, is_latest)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        solutionId,
        platform,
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

    const shouldUpdateSolutionVersion =
      markAsLatest &&
      ((platform === 'windows' && solution.publication_type === 'windows') ||
        (platform === 'android' && solution.publication_type === 'android') ||
        req.body?.update_solution_version === true);

    if (shouldUpdateSolutionVersion) {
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
        changelog ||
          (platform === 'android'
            ? `Publicação do pacote APK ${fileName} (v${version}).`
            : `Atualização do instalador ${fileName} (v${version}).`),
        req.admin?.id ?? null,
      ]
    );

    const created = await queryOne(
      'SELECT id, solution_id, platform, file_name, version, file_size, release_date, public_url, changelog, checksum_sha256, is_latest, created_at, updated_at FROM installers WHERE id = ? LIMIT 1',
      [inserted.insertId]
    );

    res.status(201).json({ installer: created });
  } catch (error) {
    console.error('Erro ao registrar pacote:', error);
    res.status(500).json({ error: 'Não foi possível registrar o pacote.' });
  }
}

export async function uploadApkRelease(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const solutionId = Number(req.params.id);
  if (!Number.isInteger(solutionId) || solutionId <= 0) {
    res.status(400).json({ error: 'ID de solução inválido.' });
    return;
  }

  const solution = await queryOne<{
    id: number;
    name: string;
    slug: string;
    version: string;
    publication_type: string;
  }>(
    'SELECT id, name, slug, version, publication_type FROM solutions WHERE id = ? LIMIT 1',
    [solutionId]
  );
  if (!solution) {
    res.status(404).json({ error: 'Solução não encontrada.' });
    return;
  }

  const rawFileName = decodeHeaderText(req.headers['x-apk-filename'], 255);
  const safeFileName = sanitizeApkFileName(rawFileName || `${solution.slug}.apk`);
  const version =
    decodeHeaderText(req.headers['x-apk-version'], 40) || String(solution.version || '1.0.0');
  const changelog = decodeHeaderText(req.headers['x-apk-changelog'], 2500);
  const releaseDateHeader = decodeHeaderText(req.headers['x-apk-release-date'], 20);
  const dateCheck = normalizeReleaseDate(releaseDateHeader);
  if (!dateCheck.valid) {
    res.status(400).json({ error: dateCheck.error });
    return;
  }
  const releaseDate = dateCheck.value;
  const markAsLatest = decodeHeaderText(req.headers['x-apk-is-latest'], 10) !== 'false';
  const updateSolutionVersionHeader = decodeHeaderText(
    req.headers['x-apk-update-solution-version'],
    10
  );

  const downloadsDir = getDownloadsRoot();
  const apksDir = path.resolve(downloadsDir, 'apks');
  if (!fs.existsSync(apksDir)) {
    fs.mkdirSync(apksDir, { recursive: true });
  }

  const uniqueSuffix = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const baseSlug = safeFileName.replace(/\.apk$/i, '').slice(0, 80) || 'app';
  const storedFileName = `${baseSlug}_${uniqueSuffix}.apk`;
  const tempFilePath = path.resolve(apksDir, `.tmp_${uniqueSuffix}.apk`);
  const finalFilePath = path.resolve(apksDir, storedFileName);

  if (
    !tempFilePath.startsWith(apksDir + path.sep) ||
    !finalFilePath.startsWith(apksDir + path.sep)
  ) {
    res.status(400).json({ error: 'Nome de arquivo inválido.' });
    return;
  }

  let totalBytes = 0;
  const headerChunks: Buffer[] = [];
  let headerBytesCount = 0;
  const sha256 = crypto.createHash('sha256');
  const writeStream = fs.createWriteStream(tempFilePath);

  class UploadAbortError extends Error {
    status: number;
    constructor(status: number, message: string) {
      super(message);
      this.status = status;
    }
  }

  const cleanupTemp = async () => {
    try {
      writeStream.destroy();
    } catch {
      // ignore
    }
    if (fs.existsSync(tempFilePath)) {
      await fs.promises.unlink(tempFilePath).catch(() => {});
    }
  };

  try {
    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const fail = (err: unknown) => {
        if (settled) return;
        settled = true;
        reject(err);
      };

      writeStream.on('error', fail);
      req.on('aborted', () => {
        fail(new UploadAbortError(400, 'Envio do arquivo APK interrompido.'));
      });
      req.on('error', fail);

      req.on('data', (chunk: Buffer) => {
        if (settled) return;
        totalBytes += chunk.length;
        if (totalBytes > MAX_APK_BYTES) {
          req.destroy();
          fail(new UploadAbortError(413, 'O arquivo APK excede o limite máximo de 250 MB.'));
          return;
        }

        if (headerBytesCount < 4) {
          const needed = 4 - headerBytesCount;
          const slice = chunk.subarray(0, needed);
          headerChunks.push(slice);
          headerBytesCount += slice.length;
        }

        sha256.update(chunk);
        if (!writeStream.write(chunk)) {
          req.pause();
          writeStream.once('drain', () => req.resume());
        }
      });

      req.on('end', () => {
        writeStream.end(() => {
          if (!settled) {
            settled = true;
            resolve();
          }
        });
      });
    });

    if (totalBytes === 0) {
      await cleanupTemp();
      res.status(400).json({ error: 'Selecione um arquivo .apk válido para enviar.' });
      return;
    }

    // Verify ZIP magic bytes (PK\x03\x04) used by all valid Android .apk packages
    const magic = Buffer.concat(headerChunks);
    if (
      magic.length < 4 ||
      magic[0] !== 0x50 ||
      magic[1] !== 0x4b ||
      magic[2] !== 0x03 ||
      magic[3] !== 0x04
    ) {
      await cleanupTemp();
      res.status(400).json({
        error: 'Arquivo inválido. Envie um pacote Android .apk legítimo.',
      });
      return;
    }

    await fs.promises.rename(tempFilePath, finalFilePath);

    const fileSizeLabel = formatByteSize(totalBytes);
    const checksumHex = sha256.digest('hex');
    const publicUrl = `/downloads/apks/${storedFileName}`;

    if (markAsLatest) {
      await execute("UPDATE installers SET is_latest = 0 WHERE solution_id = ? AND platform = 'android'", [
        solutionId,
      ]);
    }

    const inserted = await execute(
      `INSERT INTO installers
        (solution_id, platform, file_name, version, file_size, release_date, public_url, changelog, checksum_sha256, is_latest)
       VALUES (?, 'android', ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        solutionId,
        safeFileName,
        version,
        fileSizeLabel,
        releaseDate,
        publicUrl,
        changelog || null,
        checksumHex,
        markAsLatest ? 1 : 0,
      ]
    );

    const shouldUpdateSolutionVersion =
      markAsLatest &&
      (solution.publication_type === 'android' || updateSolutionVersionHeader === 'true');

    if (shouldUpdateSolutionVersion) {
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
        changelog || `Armazenamento de pacote Android APK ${safeFileName} (v${version}).`,
        req.admin?.id ?? null,
      ]
    );

    const created = await queryOne(
      'SELECT id, solution_id, platform, file_name, version, file_size, release_date, public_url, changelog, checksum_sha256, is_latest, created_at, updated_at FROM installers WHERE id = ? LIMIT 1',
      [inserted.insertId]
    );

    res.status(201).json({ installer: created });
  } catch (error) {
    await cleanupTemp();
    if (error instanceof UploadAbortError) {
      res.status(error.status).json({ error: error.message });
      return;
    }
    console.error('Erro ao armazenar APK:', error);
    res.status(500).json({ error: 'Não foi possível armazenar o arquivo APK.' });
  }
}

export async function updateInstaller(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const installerId = Number(req.params.installerId);
    if (!Number.isInteger(installerId) || installerId <= 0) {
      res.status(400).json({ error: 'ID de pacote inválido.' });
      return;
    }

    const existing = await queryOne<{
      id: number;
      solution_id: number;
      platform: InstallerPlatform;
    }>('SELECT id, solution_id, platform FROM installers WHERE id = ? LIMIT 1', [installerId]);
    if (!existing) {
      res.status(404).json({ error: 'Pacote não encontrado.' });
      return;
    }

    const platform = parsePlatform(req.body?.platform, existing.platform || 'windows');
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

    const solRow = await queryOne<{ publication_type: string }>(
      'SELECT publication_type FROM solutions WHERE id = ? LIMIT 1',
      [Number(existing.solution_id)]
    );

    if (isLatest) {
      await execute('UPDATE installers SET is_latest = 0 WHERE solution_id = ? AND platform = ?', [
        Number(existing.solution_id),
        platform,
      ]);

      const shouldSyncSolutionVersion =
        (platform === 'windows' && solRow?.publication_type === 'windows') ||
        (platform === 'android' && solRow?.publication_type === 'android');

      if (shouldSyncSolutionVersion) {
        await execute(
          'UPDATE solutions SET version = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
          [version, Number(existing.solution_id)]
        );
      }
    }

    await execute(
      `UPDATE installers SET
        platform = ?, file_name = ?, version = ?, file_size = ?, release_date = ?,
        public_url = ?, changelog = ?, checksum_sha256 = ?, is_latest = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        platform,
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
      'SELECT id, solution_id, platform, file_name, version, file_size, release_date, public_url, changelog, checksum_sha256, is_latest, created_at, updated_at FROM installers WHERE id = ? LIMIT 1',
      [installerId]
    );

    res.json({ installer: updated });
  } catch (error) {
    console.error('Erro ao atualizar pacote:', error);
    res.status(500).json({ error: 'Não foi possível atualizar o pacote.' });
  }
}

export async function updateInstallerUrl(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const installerId = Number(req.params.installerId);
    if (!Number.isInteger(installerId) || installerId <= 0) {
      res.status(400).json({ error: 'ID de pacote inválido.' });
      return;
    }

    const existing = await queryOne<{ id: number }>(
      'SELECT id FROM installers WHERE id = ? LIMIT 1',
      [installerId]
    );
    if (!existing) {
      res.status(404).json({ error: 'Pacote não encontrado.' });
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
      'SELECT id, solution_id, platform, file_name, version, file_size, release_date, public_url, changelog, checksum_sha256, is_latest, created_at, updated_at FROM installers WHERE id = ? LIMIT 1',
      [installerId]
    );

    res.json({ installer: updated });
  } catch (error) {
    console.error('Erro ao atualizar URL do pacote:', error);
    res.status(500).json({ error: 'Não foi possível atualizar a URL do pacote.' });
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

    const existing = await queryOne<{ id: number; public_url: string }>(
      'SELECT id, public_url FROM installers WHERE id = ? LIMIT 1',
      [installerId]
    );
    if (!existing) {
      res.status(404).json({ error: 'Pacote não encontrado.' });
      return;
    }

    const result = await execute('DELETE FROM installers WHERE id = ?', [installerId]);
    if (result.affectedRows === 0) {
      res.status(404).json({ error: 'Pacote não encontrado.' });
      return;
    }

    // Remove stored local APK binary if no other record references it
    if (existing.public_url && existing.public_url.startsWith('/downloads/apks/')) {
      const stillUsed = await queryOne<{ id: number }>(
        'SELECT id FROM installers WHERE public_url = ? LIMIT 1',
        [existing.public_url]
      );
      if (!stillUsed) {
        const apksDir = path.resolve(getDownloadsRoot(), 'apks');
        const relFile = existing.public_url.replace('/downloads/apks/', '');
        if (relFile && !relFile.includes('..') && !relFile.includes('\\')) {
          const targetPath = path.resolve(apksDir, relFile);
          if (targetPath.startsWith(apksDir + path.sep) && fs.existsSync(targetPath)) {
            await fs.promises.unlink(targetPath).catch(() => {});
          }
        }
      }
    }

    res.json({ deleted: true, id: installerId });
  } catch (error) {
    console.error('Erro ao excluir pacote:', error);
    res.status(500).json({ error: 'Falha ao excluir o pacote.' });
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
