-- ============================================================
-- 14_cash.sql
-- Caja: sesiones de apertura/cierre y movimientos
-- ============================================================

CREATE TABLE IF NOT EXISTS cash_sessions (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id       BIGINT UNSIGNED NOT NULL,
  branch_id         BIGINT UNSIGNED NOT NULL,
  opened_by         BIGINT UNSIGNED NOT NULL,
  closed_by         BIGINT UNSIGNED NULL,
  opening_amount    DECIMAL(14,2)   NOT NULL DEFAULT 0.00 COMMENT 'Fondo inicial',
  expected_amount   DECIMAL(14,2)   NULL COMMENT 'Calculado al cierre',
  declared_amount   DECIMAL(14,2)   NULL COMMENT 'Lo que el cajero contó',
  difference        DECIMAL(14,2)   NULL COMMENT 'declared - expected',
  total_sales       DECIMAL(14,2)   NOT NULL DEFAULT 0.00,
  total_cash_in     DECIMAL(14,2)   NOT NULL DEFAULT 0.00,
  total_cash_out    DECIMAL(14,2)   NOT NULL DEFAULT 0.00,
  status            ENUM('open','closed','canceled') NOT NULL DEFAULT 'open',
  opened_at         DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  closed_at         DATETIME        NULL,
  notes             TEXT            NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_cs_business (business_id),
  KEY idx_cs_branch (branch_id),
  KEY idx_cs_status (status),
  KEY idx_cs_opened (opened_at),
  CONSTRAINT fk_cs_business
    FOREIGN KEY (business_id) REFERENCES businesses (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_cs_branch
    FOREIGN KEY (branch_id) REFERENCES branches (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_cs_opened_by
    FOREIGN KEY (opened_by) REFERENCES users (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_cs_closed_by
    FOREIGN KEY (closed_by) REFERENCES users (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS cash_movements (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  session_id        BIGINT UNSIGNED NOT NULL,
  business_id       BIGINT UNSIGNED NOT NULL,
  branch_id         BIGINT UNSIGNED NOT NULL,
  user_id           BIGINT UNSIGNED NOT NULL,
  movement_type     ENUM('sale','in','out','withdraw','deposit','adjustment') NOT NULL,
  amount            DECIMAL(14,2)   NOT NULL,
  reference_type    VARCHAR(50)     NULL COMMENT 'sale, expense, manual...',
  reference_id      BIGINT UNSIGNED NULL,
  concept           VARCHAR(200)    NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_cm_session (session_id),
  KEY idx_cm_business (business_id),
  KEY idx_cm_branch (branch_id),
  KEY idx_cm_user (user_id),
  KEY idx_cm_type (movement_type),
  CONSTRAINT fk_cm_session
    FOREIGN KEY (session_id) REFERENCES cash_sessions (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_cm_business
    FOREIGN KEY (business_id) REFERENCES businesses (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_cm_branch
    FOREIGN KEY (branch_id) REFERENCES branches (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_cm_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;