-- ============================================================
-- 16_incidents.sql
-- Incidencias reportadas por empleados
-- ============================================================

CREATE TABLE IF NOT EXISTS incidents (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id       BIGINT UNSIGNED NOT NULL,
  branch_id         BIGINT UNSIGNED NOT NULL,
  reported_by       BIGINT UNSIGNED NOT NULL,
  assigned_to       BIGINT UNSIGNED NULL,
  category          ENUM('product_damage','cash_difference','supplier_issue','equipment','customer_issue','other') NOT NULL DEFAULT 'other',
  title             VARCHAR(200)    NOT NULL,
  description       TEXT            NULL,
  severity          ENUM('low','medium','high','critical') NOT NULL DEFAULT 'medium',
  status            ENUM('open','in_review','resolved','dismissed') NOT NULL DEFAULT 'open',
  evidence_url      VARCHAR(500)    NULL,
  resolution        TEXT            NULL,
  resolved_at       DATETIME        NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_inc_business (business_id),
  KEY idx_inc_branch (branch_id),
  KEY idx_inc_reported_by (reported_by),
  KEY idx_inc_assigned_to (assigned_to),
  KEY idx_inc_status (status),
  KEY idx_inc_category (category),
  CONSTRAINT fk_inc_business
    FOREIGN KEY (business_id) REFERENCES businesses (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_inc_branch
    FOREIGN KEY (branch_id) REFERENCES branches (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_inc_reported_by
    FOREIGN KEY (reported_by) REFERENCES users (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_inc_assigned_to
    FOREIGN KEY (assigned_to) REFERENCES users (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;