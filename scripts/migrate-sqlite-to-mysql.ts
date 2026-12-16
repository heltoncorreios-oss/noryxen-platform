import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';

interface AdminRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: string;
  active: number;
  created_at: string;
  updated_at: string;
}

interface CategoryRow {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  display_order: number;
  created_at: string;
}

interface SolutionRow {
  id: number;
  category_id: number;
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

interface InstallerRow {
  id: number;
  solution_id: number;
  platform?: 'windows' | 'android';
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

interface VersionHistoryRow {
  id: number;
  solution_id: number;
  installer_id: number | null;
  version: string;
  release_notes: string;
  released_at: string;
  created_by: number | null;
}

const REQUIRED_CORE_SLUGS = [
  'roboloec',
  'robofrota',
  'robosgpd',
  'controle-de-objetos-recondicionados',
  'controle-de-refugo',
];

function toMysqlDatetime(raw: string | null | undefined): string {
  if (!raw) return new Date().toISOString().slice(0, 19).replace('T', ' ');
  const normalized = raw.trim();
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(normalized)) {
    return normalized;
  }
  const parsed = new Date(normalized);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 19).replace('T', ' ');
  }
  return new Date().toISOString().slice(0, 19).replace('T', ' ');
}

function toMysqlDate(raw: string | null | undefined): string {
  if (!raw) return new Date().toISOString().slice(0, 10);
  const match = raw.trim().match(/^(\d{4}-\d{2}-\d{2})/);
  if (match && match[1]) return match[1];
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

function sqlLiteral(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'NULL';
  const escaped = value
    .replace(/\\/g, '\\\\')
    .replace(/\0/g, '\\0')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/'/g, "\\'");
  return `'${escaped}'`;
}

function parseArgs() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const exportFlagIndex = args.indexOf('--export-sql');
  const exportSqlPath =
    exportFlagIndex !== -1 && args[exportFlagIndex + 1] ? args[exportFlagIndex + 1] : null;
  return { dryRun, exportSqlPath };
}

async function readSqliteSnapshot(sqlitePath: string) {
  if (!fs.existsSync(sqlitePath)) {
    throw new Error(`Banco SQLite não encontrado em: ${sqlitePath}`);
  }

  const { DatabaseSync } = await import('node:sqlite');
  const sqlite = new DatabaseSync(sqlitePath, { readOnly: true });

  try {
    const admins = sqlite.prepare('SELECT * FROM admins ORDER BY id ASC').all() as unknown as AdminRow[];
    const categories = sqlite.prepare('SELECT * FROM categories ORDER BY id ASC').all() as unknown as CategoryRow[];
    const solutions = sqlite.prepare('SELECT * FROM solutions ORDER BY id ASC').all() as unknown as SolutionRow[];
    const installers = sqlite.prepare('SELECT * FROM installers ORDER BY id ASC').all() as unknown as InstallerRow[];
    const history = sqlite
      .prepare('SELECT * FROM version_history ORDER BY id ASC')
      .all() as unknown as VersionHistoryRow[];

    return { admins, categories, solutions, installers, history };
  } finally {
    sqlite.close();
  }
}

function validateSnapshot(snapshot: Awaited<ReturnType<typeof readSqliteSnapshot>>) {
  const categoryIds = new Set(snapshot.categories.map((c) => Number(c.id)));
  const solutionIds = new Set(snapshot.solutions.map((s) => Number(s.id)));
  const installerIds = new Set(snapshot.installers.map((i) => Number(i.id)));
  const adminIds = new Set(snapshot.admins.map((a) => Number(a.id)));

  const solutionSlugs = new Set(snapshot.solutions.map((s) => String(s.slug)));
  const missingCore = REQUIRED_CORE_SLUGS.filter((slug) => !solutionSlugs.has(slug));
  if (missingCore.length > 0) {
    throw new Error(`Soluções obrigatórias ausentes no SQLite: ${missingCore.join(', ')}`);
  }

  for (const sol of snapshot.solutions) {
    if (!categoryIds.has(Number(sol.category_id))) {
      throw new Error(`Solução "${sol.name}" referencia category_id inexistente (${sol.category_id}).`);
    }
  }

  for (const inst of snapshot.installers) {
    if (!solutionIds.has(Number(inst.solution_id))) {
      throw new Error(`Instalador "${inst.file_name}" referencia solution_id inexistente (${inst.solution_id}).`);
    }
  }

  for (const entry of snapshot.history) {
    if (!solutionIds.has(Number(entry.solution_id))) {
      throw new Error(`Histórico id=${entry.id} referencia solution_id inexistente (${entry.solution_id}).`);
    }
    if (entry.installer_id !== null && !installerIds.has(Number(entry.installer_id))) {
      throw new Error(`Histórico id=${entry.id} referencia installer_id inexistente (${entry.installer_id}).`);
    }
    if (entry.created_by !== null && !adminIds.has(Number(entry.created_by))) {
      throw new Error(`Histórico id=${entry.id} referencia admin inexistente (${entry.created_by}).`);
    }
  }
}

function generateSqlExport(snapshot: Awaited<ReturnType<typeof readSqliteSnapshot>>): string {
  const lines: string[] = [
    '-- NORYXEN — Exportação de dados SQLite -> MySQL',
    `-- Gerado em: ${new Date().toISOString()}`,
    '-- Importar APÓS executar database/schema.sql no banco selecionado.',
    '',
    'SET NAMES utf8mb4;',
    'START TRANSACTION;',
    '',
  ];

  for (const cat of snapshot.categories) {
    lines.push(
      `INSERT INTO categories (id, name, slug, description, display_order, created_at) VALUES (${Number(cat.id)}, ${sqlLiteral(cat.name)}, ${sqlLiteral(cat.slug)}, ${sqlLiteral(cat.description)}, ${Number(cat.display_order)}, ${sqlLiteral(toMysqlDatetime(cat.created_at))}) ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description), display_order = VALUES(display_order);`
    );
  }
  lines.push('');

  for (const adm of snapshot.admins) {
    lines.push(
      `INSERT INTO admins (id, name, email, password_hash, role, active, created_at, updated_at) VALUES (${Number(adm.id)}, ${sqlLiteral(adm.name)}, ${sqlLiteral(adm.email)}, ${sqlLiteral(adm.password_hash)}, ${sqlLiteral(adm.role)}, ${Number(adm.active)}, ${sqlLiteral(toMysqlDatetime(adm.created_at))}, ${sqlLiteral(toMysqlDatetime(adm.updated_at))}) ON DUPLICATE KEY UPDATE name = VALUES(name), role = VALUES(role), active = VALUES(active);`
    );
  }
  if (snapshot.admins.length > 0) lines.push('');

  for (const sol of snapshot.solutions) {
    lines.push(
      `INSERT INTO solutions (id, category_id, name, slug, icon, description, long_description, publication_type, status, version, access_url, is_published, featured, display_order, created_at, updated_at) VALUES (${Number(sol.id)}, ${Number(sol.category_id)}, ${sqlLiteral(sol.name)}, ${sqlLiteral(sol.slug)}, ${sqlLiteral(sol.icon)}, ${sqlLiteral(sol.description)}, ${sqlLiteral(sol.long_description)}, ${sqlLiteral(sol.publication_type)}, ${sqlLiteral(sol.status)}, ${sqlLiteral(sol.version)}, ${sqlLiteral(sol.access_url || '')}, ${Number(sol.is_published)}, ${Number(sol.featured)}, ${Number(sol.display_order)}, ${sqlLiteral(toMysqlDatetime(sol.created_at))}, ${sqlLiteral(toMysqlDatetime(sol.updated_at))}) ON DUPLICATE KEY UPDATE category_id = VALUES(category_id), name = VALUES(name), icon = VALUES(icon), description = VALUES(description), long_description = VALUES(long_description), publication_type = VALUES(publication_type), status = VALUES(status), version = VALUES(version), access_url = VALUES(access_url), is_published = VALUES(is_published), featured = VALUES(featured), display_order = VALUES(display_order), updated_at = VALUES(updated_at);`
    );
  }
  lines.push('');

  for (const inst of snapshot.installers) {
    lines.push(
      `INSERT INTO installers (id, solution_id, platform, file_name, version, file_size, release_date, public_url, changelog, checksum_sha256, is_latest, created_at, updated_at) VALUES (${Number(inst.id)}, ${Number(inst.solution_id)}, ${sqlLiteral(inst.platform || 'windows')}, ${sqlLiteral(inst.file_name)}, ${sqlLiteral(inst.version)}, ${sqlLiteral(inst.file_size)}, ${sqlLiteral(toMysqlDate(inst.release_date))}, ${sqlLiteral(inst.public_url || '')}, ${sqlLiteral(inst.changelog)}, ${sqlLiteral(inst.checksum_sha256)}, ${Number(inst.is_latest)}, ${sqlLiteral(toMysqlDatetime(inst.created_at))}, ${sqlLiteral(toMysqlDatetime(inst.updated_at))}) ON DUPLICATE KEY UPDATE platform = VALUES(platform), file_name = VALUES(file_name), version = VALUES(version), file_size = VALUES(file_size), release_date = VALUES(release_date), public_url = VALUES(public_url), changelog = VALUES(changelog), checksum_sha256 = VALUES(checksum_sha256), is_latest = VALUES(is_latest), updated_at = VALUES(updated_at);`
    );
  }
  lines.push('');

  for (const entry of snapshot.history) {
    lines.push(
      `INSERT INTO version_history (id, solution_id, installer_id, version, release_notes, released_at, created_by) VALUES (${Number(entry.id)}, ${Number(entry.solution_id)}, ${entry.installer_id === null ? 'NULL' : Number(entry.installer_id)}, ${sqlLiteral(entry.version)}, ${sqlLiteral(entry.release_notes)}, ${sqlLiteral(toMysqlDatetime(entry.released_at))}, ${entry.created_by === null ? 'NULL' : Number(entry.created_by)}) ON DUPLICATE KEY UPDATE release_notes = VALUES(release_notes), released_at = VALUES(released_at);`
    );
  }

  lines.push('');
  lines.push('COMMIT;');
  lines.push('');
  return lines.join('\n');
}

async function migrateDirectToMysql(snapshot: Awaited<ReturnType<typeof readSqliteSnapshot>>) {
  const host = process.env.DB_HOST?.trim();
  const port = Number(process.env.DB_PORT || 3306);
  const user = process.env.DB_USER?.trim();
  const password = process.env.DB_PASSWORD || '';
  const database = process.env.DB_NAME?.trim();

  if (!host || !user || !database) {
    throw new Error(
      'Credenciais MySQL ausentes. Configure DB_HOST, DB_USER, DB_PASSWORD e DB_NAME no .env ou utilize --dry-run / --export-sql.'
    );
  }

  const connection = await mysql.createConnection({
    host,
    port,
    user,
    password,
    database,
    charset: 'utf8mb4',
    multipleStatements: false,
  });

  try {
    await connection.beginTransaction();

    for (const cat of snapshot.categories) {
      await connection.execute(
        `INSERT INTO categories (id, name, slug, description, display_order, created_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name),
           description = VALUES(description),
           display_order = VALUES(display_order)`,
        [
          Number(cat.id),
          cat.name,
          cat.slug,
          cat.description,
          Number(cat.display_order),
          toMysqlDatetime(cat.created_at),
        ]
      );
    }

    for (const adm of snapshot.admins) {
      await connection.execute(
        `INSERT INTO admins (id, name, email, password_hash, role, active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name),
           role = VALUES(role),
           active = VALUES(active)`,
        [
          Number(adm.id),
          adm.name,
          adm.email,
          adm.password_hash,
          adm.role,
          Number(adm.active),
          toMysqlDatetime(adm.created_at),
          toMysqlDatetime(adm.updated_at),
        ]
      );
    }

    for (const sol of snapshot.solutions) {
      await connection.execute(
        `INSERT INTO solutions
          (id, category_id, name, slug, icon, description, long_description, publication_type, status, version, access_url, is_published, featured, display_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           category_id = VALUES(category_id),
           name = VALUES(name),
           icon = VALUES(icon),
           description = VALUES(description),
           long_description = VALUES(long_description),
           publication_type = VALUES(publication_type),
           status = VALUES(status),
           version = VALUES(version),
           access_url = VALUES(access_url),
           is_published = VALUES(is_published),
           featured = VALUES(featured),
           display_order = VALUES(display_order),
           updated_at = VALUES(updated_at)`,
        [
          Number(sol.id),
          Number(sol.category_id),
          sol.name,
          sol.slug,
          sol.icon,
          sol.description,
          sol.long_description,
          sol.publication_type,
          sol.status,
          sol.version,
          sol.access_url || '',
          Number(sol.is_published),
          Number(sol.featured),
          Number(sol.display_order),
          toMysqlDatetime(sol.created_at),
          toMysqlDatetime(sol.updated_at),
        ]
      );
    }

    for (const inst of snapshot.installers) {
      await connection.execute(
        `INSERT INTO installers
          (id, solution_id, platform, file_name, version, file_size, release_date, public_url, changelog, checksum_sha256, is_latest, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           platform = VALUES(platform),
           file_name = VALUES(file_name),
           version = VALUES(version),
           file_size = VALUES(file_size),
           release_date = VALUES(release_date),
           public_url = VALUES(public_url),
           changelog = VALUES(changelog),
           checksum_sha256 = VALUES(checksum_sha256),
           is_latest = VALUES(is_latest),
           updated_at = VALUES(updated_at)`,
        [
          Number(inst.id),
          Number(inst.solution_id),
          inst.platform || 'windows',
          inst.file_name,
          inst.version,
          inst.file_size,
          toMysqlDate(inst.release_date),
          inst.public_url || '',
          inst.changelog,
          inst.checksum_sha256,
          Number(inst.is_latest),
          toMysqlDatetime(inst.created_at),
          toMysqlDatetime(inst.updated_at),
        ]
      );
    }

    for (const entry of snapshot.history) {
      await connection.execute(
        `INSERT INTO version_history
          (id, solution_id, installer_id, version, release_notes, released_at, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           release_notes = VALUES(release_notes),
           released_at = VALUES(released_at)`,
        [
          Number(entry.id),
          Number(entry.solution_id),
          entry.installer_id === null ? null : Number(entry.installer_id),
          entry.version,
          entry.release_notes,
          toMysqlDatetime(entry.released_at),
          entry.created_by === null ? null : Number(entry.created_by),
        ]
      );
    }

    await connection.commit();
    console.log('Migração concluída com sucesso no MySQL de produção.');
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    await connection.end();
  }
}

async function main() {
  const { dryRun, exportSqlPath } = parseArgs();
  const sqlitePath = path.resolve(process.cwd(), '.data', 'noryxen.db');

  const snapshot = await readSqliteSnapshot(sqlitePath);
  validateSnapshot(snapshot);

  console.log('Leitura e validação do SQLite (.data/noryxen.db):');
  console.log(`- Categorias: ${snapshot.categories.length}`);
  console.log(`- Soluções: ${snapshot.solutions.length} (${snapshot.solutions.map((s) => s.name).join(', ')})`);
  console.log(`- Instaladores: ${snapshot.installers.length}`);
  console.log(`- Histórico de versões: ${snapshot.history.length}`);
  console.log(`- Administradores locais: ${snapshot.admins.length}`);

  if (exportSqlPath) {
    const resolvedExport = path.resolve(process.cwd(), exportSqlPath);
    const sqlContent = generateSqlExport(snapshot);
    fs.writeFileSync(resolvedExport, sqlContent, 'utf8');
    console.log(`Arquivo SQL gerado em: ${resolvedExport}`);
  }

  if (dryRun) {
    console.log('Modo --dry-run ativo: nenhuma conexão ao MySQL foi realizada e o SQLite permanece intacto.');
    return;
  }

  if (exportSqlPath && !process.env.DB_HOST) {
    return;
  }

  await migrateDirectToMysql(snapshot);
}

main().catch((err) => {
  console.error('Erro na migração SQLite -> MySQL:', err instanceof Error ? err.message : err);
  process.exit(1);
});
