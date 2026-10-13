-- ============================================================
-- 06_customers.sql
-- Clientes (opcional en ventas)
-- ============================================================

CREATE TABLE IF NOT EXISTS customers (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id       BIGINT UNSIGNED NOT NULL,
  name              VARCHAR(150)    NOT NULL,
  tax_id            VARCHAR(50)     NULL,
  email             VARCHAR(150)    NULL,
  phone             VARCHAR(30)     NULL,
  address           VARCHAR(255)    NULL,
  city              VARCHAR(100)    NULL,
  state             VARCHAR(100)    NULL,
  postal_code       VARCHAR(20)     NULL,
  notes             TEXT            NULL,
  credit_limit      DECIMAL(12,2)   NOT NULL DEFAULT 0.00,
  current_balance   DECIMAL(12,2)   NOT NULL DEFAULT 0.00,
  status            ENUM('active','inactive','blocked') NOT NULL DEFAULT 'active',
  created_by        BIGINT UNSIGNED NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at        DATETIME        NULL,
  PRIMARY KEY (id),
  KEY idx_customers_business (business_id),
  KEY idx_customers_email (email),
  KEY idx_customers_status (status),
  CONSTRAINT fk_customers_business
    FOREIGN KEY (business_id) REFERENCES businesses (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_customers_created_by
    FOREIGN KEY (created_by) REFERENCES users (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;