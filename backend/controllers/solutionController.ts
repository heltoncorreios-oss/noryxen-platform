import type { Request, Response } from 'express';
import { execute, query, queryOne } from '../config/db.ts';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import {
  ALLOWED_PUBLICATION_TYPES,
  ALLOWED_SOLUTION_STATUSES,
  isValidIcon,
  normalizeReleaseDate,
  sanitizeText,
  slugify,
  validateAccessUrl,
  validateSafeUrl,
} from '../utils/security.ts';

interface SolutionRow extends Record<string, unknown> {
  id: number;
  category_id: number;
  category_name: string;
  category_slug: string;
  name: string;
  slug: string;
  icon: string;
  description: string;
  long_description: string | null;
  publication_type: 'online' | 'windows' | 'android';
  status: 'active' | 'deploying' | 'maintenance' | 'draft';
  version: string;
  access_url: string | null;
  is_published: number;
  featured: number;
  display_order: number;
  created_at: string;
  updated_at: string;
}

interface InstallerRow extends Record<string, unknown> {
  id: number;
  solution_id: number;
  platform: 'windows' | 'android';
  file_name: string;
  version: string;
  file_size: string;
  release_date: string;
  public_url: string;
  changelog: string | null;
  checksum_sha256: string | null;
  is_latest: number;
  created_at: string;
  updated_at: string;
}

interface VersionHistoryRow extends Record<string, unknown> {
  id: number;
  solution_id: number;
  installer_id: number | null;
  version: string;
  release_notes: string;
  released_at: string;
}

async function hydrateSolutions(rows: SolutionRow[]) {
  if (rows.length === 0) return [];

  const installers = await query<InstallerRow>(
    'SELECT id, solution_id, platform, file_name, version, file_size, release_date, public_url, changelog, checksum_sha256, is_latest, created_at, updated_at FROM installers ORDER BY is_latest DESC, release_date DESC, id DESC'
  );
  const history = await query<VersionHistoryRow>(
    'SELECT id, solution_id, installer_id, version, release_notes, released_at FROM version_history ORDER BY released_at DESC, id DESC'
  );

  const windowsBySolution = new Map<number, InstallerRow[]>();
  const androidBySolution = new Map<number, InstallerRow[]>();
  for (const inst of installers) {
    const solId = Number(inst.solution_id);
    const platform = inst.platform === 'android' ? 'android' : 'windows';
    const normalized: InstallerRow = {
      ...inst,
      id: Number(inst.id),
      solution_id: solId,
      platform,
      is_latest: Number(inst.is_latest),
    };
    const targetMap = platform === 'android' ? androidBySolution : windowsBySolution;
    const list = targetMap.get(solId) ?? [];
    list.push(normalized);
    targetMap.set(solId, list);
  }

  const historyBySolution = new Map<number, VersionHistoryRow[]>();
  for (const item of history) {
    const solId = Number(item.solution_id);
    const list = historyBySolution.get(solId) ?? [];
    list.push({
      ...item,
      id: Number(item.id),
      solution_id: solId,
      installer_id: item.installer_id ? Number(item.installer_id) : null,
    });
    historyBySolution.set(solId, list);
  }

  return rows.map((row) => {
    const solId = Number(row.id);
    const solInstallers = windowsBySolution.get(solId) ?? [];
    const latestInstaller =
      solInstallers.find((i) => Number(i.is_latest) === 1) ?? solInstallers[0] ?? null;

    const solApks = androidBySolution.get(solId) ?? [];
    const latestApk =
      solApks.find((i) => Number(i.is_latest) === 1) ?? solApks[0] ?? null;

    return {
      id: solId,
      category_id: Number(row.category_id),
      category_name: String(row.category_name),
      category_slug: String(row.category_slug),
      name: String(row.name),
      slug: String(row.slug),
      icon: String(row.icon),
      description: String(row.description),
      long_description: row.long_description ? String(row.long_description) : '',
      publication_type: row.publication_type,
      status: row.status,
      version: String(row.version),
      access_url: row.access_url ? String(row.access_url) : '',
      is_published: Boolean(Number(row.is_published)),
      featured: Boolean(Number(row.featured)),
      display_order: Number(row.display_order),
      created_at: String(row.created_at),
      updated_at: String(row.updated_at),
      latest_installer: latestInstaller,
      installers: solInstallers,
      latest_apk: latestApk,
      apks: solApks,
      version_history: historyBySolution.get(solId) ?? [],
    };
  });
}

function computeIndicators(
  solutions: Array<{
    category_slug: string;
    publication_type?: string;
    latest_apk?: unknown;
    status: string;
    is_published: boolean;
  }>
) {
  const published = solutions.filter((s) => s.is_published);
  return {
    total: published.length,
    automations: published.filter((s) => s.category_slug === 'automacoes').length,
    systems: published.filter((s) => s.category_slug === 'sistemas').length,
    apps: published.filter(
      (s) =>
        s.category_slug === 'aplicativos' ||
        s.publication_type === 'android' ||
        Boolean(s.latest_apk)
    ).length,
    deploying: published.filter((s) => s.status === 'deploying').length,
  };
}

export async function getPublicSolutions(req: Request, res: Response): Promise<void> {
  try {
    const allRows = await query<SolutionRow>(`
      SELECT
        s.id, s.category_id, c.name AS category_name, c.slug AS category_slug,
        s.name, s.slug, s.icon, s.description, s.long_description,
        s.publication_type, s.status, s.version, s.access_url,
        s.is_published, s.featured, s.display_order, s.created_at, s.updated_at
      FROM solutions s
      INNER JOIN categories c ON c.id = s.category_id
      WHERE s.is_published = 1
      ORDER BY s.display_order ASC, s.id ASC
    `);

    const hydratedAll = await hydrateSolutions(allRows);
    const indicators = computeIndicators(hydratedAll);

    const categoryFilter = sanitizeText(req.query.category, 100).toLowerCase();
    const typeFilter = sanitizeText(req.query.type, 40).toLowerCase();
    const searchFilter = sanitizeText(req.query.search, 120).toLowerCase();

    const filtered = hydratedAll.filter((sol) => {
      if (categoryFilter && categoryFilter !== 'all' && sol.category_slug !== categoryFilter) {
        return false;
      }
      if (typeFilter && typeFilter !== 'all') {
        if (typeFilter === 'android') {
          if (sol.publication_type !== 'android' && !sol.latest_apk) return false;
        } else if (sol.publication_type !== typeFilter) {
          return false;
        }
      }
      if (searchFilter) {
        const haystack = `${sol.name} ${sol.description} ${sol.category_name} ${sol.version}`.toLowerCase();
        if (!haystack.includes(searchFilter)) return false;
      }
      return true;
    });

    res.json({
      solutions: filtered,
      indicators,
    });
  } catch (error) {
    console.error('Erro ao buscar soluções públicas:', error);
    res.status(500).json({ error: 'Erro ao carregar soluções.' });
  }
}

export async function getPublicSolutionBySlug(req: Request, res: Response): Promise<void> {
  try {
    const slug = sanitizeText(req.params.slug, 180);
    const row = await queryOne<SolutionRow>(
      `
      SELECT
        s.id, s.category_id, c.name AS category_name, c.slug AS category_slug,
        s.name, s.slug, s.icon, s.description, s.long_description,
        s.publication_type, s.status, s.version, s.access_url,
        s.is_published, s.featured, s.display_order, s.created_at, s.updated_at
      FROM solutions s
      INNER JOIN categories c ON c.id = s.category_id
      WHERE s.slug = ? AND s.is_published = 1
      LIMIT 1
    `,
      [slug]
    );

    if (!row) {
      res.status(404).json({ error: 'Solução não encontrada.' });
      return;
    }

    const [hydrated] = await hydrateSolutions([row]);
    res.json({ solution: hydrated });
  } catch (error) {
    console.error('Erro ao buscar solução:', error);
    res.status(500).json({ error: 'Erro ao carregar detalhes da solução.' });
  }
}

export async function getAdminSolutions(_req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const rows = await query<SolutionRow>(`
      SELECT
        s.id, s.category_id, c.name AS category_name, c.slug AS category_slug,
        s.name, s.slug, s.icon, s.description, s.long_description,
        s.publication_type, s.status, s.version, s.access_url,
        s.is_published, s.featured, s.display_order, s.created_at, s.updated_at
      FROM solutions s
      INNER JOIN categories c ON c.id = s.category_id
      ORDER BY s.display_order ASC, s.id ASC
    `);

    const solutions = await hydrateSolutions(rows);
    const indicators = computeIndicators(solutions);

    res.json({
      solutions,
      indicators,
      totalRecords: solutions.length,
    });
  } catch (error) {
    console.error('Erro ao listar soluções no painel administrativo:', error);
    res.status(500).json({ error: 'Erro ao carregar soluções administrativas.' });
  }
}

export async function createSolution(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const name = sanitizeText(req.body?.name, 160);
    const description = sanitizeText(req.body?.description, 320);
    const longDescription = sanitizeText(req.body?.long_description, 3000);
    const categoryId = Number(req.body?.category_id);
    const publicationType = sanitizeText(req.body?.publication_type, 20) as
      | 'online'
      | 'windows'
      | 'android';
    const status = sanitizeText(req.body?.status, 20) as
      | 'active'
      | 'deploying'
      | 'maintenance'
      | 'draft';
    const version = sanitizeText(req.body?.version, 40) || '1.0.0';
    const icon = isValidIcon(req.body?.icon) ? req.body.icon : 'Cpu';
    const isPublished = req.body?.is_published === false || req.body?.is_published === 0 ? 0 : 1;
    const featured = req.body?.featured === true || req.body?.featured === 1 ? 1 : 0;
    const displayOrder = Number.isFinite(Number(req.body?.display_order))
      ? Number(req.body.display_order)
      : 10;

    if (name.length < 2) {
      res.status(400).json({ error: 'Informe o nome da solução.' });
      return;
    }
    if (description.length < 6) {
      res.status(400).json({ error: 'Informe uma descrição resumida válida.' });
      return;
    }
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      res.status(400).json({ error: 'Selecione uma categoria válida.' });
      return;
    }
    if (!ALLOWED_PUBLICATION_TYPES.includes(publicationType)) {
      res.status(400).json({ error: 'Tipo de publicação inválido.' });
      return;
    }
    if (!ALLOWED_SOLUTION_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Status inválido.' });
      return;
    }

    const urlCheck = validateAccessUrl(req.body?.access_url);
    if (!urlCheck.valid) {
      res.status(400).json({ error: urlCheck.error });
      return;
    }

    let installerPayload: {
      platform: 'windows' | 'android';
      fileName: string;
      fileSize: string;
      releaseDate: string;
      publicUrl: string;
      changelog: string;
      checksum: string;
    } | null = null;

    if ((publicationType === 'windows' || publicationType === 'android') && req.body?.installer?.file_name) {
      const instUrlCheck = validateSafeUrl(req.body.installer.public_url);
      if (!instUrlCheck.valid) {
        res.status(400).json({ error: instUrlCheck.error });
        return;
      }
      const dateCheck = normalizeReleaseDate(req.body.installer.release_date);
      if (!dateCheck.valid) {
        res.status(400).json({ error: dateCheck.error });
        return;
      }
      installerPayload = {
        platform: publicationType === 'android' ? 'android' : 'windows',
        fileName: sanitizeText(req.body.installer.file_name, 255),
        fileSize: sanitizeText(req.body.installer.file_size, 40) || 'N/D',
        releaseDate: dateCheck.value,
        publicUrl: instUrlCheck.value,
        changelog: sanitizeText(req.body.installer.changelog, 2000),
        checksum: sanitizeText(req.body.installer.checksum_sha256, 128),
      };
    }

    const catExists = await queryOne<{ id: number }>(
      'SELECT id FROM categories WHERE id = ? LIMIT 1',
      [categoryId]
    );
    if (!catExists) {
      res.status(400).json({ error: 'Categoria informada não existe.' });
      return;
    }

    let slug = slugify(sanitizeText(req.body?.slug, 180) || name);
    if (!slug) slug = `solucao-${Date.now()}`;
    const existingSlug = await queryOne<{ id: number }>(
      'SELECT id FROM solutions WHERE slug = ? LIMIT 1',
      [slug]
    );
    if (existingSlug) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }

    const insertResult = await execute(
      `INSERT INTO solutions
        (category_id, name, slug, icon, description, long_description, publication_type, status, version, access_url, is_published, featured, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        categoryId,
        name,
        slug,
        icon,
        description,
        longDescription || null,
        publicationType,
        status,
        version,
        urlCheck.value,
        isPublished,
        featured,
        displayOrder,
      ]
    );

    const newSolutionId = insertResult.insertId;
    let newInstallerId: number | null = null;

    if (installerPayload) {
      const instRes = await execute(
        `INSERT INTO installers
          (solution_id, platform, file_name, version, file_size, release_date, public_url, changelog, checksum_sha256, is_latest)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [
          newSolutionId,
          installerPayload.platform,
          installerPayload.fileName,
          version,
          installerPayload.fileSize,
          installerPayload.releaseDate,
          installerPayload.publicUrl,
          installerPayload.changelog || null,
          installerPayload.checksum || null,
        ]
      );
      newInstallerId = instRes.insertId;
    }

    const initialNotes =
      sanitizeText(req.body?.release_notes, 2000) ||
      sanitizeText(req.body?.installer?.changelog, 2000) ||
      `Publicação inicial da versão ${version}.`;

    await execute(
      `INSERT INTO version_history (solution_id, installer_id, version, release_notes, created_by)
       VALUES (?, ?, ?, ?, ?)`,
      [newSolutionId, newInstallerId, version, initialNotes, req.admin?.id ?? null]
    );

    const createdRow = await queryOne<SolutionRow>(
      `
      SELECT
        s.id, s.category_id, c.name AS category_name, c.slug AS category_slug,
        s.name, s.slug, s.icon, s.description, s.long_description,
        s.publication_type, s.status, s.version, s.access_url,
        s.is_published, s.featured, s.display_order, s.created_at, s.updated_at
      FROM solutions s
      INNER JOIN categories c ON c.id = s.category_id
      WHERE s.id = ? LIMIT 1
    `,
      [newSolutionId]
    );

    const [hydrated] = createdRow ? await hydrateSolutions([createdRow]) : [];
    res.status(201).json({ solution: hydrated });
  } catch (error) {
    console.error('Erro ao cadastrar solução:', error);
    res.status(500).json({ error: 'Não foi possível cadastrar a solução.' });
  }
}

export async function updateSolution(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID de solução inválido.' });
      return;
    }

    const existing = await queryOne<{ id: number; version: string; slug: string }>(
      'SELECT id, version, slug FROM solutions WHERE id = ? LIMIT 1',
      [id]
    );
    if (!existing) {
      res.status(404).json({ error: 'Solução não encontrada.' });
      return;
    }

    const name = sanitizeText(req.body?.name, 160);
    const description = sanitizeText(req.body?.description, 320);
    const longDescription = sanitizeText(req.body?.long_description, 3000);
    const categoryId = Number(req.body?.category_id);
    const publicationType = sanitizeText(req.body?.publication_type, 20) as
      | 'online'
      | 'windows'
      | 'android';
    const status = sanitizeText(req.body?.status, 20) as
      | 'active'
      | 'deploying'
      | 'maintenance'
      | 'draft';
    const version = sanitizeText(req.body?.version, 40) || String(existing.version);
    const icon = isValidIcon(req.body?.icon) ? req.body.icon : 'Cpu';
    const isPublished = req.body?.is_published === false || req.body?.is_published === 0 ? 0 : 1;
    const featured = req.body?.featured === true || req.body?.featured === 1 ? 1 : 0;
    const displayOrder = Number.isFinite(Number(req.body?.display_order))
      ? Number(req.body.display_order)
      : 0;

    if (name.length < 2 || description.length < 6) {
      res.status(400).json({ error: 'Nome e descrição são obrigatórios.' });
      return;
    }
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      res.status(400).json({ error: 'Categoria inválida.' });
      return;
    }
    if (!ALLOWED_PUBLICATION_TYPES.includes(publicationType)) {
      res.status(400).json({ error: 'Tipo de publicação inválido.' });
      return;
    }
    if (!ALLOWED_SOLUTION_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Status inválido.' });
      return;
    }

    const urlCheck = validateAccessUrl(req.body?.access_url);
    if (!urlCheck.valid) {
      res.status(400).json({ error: urlCheck.error });
      return;
    }

    await execute(
      `UPDATE solutions SET
        category_id = ?, name = ?, icon = ?, description = ?, long_description = ?,
        publication_type = ?, status = ?, version = ?, access_url = ?,
        is_published = ?, featured = ?, display_order = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        categoryId,
        name,
        icon,
        description,
        longDescription || null,
        publicationType,
        status,
        version,
        urlCheck.value,
        isPublished,
        featured,
        displayOrder,
        id,
      ]
    );

    // If version changed and release_notes provided, record version history
    const releaseNotes = sanitizeText(req.body?.release_notes, 2000);
    if (version !== String(existing.version) || releaseNotes) {
      if (releaseNotes) {
        await execute(
          `INSERT INTO version_history (solution_id, installer_id, version, release_notes, created_by)
           VALUES (?, NULL, ?, ?, ?)`,
          [id, version, releaseNotes, req.admin?.id ?? null]
        );
      }
    }

    const updatedRow = await queryOne<SolutionRow>(
      `
      SELECT
        s.id, s.category_id, c.name AS category_name, c.slug AS category_slug,
        s.name, s.slug, s.icon, s.description, s.long_description,
        s.publication_type, s.status, s.version, s.access_url,
        s.is_published, s.featured, s.display_order, s.created_at, s.updated_at
      FROM solutions s
      INNER JOIN categories c ON c.id = s.category_id
      WHERE s.id = ? LIMIT 1
    `,
      [id]
    );

    const [hydrated] = updatedRow ? await hydrateSolutions([updatedRow]) : [];
    res.json({ solution: hydrated });
  } catch (error) {
    console.error('Erro ao atualizar solução:', error);
    res.status(500).json({ error: 'Falha ao atualizar a solução.' });
  }
}

export async function toggleSolutionPublish(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }

    const existing = await queryOne<{ id: number; is_published: number }>(
      'SELECT id, is_published FROM solutions WHERE id = ? LIMIT 1',
      [id]
    );
    if (!existing) {
      res.status(404).json({ error: 'Solução não encontrada.' });
      return;
    }

    const nextPublished =
      typeof req.body?.is_published === 'boolean'
        ? req.body.is_published
          ? 1
          : 0
        : Number(existing.is_published) === 1
        ? 0
        : 1;

    await execute(
      'UPDATE solutions SET is_published = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [nextPublished, id]
    );

    res.json({ id, is_published: Boolean(nextPublished) });
  } catch (error) {
    console.error('Erro ao alterar publicação:', error);
    res.status(500).json({ error: 'Erro ao alterar status de publicação.' });
  }
}

export async function updateSolutionAccessUrl(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID de solução inválido.' });
      return;
    }

    const existing = await queryOne<{ id: number }>(
      'SELECT id FROM solutions WHERE id = ? LIMIT 1',
      [id]
    );
    if (!existing) {
      res.status(404).json({ error: 'Solução não encontrada.' });
      return;
    }

    const urlCheck = validateAccessUrl(req.body?.access_url);
    if (!urlCheck.valid) {
      res.status(400).json({ error: urlCheck.error });
      return;
    }

    await execute(
      'UPDATE solutions SET access_url = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [urlCheck.value || null, id]
    );

    const updatedRow = await queryOne<SolutionRow>(
      `
      SELECT
        s.id, s.category_id, c.name AS category_name, c.slug AS category_slug,
        s.name, s.slug, s.icon, s.description, s.long_description,
        s.publication_type, s.status, s.version, s.access_url,
        s.is_published, s.featured, s.display_order, s.created_at, s.updated_at
      FROM solutions s
      INNER JOIN categories c ON c.id = s.category_id
      WHERE s.id = ? LIMIT 1
    `,
      [id]
    );

    const [hydrated] = updatedRow ? await hydrateSolutions([updatedRow]) : [];
    res.json({ solution: hydrated });
  } catch (error) {
    console.error('Erro ao atualizar endereço de acesso da solução:', error);
    res.status(500).json({ error: 'Falha ao atualizar endereço de acesso.' });
  }
}

export async function deleteSolution(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID inválido.' });
      return;
    }

    const result = await execute('DELETE FROM solutions WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      res.status(404).json({ error: 'Solução não encontrada.' });
      return;
    }

    res.json({ deleted: true, id });
  } catch (error) {
    console.error('Erro ao excluir solução:', error);
    res.status(500).json({ error: 'Falha ao excluir a solução.' });
  }
}
