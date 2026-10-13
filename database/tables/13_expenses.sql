-- ============================================================
-- 13_expenses.sql
-- Gastos operativos
-- ============================================================

CREATE TABLE IF NOT EXISTS expense_categories (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id       BIGINT UNSIGNED NOT NULL,
  name              VARCHAR(100)    NOT NULL,
  description       VARCHAR(255)    NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_ecat_business_name (business_id, name),
  CONSTRAINT fk_ecat_business
    FOREIGN KEY (business_id) REFERENCES businesses (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS expenses (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id       BIGINT UNSIGNED NOT NULL,
  branch_id         BIGINT UNSIGNED NULL,
  category_id       BIGINT UNSIGNED NULL,
  user_id           BIGINT UNSIGNED NOT NULL,
  concept           VARCHAR(200)    NOT NULL,
  amount            DECIMAL(14,2)   NOT NULL,
  payment_method    ENUM('cash','card','transfer','other') NOT NULL DEFAULT 'cash',
  reference         VARCHAR(100)    NULL,
  receipt_url       VARCHAR(500)    NULL,
  expense_date      DATE            NOT NULL,
  notes             TEXT            NULL,
  status            ENUM('active','canceled') NOT NULL DEFAULT 'active',
  canceled_at       DATETIME        NULL,
  cancel_reason     VARCHAR(255)    NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_exp_business (business_id),
  KEY idx_exp_branch (branch_id),
  KEY idx_exp_category (category_id),
  KEY idx_exp_user (user_id),
  KEY idx_exp_date (expense_date),
  KEY idx_exp_status (status),
  CONSTRAINT fk_exp_business
    FOREIGN KEY (business_id) REFERENCES businesses (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_exp_branch
    FOREIGN KEY (branch_id) REFERENCES branches (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_exp_category
    FOREIGN KEY (category_id) REFERENCES expense_categories (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_exp_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;