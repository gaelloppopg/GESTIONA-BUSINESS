-- ============================================================
-- 23_payment_events.sql
-- Eventos crudos recibidos por webhook (auditoría de MP)
-- ============================================================

CREATE TABLE IF NOT EXISTS payment_events (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  provider          ENUM('mercadopago','other') NOT NULL DEFAULT 'mercadopago',
  event_type        VARCHAR(80)     NOT NULL COMMENT 'payment, subscription_preapproval...',
  provider_event_id VARCHAR(100)    NULL COMMENT 'id del evento de MP',
  payload           JSON            NOT NULL,
  processed         TINYINT(1)      NOT NULL DEFAULT 0,
  processed_at      DATETIME        NULL,
  error_message     VARCHAR(500)    NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_pe_provider_event (provider, provider_event_id),
  KEY idx_pe_type (event_type),
  KEY idx_pe_processed (processed),
  KEY idx_pe_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;