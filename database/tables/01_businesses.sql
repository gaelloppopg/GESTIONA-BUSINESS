-- ============================================================
-- 01_businesses.sql
-- Empresas / negocios (raíz del multi-tenant)
-- ============================================================

CREATE TABLE IF NOT EXISTS businesses (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name              VARCHAR(150)    NOT NULL,
  legal_name        VARCHAR(200)    NULL,
  tax_id            VARCHAR(50)     NULL COMMENT 'RFC / NIT / CIF',
  email             VARCHAR(150)    NULL,
  phone             VARCHAR(30)     NULL,
  address           VARCHAR(255)    NULL,
  city              VARCHAR(100)    NULL,
  state             VARCHAR(100)    NULL,
  country           VARCHAR(100)    NOT NULL DEFAULT 'México',
  postal_code       VARCHAR(20)     NULL,
  logo_url          VARCHAR(500)    NULL,
  currency          VARCHAR(10)     NOT NULL DEFAULT 'MXN',
  timezone          VARCHAR(50)     NOT NULL DEFAULT 'America/Mexico_City',
  status            ENUM('active','suspended','canceled') NOT NULL DEFAULT 'active',
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at        DATETIME        NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_businesses_email (email),
  KEY idx_businesses_status (status),
  KEY idx_businesses_deleted (deleted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;