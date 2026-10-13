-- ============================================================
-- 20_subscription_plans.sql
-- Catálogo de planes SaaS
-- ============================================================

CREATE TABLE IF NOT EXISTS subscription_plans (
  id                  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code                VARCHAR(50)     NOT NULL COMMENT 'free, business, enterprise',
  name                VARCHAR(100)    NOT NULL,
  description         VARCHAR(500)    NULL,
  price_mxn           DECIMAL(10,2)   NOT NULL DEFAULT 0.00,
  billing_period      ENUM('monthly','yearly') NOT NULL DEFAULT 'monthly',
  max_businesses      INT UNSIGNED    NOT NULL DEFAULT 1,
  max_branches        INT UNSIGNED    NOT NULL DEFAULT 1,
  max_users           INT UNSIGNED    NOT NULL DEFAULT 1,
  max_products        INT UNSIGNED    NOT NULL DEFAULT 100,
  features            JSON            NULL COMMENT 'array de features',
  mercadopago_plan_id VARCHAR(100)    NULL,
  is_active           TINYINT(1)      NOT NULL DEFAULT 1,
  created_at          DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_sp_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;