-- ============================================================
-- 22_payments.sql
-- Pagos recibidos vía Mercado Pago u otros medios
-- ============================================================

CREATE TABLE IF NOT EXISTS payments (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id       BIGINT UNSIGNED NOT NULL,
  subscription_id   BIGINT UNSIGNED NULL,
  provider          ENUM('mercadopago','manual','other') NOT NULL DEFAULT 'mercadopago',
  provider_payment_id VARCHAR(100)  NULL COMMENT 'id de Mercado Pago',
  amount            DECIMAL(10,2)   NOT NULL,
  currency          VARCHAR(10)     NOT NULL DEFAULT 'MXN',
  status            ENUM('pending','approved','rejected','refunded','in_process','canceled') NOT NULL DEFAULT 'pending',
  status_detail     VARCHAR(150)    NULL,
  payment_method    VARCHAR(80)     NULL,
  paid_at           DATETIME        NULL,
  raw_payload       JSON            NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_pay_business (business_id),
  KEY idx_pay_subscription (subscription_id),
  KEY idx_pay_provider (provider),
  KEY idx_pay_status (status),
  KEY idx_pay_provider_id (provider_payment_id),
  CONSTRAINT fk_pay_business
    FOREIGN KEY (business_id) REFERENCES businesses (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_pay_subscription
    FOREIGN KEY (subscription_id) REFERENCES subscriptions (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;