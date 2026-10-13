-- ============================================================
-- 12_purchases.sql
-- Compras a proveedores
-- ============================================================

CREATE TABLE IF NOT EXISTS purchases (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id       BIGINT UNSIGNED NOT NULL,
  branch_id         BIGINT UNSIGNED NOT NULL,
  supplier_id       BIGINT UNSIGNED NOT NULL,
  user_id           BIGINT UNSIGNED NOT NULL,
  folio             VARCHAR(50)     NOT NULL,
  invoice_number    VARCHAR(80)     NULL COMMENT 'Número de factura del proveedor',
  subtotal          DECIMAL(14,2)   NOT NULL DEFAULT 0.00,
  tax               DECIMAL(14,2)   NOT NULL DEFAULT 0.00,
  total             DECIMAL(14,2)   NOT NULL DEFAULT 0.00,
  status            ENUM('draft','ordered','received','canceled','paid') NOT NULL DEFAULT 'received',
  notes             TEXT            NULL,
  purchased_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  received_at       DATETIME        NULL,
  canceled_at       DATETIME        NULL,
  cancel_reason     VARCHAR(255)    NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_purchases_business_folio (business_id, folio),
  KEY idx_purchases_business (business_id),
  KEY idx_purchases_branch (branch_id),
  KEY idx_purchases_supplier (supplier_id),
  KEY idx_purchases_status (status),
  KEY idx_purchases_purchased_at (purchased_at),
  CONSTRAINT fk_purchases_business
    FOREIGN KEY (business_id) REFERENCES businesses (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_purchases_branch
    FOREIGN KEY (branch_id) REFERENCES branches (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_purchases_supplier
    FOREIGN KEY (supplier_id) REFERENCES suppliers (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_purchases_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS purchase_items (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  purchase_id       BIGINT UNSIGNED NOT NULL,
  product_id        BIGINT UNSIGNED NOT NULL,
  product_name      VARCHAR(200)    NOT NULL,
  quantity          DECIMAL(14,3)   NOT NULL,
  unit_cost         DECIMAL(12,2)   NOT NULL,
  line_subtotal     DECIMAL(14,2)   NOT NULL,
  line_tax          DECIMAL(14,2)   NOT NULL DEFAULT 0.00,
  line_total        DECIMAL(14,2)   NOT NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_pi_purchase (purchase_id),
  KEY idx_pi_product (product_id),
  CONSTRAINT fk_pi_purchase
    FOREIGN KEY (purchase_id) REFERENCES purchases (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_pi_product
    FOREIGN KEY (product_id) REFERENCES products (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;