-- ============================================================
-- 18_audit.sql
-- Auditoría: registro inmutable de acciones importantes
-- ============================================================

CREATE TABLE IF NOT EXISTS audit_logs (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id       BIGINT UNSIGNED NULL,
  branch_id         BIGINT UNSIGNED NULL,
  user_id           BIGINT UNSIGNED NULL,
  session_id        BIGINT UNSIGNED NULL,
  action            VARCHAR(80)     NOT NULL COMMENT 'login, sale.create, inventory.adjust...',
  entity_type       VARCHAR(80)     NULL COMMENT 'sale, product, user...',
  entity_id         BIGINT UNSIGNED NULL,
  before_data       JSON            NULL,
  after_data        JSON            NULL,
  ip_address        VARCHAR(45)     NULL,
  user_agent        VARCHAR(255)    NULL,
  status            ENUM('success','failure') NOT NULL DEFAULT 'success',
  message           VARCHAR(500)    NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_audit_business (business_id),
  KEY idx_audit_branch (branch_id),
  KEY idx_audit_user (user_id),
  KEY idx_audit_action (action),
  KEY idx_audit_entity (entity_type, entity_id),
  KEY idx_audit_created (created_at),
  CONSTRAINT fk_audit_business
    FOREIGN KEY (business_id) REFERENCES businesses (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_audit_branch
    FOREIGN KEY (branch_id) REFERENCES branches (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_audit_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_audit_session
    FOREIGN KEY (session_id) REFERENCES user_sessions (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Detección de comportamientos anormales
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS anomaly_alerts (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id       BIGINT UNSIGNED NOT NULL,
  branch_id         BIGINT UNSIGNED NULL,
  user_id           BIGINT UNSIGNED NULL,
  rule_code         VARCHAR(80)     NOT NULL COMMENT 'inventory.adjust.burst, cash.diff.repeated...',
  severity          ENUM('low','medium','high','critical') NOT NULL DEFAULT 'medium',
  description       VARCHAR(500)    NOT NULL,
  context           JSON            NULL,
  reviewed_at       DATETIME        NULL,
  reviewed_by       BIGINT UNSIGNED NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_aa_business (business_id),
  KEY idx_aa_branch (branch_id),
  KEY idx_aa_user (user_id),
  KEY idx_aa_rule (rule_code),
  KEY idx_aa_created (created_at),
  CONSTRAINT fk_aa_business
    FOREIGN KEY (business_id) REFERENCES businesses (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_aa_branch
    FOREIGN KEY (branch_id) REFERENCES branches (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_aa_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_aa_reviewed_by
    FOREIGN KEY (reviewed_by) REFERENCES users (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Intentos de login (para fuerza bruta)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS login_attempts (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  email             VARCHAR(150)    NOT NULL,
  ip_address        VARCHAR(45)     NOT NULL,
  user_agent        VARCHAR(255)    NULL,
  success           TINYINT(1)      NOT NULL DEFAULT 0,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_la_email (email),
  KEY idx_la_ip (ip_address),
  KEY idx_la_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;