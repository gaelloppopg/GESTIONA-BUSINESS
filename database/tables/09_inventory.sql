-- ============================================================
-- 09_inventory.sql
-- Existencias por producto y sucursal
-- ============================================================

CREATE TABLE IF NOT EXISTS inventory (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id       BIGINT UNSIGNED NOT NULL,
  branch_id         BIGINT UNSIGNED NOT NULL,
  product_id        BIGINT UNSIGNED NOT NULL,
  quantity          DECIMAL(14,3)   NOT NULL DEFAULT 0.000,
  reserved          DECIMAL(14,3)   NOT NULL DEFAULT 0.000 COMMENT 'Apartado por ventas pendientes',
  last_movement_at  DATETIME        NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_inventory_branch_product (branch_id, product_id),
  KEY idx_inventory_business (business_id),
  KEY idx_inventory_product (product_id),
  CONSTRAINT fk_inventory_business
    FOREIGN KEY (business_id) REFERENCES businesses (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_inventory_branch
    FOREIGN KEY (branch_id) REFERENCES branches (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_inventory_product
    FOREIGN KEY (product_id) REFERENCES products (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Alertas de stock (histórico de avisos)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS stock_alerts (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id       BIGINT UNSIGNED NOT NULL,
  branch_id         BIGINT UNSIGNED NOT NULL,
  product_id        BIGINT UNSIGNED NOT NULL,
  alert_type        ENUM('low_stock','out_of_stock','overstock') NOT NULL,
  quantity_at_alert DECIMAL(14,3)   NOT NULL,
  threshold         DECIMAL(14,3)   NULL,
  resolved_at       DATETIME        NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_sa_business (business_id),
  KEY idx_sa_branch (branch_id),
  KEY idx_sa_product (product_id),
  KEY idx_sa_type (alert_type),
  CONSTRAINT fk_sa_business
    FOREIGN KEY (business_id) REFERENCES businesses (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_sa_branch
    FOREIGN KEY (branch_id) REFERENCES branches (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_sa_product
    FOREIGN KEY (product_id) REFERENCES products (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;