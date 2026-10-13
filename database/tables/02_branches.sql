-- ============================================================
-- 02_branches.sql
-- Sucursales por negocio
-- ============================================================

CREATE TABLE IF NOT EXISTS branches (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id       BIGINT UNSIGNED NOT NULL,
  name              VARCHAR(150)    NOT NULL,
  code              VARCHAR(30)     NULL COMMENT 'Código corto (CENTRO, NORTE...)',
  address           VARCHAR(255)    NULL,
  city              VARCHAR(100)    NULL,
  state             VARCHAR(100)    NULL,
  phone             VARCHAR(30)     NULL,
  email             VARCHAR(150)    NULL,
  manager_user_id   BIGINT UNSIGNED NULL COMMENT 'Encargado de la sucursal',
  status            ENUM('active','inactive','closed') NOT NULL DEFAULT 'active',
  opened_at         DATE            NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at        DATETIME        NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_branches_business_code (business_id, code),
  KEY idx_branches_business (business_id),
  KEY idx_branches_status (status),
  KEY idx_branches_manager (manager_user_id),
  CONSTRAINT fk_branches_business
    FOREIGN KEY (business_id) REFERENCES businesses (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;