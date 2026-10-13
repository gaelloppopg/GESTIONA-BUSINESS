-- ============================================================
-- 10_movements.sql
-- Kardex: cada movimiento de inventario queda registrado
-- ============================================================

CREATE TABLE IF NOT EXISTS inventory_movements (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id       BIGINT UNSIGNED NOT NULL,
  branch_id         BIGINT UNSIGNED NOT NULL,
  product_id        BIGINT UNSIGNED NOT NULL,
  movement_type     ENUM('in','sale','purchase','return','waste','adjustment','transfer_in','transfer_out','cancel') NOT NULL,
  quantity          DECIMAL(14,3)   NOT NULL COMMENT 'Positivo entra, negativo sale',
  quantity_before   DECIMAL(14,3)   NOT NULL,
  quantity_after    DECIMAL(14,3)   NOT NULL,
  unit_cost         DECIMAL(12,2)   NULL,
  reference_type    VARCHAR(50)     NULL COMMENT 'sale, purchase, adjustment...',
  reference_id      BIGINT UNSIGNED NULL,
  reason            VARCHAR(255)    NULL,
  notes             TEXT            NULL,
  user_id           BIGINT UNSIGNED NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_im_business (business_id),
  KEY idx_im_branch (branch_id),
  KEY idx_im_product (product_id),
  KEY idx_im_type (movement_type),
  KEY idx_im_reference (reference_type, reference_id),
  KEY idx_im_created (created_at),
  CONSTRAINT fk_im_business
    FOREIGN KEY (business_id) REFERENCES businesses (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_im_branch
    FOREIGN KEY (branch_id) REFERENCES branches (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_im_product
    FOREIGN KEY (product_id) REFERENCES products (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_im_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;