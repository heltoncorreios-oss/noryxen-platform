import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import mysql from 'mysql2/promise';
import type { Pool, RowDataPacket, ResultSetHeader } from 'mysql2/promise';

export type DbEngine = 'mysql' | 'sqlite';

export interface QueryExecutionResult {
  insertId: number;
  affectedRows: number;
}

let mysqlPool: Pool | null = null;
let sqliteDb: DatabaseSync | null = null;
let activeEngine: DbEngine = 'sqlite';
let initialized = false;
let initPromise: Promise<void> | null = null;

function hasMysqlConfig(): boolean {
  return Boolean(
    process.env.DB_HOST &&
    process.env.DB_USER &&
    process.env.DB_NAME
  );
}

export function getDbEngine(): DbEngine {
  return activeEngine;
}

function initSqliteDatabase(): DatabaseSync {
  const dataDir = path.resolve(process.cwd(), '.data');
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
    // Ensure tables exist if user hasn't manually imported schema.sql yet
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
        UNIQUE KEY uq_categories_slug (slug)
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
        publication_type ENUM('online', 'windows') NOT NULL DEFAULT 'online',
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
        CONSTRAINT fk_solutions_category FOREIGN KEY (category_id) REFERENCES categories (id)
          ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await mysqlPool.query(`
      CREATE TABLE IF NOT EXISTS installers (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        solution_id INT UNSIGNED NOT NULL,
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
        CONSTRAINT fk_history_solution FOREIGN KEY (solution_id) REFERENCES solutions (id)
          ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_history_installer FOREIGN KEY (installer_id) REFERENCES installers (id)
          ON DELETE SET NULL ON UPDATE CASCADE,
        CONSTRAINT fk_history_admin FOREIGN KEY (created_by) REFERENCES admins (id)
          ON DELETE SET NULL ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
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
  }

  // Seed initial categories & solutions only if categories table is empty
  const existingCats = await query<{ total: number }>('SELECT COUNT(*) AS total FROM categories');
  const count = Number(existingCats[0]?.total ?? 0);
  if (count === 0) {
    await execute(
      'INSERT INTO categories (name, slug, description, display_order) VALUES (?, ?, ?, ?)',
      ['Automações', 'automacoes', 'Robôs operacionais e automações de conferência, consulta e relatórios.', 1]
    );
    await execute(
      'INSERT INTO categories (name, slug, description, display_order) VALUES (?, ?, ?, ?)',
      ['Sistemas', 'sistemas', 'Plataformas online para controle operacional e gestão corporativa.', 2]
    );
    await execute(
      'INSERT INTO categories (name, slug, description, display_order) VALUES (?, ?, ?, ?)',
      ['Utilitários', 'utilitarios', 'Ferramentas auxiliares de produtividade e integração técnica.', 3]
    );

    const catRows = await query<{ id: number; slug: string }>('SELECT id, slug FROM categories');
    const catMap = new Map(catRows.map((c) => [c.slug, Number(c.id)]));
    const autoCatId = catMap.get('automacoes') ?? 1;
    const sysCatId = catMap.get('sistemas') ?? 2;

    const r1 = await execute(
      `INSERT INTO solutions (category_id, name, slug, icon, description, long_description, publication_type, status, version, access_url, is_published, featured, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        autoCatId,
        'ROBOLOEC',
        'roboloec',
        'FileCheck2',
        'Automação de conferência de LOEC e geração de relatórios.',
        'Aplicativo Windows dedicado à validação automatizada de listas de objetos entregues em campo (LOEC), cruzamento de inconsistências e exportação estruturada de relatórios operacionais.',
        'windows',
        'active',
        '1.4.2',
        '',
        1,
        1,
        1,
      ]
    );

    const r2 = await execute(
      `INSERT INTO solutions (category_id, name, slug, icon, description, long_description, publication_type, status, version, access_url, is_published, featured, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        autoCatId,
        'ROBOFROTA',
        'robofrota',
        'Truck',
        'Automação de consultas e acompanhamento de veículos da frota.',
        'Automação desktop para monitoramento contínuo de movimentações, vencimentos, status de disponibilidade e histórico operacional da frota.',
        'windows',
        'active',
        '2.1.0',
        '',
        1,
        1,
        2,
      ]
    );

    const r3 = await execute(
      `INSERT INTO solutions (category_id, name, slug, icon, description, long_description, publication_type, status, version, access_url, is_published, featured, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        autoCatId,
        'ROBOSGPD',
        'robosgpd',
        'Activity',
        'Automação de consultas operacionais e acompanhamento das atividades.',
        'Solução automatizada para extração, conferência e acompanhamento de indicadores operacionais no SGPD com geração rápida de demonstrativos.',
        'windows',
        'active',
        '1.8.5',
        '',
        1,
        0,
        3,
      ]
    );

    const r4 = await execute(
      `INSERT INTO solutions (category_id, name, slug, icon, description, long_description, publication_type, status, version, access_url, is_published, featured, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        sysCatId,
        'CONTROLE DE OBJETOS RECONDICIONADOS',
        'controle-de-objetos-recondicionados',
        'PackageCheck',
        'Sistema para registro e acompanhamento de objetos recondicionados.',
        'Sistema web para rastreamento ponta a ponta de objetos recondicionados, com registro de entrada, triagem técnica, auditoria e histórico completo de movimentação.',
        'online',
        'active',
        '1.2.0',
        '',
        1,
        1,
        4,
      ]
    );

    const r5 = await execute(
      `INSERT INTO solutions (category_id, name, slug, icon, description, long_description, publication_type, status, version, access_url, is_published, featured, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        sysCatId,
        'CONTROLE DE REFUGO',
        'controle-de-refugo',
        'ClipboardList',
        'Sistema de gerenciamento e controle de lançamentos de refugo.',
        'Plataforma web corporativa para registro padronizado de ocorrências de refugo, classificação de motivos, conferência de lotes e relatórios gerenciais.',
        'online',
        'deploying',
        '0.9.4',
        '',
        1,
        0,
        5,
      ]
    );

    const i1 = await execute(
      `INSERT INTO installers (solution_id, file_name, version, file_size, release_date, public_url, changelog, is_latest)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        r1.insertId,
        'ROBOLOEC_Setup_1.4.2.exe',
        '1.4.2',
        '42.8 MB',
        '2026-11-18',
        '',
        'Otimização no processamento em lote de arquivos LOEC e melhoria na formatação dos relatórios exportados.',
        1,
      ]
    );

    const i2 = await execute(
      `INSERT INTO installers (solution_id, file_name, version, file_size, release_date, public_url, changelog, is_latest)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        r2.insertId,
        'ROBOFROTA_Setup_2.1.0.exe',
        '2.1.0',
        '38.4 MB',
        '2026-11-24',
        '',
        'Nova rotina de verificação automática de pendências veiculares e redução no tempo de resposta das consultas.',
        1,
      ]
    );

    const i3 = await execute(
      `INSERT INTO installers (solution_id, file_name, version, file_size, release_date, public_url, changelog, is_latest)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        r3.insertId,
        'ROBOSGPD_Setup_1.8.5.exe',
        '1.8.5',
        '35.1 MB',
        '2026-11-29',
        '',
        'Ajuste nos filtros de acompanhamento de atividades diárias e estabilidade aprimorada em conexões lentas.',
        1,
      ]
    );

    await execute(
      `INSERT INTO version_history (solution_id, installer_id, version, release_notes, released_at) VALUES (?, ?, ?, ?, ?)`,
      [r1.insertId, i1.insertId, '1.4.2', 'Otimização no processamento em lote de arquivos LOEC e melhoria na formatação dos relatórios exportados.', '2026-11-18 10:00:00']
    );
    await execute(
      `INSERT INTO version_history (solution_id, installer_id, version, release_notes, released_at) VALUES (?, ?, ?, ?, ?)`,
      [r1.insertId, null, '1.4.0', 'Inclusão de resumo consolidado por unidade e validação preventiva de duplicidades.', '2026-10-10 14:30:00']
    );
    await execute(
      `INSERT INTO version_history (solution_id, installer_id, version, release_notes, released_at) VALUES (?, ?, ?, ?, ?)`,
      [r2.insertId, i2.insertId, '2.1.0', 'Nova rotina de verificação automática de pendências veiculares e redução no tempo de resposta das consultas.', '2026-11-24 09:15:00']
    );
    await execute(
      `INSERT INTO version_history (solution_id, installer_id, version, release_notes, released_at) VALUES (?, ?, ?, ?, ?)`,
      [r3.insertId, i3.insertId, '1.8.5', 'Ajuste nos filtros de acompanhamento de atividades diárias e estabilidade aprimorada em conexões lentas.', '2026-11-29 16:40:00']
    );
    await execute(
      `INSERT INTO version_history (solution_id, installer_id, version, release_notes, released_at) VALUES (?, ?, ?, ?, ?)`,
      [r4.insertId, null, '1.2.0', 'Painel consolidado de status de recondicionamento e exportação de histórico auditável.', '2026-11-20 11:00:00']
    );
    await execute(
      `INSERT INTO version_history (solution_id, installer_id, version, release_notes, released_at) VALUES (?, ?, ?, ?, ?)`,
      [r5.insertId, null, '0.9.4', 'Estrutura inicial de lançamentos de refugo e módulo de validação em fase final de implantação.', '2026-12-01 08:30:00']
    );
  }
}

export async function initDatabase(): Promise<void> {
  if (initialized) return;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    if (hasMysqlConfig()) {
      activeEngine = 'mysql';
      mysqlPool = mysql.createPool({
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT || 3306),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        charset: 'utf8mb4',
      });
      const conn = await mysqlPool.getConnection();
      conn.release();
    } else {
      activeEngine = 'sqlite';
      sqliteDb = initSqliteDatabase();
    }

    // Mark driver ready so ensureSchemaAndSeed queries do not re-enter initDatabase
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
