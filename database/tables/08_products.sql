-- ============================================================
-- 08_products.sql
-- Catálogo de productos
-- ============================================================

CREATE TABLE IF NOT EXISTS product_categories (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id       BIGINT UNSIGNED NOT NULL,
  name              VARCHAR(100)    NOT NULL,
  description       VARCHAR(255)    NULL,
  parent_id         BIGINT UNSIGNED NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at        DATETIME        NULL,
  PRIMARY KEY (id),
  KEY idx_pcat_business (business_id),
  KEY idx_pcat_parent (parent_id),
  CONSTRAINT fk_pcat_business
    FOREIGN KEY (business_id) REFERENCES businesses (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_pcat_parent
    FOREIGN KEY (parent_id) REFERENCES product_categories (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS products (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id       BIGINT UNSIGNED NOT NULL,
  category_id       BIGINT UNSIGNED NULL,
  sku               VARCHAR(80)     NULL,
  barcode           VARCHAR(80)     NULL,
  name              VARCHAR(200)    NOT NULL,
  description       TEXT            NULL,
  unit              VARCHAR(30)     NOT NULL DEFAULT 'pza',
  cost              DECIMAL(12,2)   NOT NULL DEFAULT 0.00,
  price             DECIMAL(12,2)   NOT NULL DEFAULT 0.00,
  tax_rate          DECIMAL(5,2)    NOT NULL DEFAULT 0.00,
  track_stock       TINYINT(1)      NOT NULL DEFAULT 1,
  min_stock         DECIMAL(12,3)   NOT NULL DEFAULT 0.000,
  image_url         VARCHAR(500)    NULL,
  status            ENUM('active','inactive','discontinued') NOT NULL DEFAULT 'active',
  created_by        BIGINT UNSIGNED NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at        DATETIME        NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_products_business_sku (business_id, sku),
  KEY idx_products_business (business_id),
  KEY idx_products_category (category_id),
  KEY idx_products_barcode (barcode),
  KEY idx_products_status (status),
  KEY idx_products_name (name),
  CONSTRAINT fk_products_business
    FOREIGN KEY (business_id) REFERENCES businesses (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_products_category
    FOREIGN KEY (category_id) REFERENCES product_categories (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_products_created_by
    FOREIGN KEY (created_by) REFERENCES users (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;