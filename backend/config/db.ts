import fs from 'node:fs';
import path from 'node:path';
import type { DatabaseSync as SqliteDatabaseSync } from 'node:sqlite';
import mysql from 'mysql2/promise';
import type { Pool, RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { DEMO_CATEGORIES, DEMO_SOLUTIONS } from './seedData.ts';

export type DbEngine = 'mysql' | 'sqlite';
export type DbMode = 'local-demo' | 'production-mysql';

export interface QueryExecutionResult {
  insertId: number;
  affectedRows: number;
}

let mysqlPool: Pool | null = null;
let sqliteDb: SqliteDatabaseSync | null = null;
let activeEngine: DbEngine = 'sqlite';
let activeMode: DbMode = 'local-demo';
let initialized = false;
let initPromise: Promise<void> | null = null;

function shouldUseMysql(): boolean {
  const explicitMode = process.env.DB_MODE?.trim().toLowerCase();
  if (explicitMode === 'local') {
    return false;
  }

  const isProduction = process.env.NODE_ENV === 'production';
  const hasCredentials = Boolean(
    process.env.DB_HOST?.trim() &&
    process.env.DB_USER?.trim() &&
    process.env.DB_NAME?.trim()
  );

  // If DB_MODE=mysql is explicitly configured, require credentials instead of falling back silently
  if (explicitMode === 'mysql') {
    if (!hasCredentials) {
      throw new Error(
        'DB_MODE=mysql está configurado, mas DB_HOST, DB_USER ou DB_NAME estão ausentes no ambiente.'
      );
    }
    return true;
  }

  return isProduction && hasCredentials;
}

export function getDbEngine(): DbEngine {
  return activeEngine;
}

export function getDbMode(): DbMode {
  return activeMode;
}

async function initSqliteDatabase(): Promise<SqliteDatabaseSync> {
  const { DatabaseSync } = await import('node:sqlite');
  const appRoot = process.env.NORYXEN_APP_ROOT || process.cwd();
  const dataDir = path.resolve(appRoot, '.data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  const dbPath = path.join(dataDir, 'noryxen.db');
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  return db;
}

async function ensureSchemaAndSeed(): Promise<void> {
  if (activeEngine === 'mysql' && mysqlPool) {
    await mysqlPool.query(`
      CREATE TABLE IF NOT EXISTS admins (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        name VARCHAR(120) NOT NULL,
        email VARCHAR(190) NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(40) NOT NULL DEFAULT 'admin',
        active TINYINT(1) NOT NULL DEFAULT 1,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_admins_email (email)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await mysqlPool.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        name VARCHAR(100) NOT NULL,
        slug VARCHAR(120) NOT NULL,
        description VARCHAR(255) NULL,
        display_order INT NOT NULL DEFAULT 0,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_categories_slug (slug),
        KEY idx_categories_order (display_order)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await mysqlPool.query(`
      CREATE TABLE IF NOT EXISTS solutions (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        category_id INT UNSIGNED NOT NULL,
        name VARCHAR(160) NOT NULL,
        slug VARCHAR(180) NOT NULL,
        icon VARCHAR(60) NOT NULL DEFAULT 'Cpu',
        description VARCHAR(320) NOT NULL,
        long_description TEXT NULL,
        publication_type ENUM('online', 'windows', 'android') NOT NULL DEFAULT 'online',
        status ENUM('active', 'deploying', 'maintenance', 'draft') NOT NULL DEFAULT 'active',
        version VARCHAR(40) NOT NULL DEFAULT '1.0.0',
        access_url VARCHAR(500) NULL,
        is_published TINYINT(1) NOT NULL DEFAULT 1,
        featured TINYINT(1) NOT NULL DEFAULT 0,
        display_order INT NOT NULL DEFAULT 0,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_solutions_slug (slug),
        KEY idx_solutions_category (category_id),
        KEY idx_solutions_status (status),
        KEY idx_solutions_published (is_published),
        KEY idx_solutions_order (is_published, display_order),
        CONSTRAINT fk_solutions_category FOREIGN KEY (category_id) REFERENCES categories (id)
          ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await mysqlPool.query(`
      CREATE TABLE IF NOT EXISTS installers (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        solution_id INT UNSIGNED NOT NULL,
        platform ENUM('windows', 'android') NOT NULL DEFAULT 'windows',
        file_name VARCHAR(255) NOT NULL,
        version VARCHAR(40) NOT NULL,
        file_size VARCHAR(40) NOT NULL,
        release_date DATE NOT NULL,
        public_url VARCHAR(500) NOT NULL DEFAULT '',
        changelog TEXT NULL,
        checksum_sha256 VARCHAR(128) NULL,
        is_latest TINYINT(1) NOT NULL DEFAULT 1,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_installers_solution (solution_id),
        KEY idx_installers_latest (solution_id, platform, is_latest),
        CONSTRAINT fk_installers_solution FOREIGN KEY (solution_id) REFERENCES solutions (id)
          ON DELETE CASCADE ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await mysqlPool.query(`
      CREATE TABLE IF NOT EXISTS version_history (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        solution_id INT UNSIGNED NOT NULL,
        installer_id INT UNSIGNED NULL,
        version VARCHAR(40) NOT NULL,
        release_notes TEXT NOT NULL,
        released_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        created_by INT UNSIGNED NULL,
        PRIMARY KEY (id),
        KEY idx_history_solution (solution_id),
        KEY idx_history_released (solution_id, released_at),
        CONSTRAINT fk_history_solution FOREIGN KEY (solution_id) REFERENCES solutions (id)
          ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_history_installer FOREIGN KEY (installer_id) REFERENCES installers (id)
          ON DELETE SET NULL ON UPDATE CASCADE,
        CONSTRAINT fk_history_admin FOREIGN KEY (created_by) REFERENCES admins (id)
          ON DELETE SET NULL ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Idempotent schema upgrades for existing MySQL databases
    const [pubCols] = await mysqlPool.query<RowDataPacket[]>(
      "SHOW COLUMNS FROM solutions LIKE 'publication_type'"
    );
    const pubTypeDef = String(pubCols[0]?.Type ?? '');
    if (pubTypeDef && !pubTypeDef.includes("'android'")) {
      await mysqlPool.query(
        "ALTER TABLE solutions MODIFY COLUMN publication_type ENUM('online', 'windows', 'android') NOT NULL DEFAULT 'online'"
      );
    }

    const [instPlatformCols] = await mysqlPool.query<RowDataPacket[]>(
      "SHOW COLUMNS FROM installers LIKE 'platform'"
    );
    if (instPlatformCols.length === 0) {
      await mysqlPool.query(
        "ALTER TABLE installers ADD COLUMN platform ENUM('windows', 'android') NOT NULL DEFAULT 'windows' AFTER solution_id"
      );
    }
  } else if (sqliteDb) {
    sqliteDb.exec(`
      CREATE TABLE IF NOT EXISTS admins (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'admin',
        active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        description TEXT,
        display_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS solutions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        category_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        icon TEXT NOT NULL DEFAULT 'Cpu',
        description TEXT NOT NULL,
        long_description TEXT,
        publication_type TEXT NOT NULL DEFAULT 'online',
        status TEXT NOT NULL DEFAULT 'active',
        version TEXT NOT NULL DEFAULT '1.0.0',
        access_url TEXT,
        is_published INTEGER NOT NULL DEFAULT 1,
        featured INTEGER NOT NULL DEFAULT 0,
        display_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT ON UPDATE CASCADE
      );

      CREATE TABLE IF NOT EXISTS installers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        solution_id INTEGER NOT NULL,
        platform TEXT NOT NULL DEFAULT 'windows',
        file_name TEXT NOT NULL,
        version TEXT NOT NULL,
        file_size TEXT NOT NULL,
        release_date TEXT NOT NULL,
        public_url TEXT NOT NULL DEFAULT '',
        changelog TEXT,
        checksum_sha256 TEXT,
        is_latest INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (solution_id) REFERENCES solutions(id) ON DELETE CASCADE ON UPDATE CASCADE
      );

      CREATE TABLE IF NOT EXISTS version_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        solution_id INTEGER NOT NULL,
        installer_id INTEGER,
        version TEXT NOT NULL,
        release_notes TEXT NOT NULL,
        released_at TEXT NOT NULL DEFAULT (datetime('now')),
        created_by INTEGER,
        FOREIGN KEY (solution_id) REFERENCES solutions(id) ON DELETE CASCADE ON UPDATE CASCADE,
        FOREIGN KEY (installer_id) REFERENCES installers(id) ON DELETE SET NULL ON UPDATE CASCADE,
        FOREIGN KEY (created_by) REFERENCES admins(id) ON DELETE SET NULL ON UPDATE CASCADE
      );
    `);

    const installerCols = sqliteDb.prepare('PRAGMA table_info(installers)').all() as Array<{
      name: string;
    }>;
    if (!installerCols.some((col) => col.name === 'platform')) {
      sqliteDb.exec("ALTER TABLE installers ADD COLUMN platform TEXT NOT NULL DEFAULT 'windows'");
    }
  }

  // Seed demonstrative local / initial catalog data when categories table is empty
  const existingCats = await query<{ total: number }>('SELECT COUNT(*) AS total FROM categories');
  if (Number(existingCats[0]?.total ?? 0) === 0) {
    const categoryIdBySlug = new Map<string, number>();

    for (const cat of DEMO_CATEGORIES) {
      const insertedCat = await execute(
        'INSERT INTO categories (name, slug, description, display_order) VALUES (?, ?, ?, ?)',
        [cat.name, cat.slug, cat.description, cat.display_order]
      );
      categoryIdBySlug.set(cat.slug, insertedCat.insertId);
    }

    for (const sol of DEMO_SOLUTIONS) {
      const catId = categoryIdBySlug.get(sol.categorySlug) ?? 1;
      const insertedSol = await execute(
        `INSERT INTO solutions
          (category_id, name, slug, icon, description, long_description, publication_type, status, version, access_url, is_published, featured, display_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          catId,
          sol.name,
          sol.slug,
          sol.icon,
          sol.description,
          sol.long_description,
          sol.publication_type,
          sol.status,
          sol.version,
          sol.access_url,
          sol.is_published,
          sol.featured,
          sol.display_order,
        ]
      );

      let installerId: number | null = null;
      if (sol.installer) {
        const insertedInst = await execute(
          `INSERT INTO installers
            (solution_id, file_name, version, file_size, release_date, public_url, changelog, is_latest)
           VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
          [
            insertedSol.insertId,
            sol.installer.file_name,
            sol.installer.version,
            sol.installer.file_size,
            sol.installer.release_date,
            sol.installer.public_url,
            sol.installer.changelog,
          ]
        );
        installerId = insertedInst.insertId;
      }

      for (const entry of sol.history) {
        await execute(
          `INSERT INTO version_history (solution_id, installer_id, version, release_notes, released_at)
           VALUES (?, ?, ?, ?, ?)`,
          [
            insertedSol.insertId,
            entry.linkedToInstaller ? installerId : null,
            entry.version,
            entry.release_notes,
            entry.released_at,
          ]
        );
      }
    }
  } else {
    const appsCat = await queryOne<{ id: number }>(
      "SELECT id FROM categories WHERE slug = 'aplicativos' LIMIT 1"
    );
    if (!appsCat) {
      await execute(
        'INSERT INTO categories (name, slug, description, display_order) VALUES (?, ?, ?, ?)',
        [
          'Aplicativos',
          'aplicativos',
          'Aplicativos móveis Android (.apk) e ferramentas desktop corporativas.',
          3,
        ]
      );
    }

    const roboTransferSeed = DEMO_SOLUTIONS.find((s) => s.slug === 'robotransfer');
    if (roboTransferSeed) {
      const existingTransfer = await queryOne<{ id: number }>(
        "SELECT id FROM solutions WHERE slug = 'robotransfer' LIMIT 1"
      );
      if (!existingTransfer) {
        const autoCat = await queryOne<{ id: number }>(
          "SELECT id FROM categories WHERE slug = 'automacoes' LIMIT 1"
        );
        if (autoCat) {
          const insertedSol = await execute(
            `INSERT INTO solutions
              (category_id, name, slug, icon, description, long_description, publication_type, status, version, access_url, is_published, featured, display_order)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              autoCat.id,
              roboTransferSeed.name,
              roboTransferSeed.slug,
              roboTransferSeed.icon,
              roboTransferSeed.description,
              roboTransferSeed.long_description,
              roboTransferSeed.publication_type,
              roboTransferSeed.status,
              roboTransferSeed.version,
              roboTransferSeed.access_url,
              roboTransferSeed.is_published,
              roboTransferSeed.featured,
              roboTransferSeed.display_order,
            ]
          );

          let installerId: number | null = null;
          if (roboTransferSeed.installer) {
            const insertedInst = await execute(
              `INSERT INTO installers
                (solution_id, file_name, version, file_size, release_date, public_url, changelog, is_latest)
               VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
              [
                insertedSol.insertId,
                roboTransferSeed.installer.file_name,
                roboTransferSeed.installer.version,
                roboTransferSeed.installer.file_size,
                roboTransferSeed.installer.release_date,
                roboTransferSeed.installer.public_url,
                roboTransferSeed.installer.changelog,
              ]
            );
            installerId = insertedInst.insertId;
          }

          for (const entry of roboTransferSeed.history) {
            await execute(
              `INSERT INTO version_history (solution_id, installer_id, version, release_notes, released_at)
               VALUES (?, ?, ?, ?, ?)`,
              [
                insertedSol.insertId,
                entry.linkedToInstaller ? installerId : null,
                entry.version,
                entry.release_notes,
                entry.released_at,
              ]
            );
          }
        }
      }
    }
  }
}

export async function initDatabase(): Promise<void> {
  if (initialized) return;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    if (shouldUseMysql()) {
      activeEngine = 'mysql';
      activeMode = 'production-mysql';

      const dbHost = process.env.DB_HOST!.trim();
      const dbPort = Number(process.env.DB_PORT?.trim() || 3306);
      const dbUser = process.env.DB_USER!.trim();
      const dbPassword = process.env.DB_PASSWORD ?? '';
      const dbName = process.env.DB_NAME!.trim();

      mysqlPool = mysql.createPool({
        host: dbHost,
        port: Number.isFinite(dbPort) && dbPort > 0 ? dbPort : 3306,
        user: dbUser,
        password: dbPassword,
        database: dbName,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        connectTimeout: 10000,
        charset: 'utf8mb4',
        dateStrings: true,
        enableKeepAlive: true,
        keepAliveInitialDelay: 10000,
      });

      try {
        const conn = await mysqlPool.getConnection();
        conn.release();
      } catch (err) {
        console.error(
          `[NORYXEN DB] Falha na conexão MySQL (host=${dbHost}, port=${dbPort}, user=${dbUser}, database=${dbName}):`,
          err instanceof Error ? err.message : err
        );
        await mysqlPool.end().catch(() => {});
        mysqlPool = null;
        throw err;
      }
    } else {
      activeEngine = 'sqlite';
      activeMode = 'local-demo';
      sqliteDb = await initSqliteDatabase();
    }

    initialized = true;
    try {
      await ensureSchemaAndSeed();
    } catch (err) {
      initialized = false;
      throw err;
    }
  })();

  try {
    await initPromise;
  } finally {
    initPromise = null;
  }
}

export async function query<T extends Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  if (!initialized) await initDatabase();

  if (activeEngine === 'mysql' && mysqlPool) {
    const normalizedMysql = params.map((p) => (p === undefined ? null : p)) as (
      | string
      | number
      | boolean
      | null
    )[];
    const [rows] = await mysqlPool.execute<RowDataPacket[]>(sql, normalizedMysql);
    return rows as T[];
  }

  if (sqliteDb) {
    const stmt = sqliteDb.prepare(sql);
    const normalizedParams = params.map((p) => (p === undefined ? null : p)) as (
      | string
      | number
      | bigint
      | Uint8Array
      | null
    )[];
    return stmt.all(...normalizedParams) as T[];
  }

  throw new Error('Banco de dados não inicializado.');
}

export async function queryOne<T extends Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}

export async function execute(
  sql: string,
  params: unknown[] = []
): Promise<QueryExecutionResult> {
  if (!initialized) await initDatabase();

  if (activeEngine === 'mysql' && mysqlPool) {
    const normalizedMysql = params.map((p) => (p === undefined ? null : p)) as (
      | string
      | number
      | boolean
      | null
    )[];
    const [result] = await mysqlPool.execute<ResultSetHeader>(sql, normalizedMysql);
    return {
      insertId: Number(result.insertId ?? 0),
      affectedRows: Number(result.affectedRows ?? 0),
    };
  }

  if (sqliteDb) {
    const stmt = sqliteDb.prepare(sql);
    const normalizedParams = params.map((p) => (p === undefined ? null : p)) as (
      | string
      | number
      | bigint
      | Uint8Array
      | null
    )[];
    const res = stmt.run(...normalizedParams);
    return {
      insertId: Number(res.lastInsertRowid ?? 0),
      affectedRows: Number(res.changes ?? 0),
    };
  }

  throw new Error('Banco de dados não inicializado.');
}

export async function closeDatabase(): Promise<void> {
  if (mysqlPool) {
    await mysqlPool.end();
    mysqlPool = null;
  }
  if (sqliteDb) {
    sqliteDb.close();
    sqliteDb = null;
  }
  initialized = false;
}
