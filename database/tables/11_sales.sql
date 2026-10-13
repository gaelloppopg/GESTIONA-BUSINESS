-- ============================================================
-- 11_sales.sql
-- Ventas (cabecera + detalle + pagos + cancelaciones)
-- ============================================================

CREATE TABLE IF NOT EXISTS sales (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id       BIGINT UNSIGNED NOT NULL,
  branch_id         BIGINT UNSIGNED NOT NULL,
  user_id           BIGINT UNSIGNED NOT NULL COMMENT 'Empleado que vendió',
  customer_id       BIGINT UNSIGNED NULL,
  folio             VARCHAR(50)     NOT NULL COMMENT 'Número visible de venta',
  subtotal          DECIMAL(14,2)   NOT NULL DEFAULT 0.00,
  discount          DECIMAL(14,2)   NOT NULL DEFAULT 0.00,
  tax               DECIMAL(14,2)   NOT NULL DEFAULT 0.00,
  total             DECIMAL(14,2)   NOT NULL DEFAULT 0.00,
  paid              DECIMAL(14,2)   NOT NULL DEFAULT 0.00,
  change_due        DECIMAL(14,2)   NOT NULL DEFAULT 0.00,
  status            ENUM('completed','pending','canceled','refunded') NOT NULL DEFAULT 'completed',
  notes             TEXT            NULL,
  sold_at           DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  canceled_at       DATETIME        NULL,
  canceled_by       BIGINT UNSIGNED NULL,
  cancel_reason     VARCHAR(255)    NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_sales_business_folio (business_id, folio),
  KEY idx_sales_business (business_id),
  KEY idx_sales_branch (branch_id),
  KEY idx_sales_user (user_id),
  KEY idx_sales_customer (customer_id),
  KEY idx_sales_status (status),
  KEY idx_sales_sold_at (sold_at),
  CONSTRAINT fk_sales_business
    FOREIGN KEY (business_id) REFERENCES businesses (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_sales_branch
    FOREIGN KEY (branch_id) REFERENCES branches (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_sales_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_sales_customer
    FOREIGN KEY (customer_id) REFERENCES customers (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_sales_canceled_by
    FOREIGN KEY (canceled_by) REFERENCES users (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS sale_items (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  sale_id           BIGINT UNSIGNED NOT NULL,
  product_id        BIGINT UNSIGNED NOT NULL,
  product_name      VARCHAR(200)    NOT NULL COMMENT 'Snapshot del nombre',
  quantity          DECIMAL(14,3)   NOT NULL,
  unit_price        DECIMAL(12,2)   NOT NULL,
  unit_cost         DECIMAL(12,2)   NOT NULL DEFAULT 0.00,
  discount          DECIMAL(12,2)   NOT NULL DEFAULT 0.00,
  tax_rate          DECIMAL(5,2)    NOT NULL DEFAULT 0.00,
  line_subtotal     DECIMAL(14,2)   NOT NULL,
  line_tax          DECIMAL(14,2)   NOT NULL DEFAULT 0.00,
  line_total        DECIMAL(14,2)   NOT NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_si_sale (sale_id),
  KEY idx_si_product (product_id),
  CONSTRAINT fk_si_sale
    FOREIGN KEY (sale_id) REFERENCES sales (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_si_product
    FOREIGN KEY (product_id) REFERENCES products (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS sale_payments (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  sale_id           BIGINT UNSIGNED NOT NULL,
  method            ENUM('cash','card','transfer','other') NOT NULL,
  amount            DECIMAL(14,2)   NOT NULL,
  reference         VARCHAR(100)    NULL COMMENT 'Últimos 4 dígitos, folio transferencia...',
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_sp_sale (sale_id),
  KEY idx_sp_method (method),
  CONSTRAINT fk_sp_sale
    FOREIGN KEY (sale_id) REFERENCES sales (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;