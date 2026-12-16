-- NORYXEN — Schema MySQL para Hostinger Business
-- Compatível com MySQL 8.0+ e MariaDB 10.6+
--
-- Instrução para phpMyAdmin na Hostinger:
-- 1. Crie o banco de dados pelo hPanel (Bancos de Dados MySQL).
-- 2. Selecione o banco criado no phpMyAdmin e importe este arquivo diretamente.
-- (Caso execute em servidor próprio com permissão global, descomente CREATE DATABASE / USE abaixo.)
--
-- CREATE DATABASE IF NOT EXISTS noryxen_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
-- USE noryxen_db;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 1;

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
  UNIQUE KEY uq_admins_email (email),
  KEY idx_admins_active (active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
  CONSTRAINT fk_solutions_category
    FOREIGN KEY (category_id) REFERENCES categories (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
  CONSTRAINT fk_installers_solution
    FOREIGN KEY (solution_id) REFERENCES solutions (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
  CONSTRAINT fk_history_solution
    FOREIGN KEY (solution_id) REFERENCES solutions (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_history_installer
    FOREIGN KEY (installer_id) REFERENCES installers (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_history_admin
    FOREIGN KEY (created_by) REFERENCES admins (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
