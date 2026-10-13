-- ============================================================
-- 17_notifications.sql
-- Notificaciones persistidas (también se emiten por Socket.IO)
-- ============================================================

CREATE TABLE IF NOT EXISTS notifications (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id       BIGINT UNSIGNED NOT NULL,
  branch_id         BIGINT UNSIGNED NULL,
  user_id           BIGINT UNSIGNED NULL COMMENT 'Destinatario (NULL = broadcast al negocio)',
  type              VARCHAR(80)     NOT NULL COMMENT 'sale.created, stock.low, incident.new...',
  title             VARCHAR(200)    NOT NULL,
  message           VARCHAR(500)    NULL,
  severity          ENUM('info','success','warning','error') NOT NULL DEFAULT 'info',
  reference_type    VARCHAR(50)     NULL,
  reference_id      BIGINT UNSIGNED NULL,
  read_at           DATETIME        NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notif_business (business_id),
  KEY idx_notif_branch (branch_id),
  KEY idx_notif_user (user_id),
  KEY idx_notif_type (type),
  KEY idx_notif_read (read_at),
  KEY idx_notif_created (created_at),
  CONSTRAINT fk_notif_business
    FOREIGN KEY (business_id) REFERENCES businesses (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_notif_branch
    FOREIGN KEY (branch_id) REFERENCES branches (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_notif_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;