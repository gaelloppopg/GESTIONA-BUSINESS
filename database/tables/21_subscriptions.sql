-- ============================================================
-- 21_subscriptions.sql
-- Suscripciones activas por negocio
-- ============================================================

CREATE TABLE IF NOT EXISTS subscriptions (
  id                          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id                 BIGINT UNSIGNED NOT NULL,
  plan_id                     BIGINT UNSIGNED NOT NULL,
  status                      ENUM('free','active','payment_failed','grace_period','paused','canceled','suspended') NOT NULL DEFAULT 'free',
  mercadopago_subscription_id VARCHAR(100)    NULL COMMENT 'preapproval_id',
  mercadopago_plan_id         VARCHAR(100)    NULL,
  started_at                  DATETIME        NULL,
  current_period_start        DATETIME        NULL,
  current_period_end          DATETIME        NULL,
  canceled_at                 DATETIME        NULL,
  paused_at                   DATETIME        NULL,
  grace_until                 DATETIME        NULL,
  created_at                  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at                  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_subs_business (business_id),
  KEY idx_subs_plan (plan_id),
  KEY idx_subs_status (status),
  KEY idx_subs_mp_sub (mercadopago_subscription_id),
  CONSTRAINT fk_subs_business
    FOREIGN KEY (business_id) REFERENCES businesses (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_subs_plan
    FOREIGN KEY (plan_id) REFERENCES subscription_plans (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;