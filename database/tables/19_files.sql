-- ============================================================
-- 19_files.sql
-- Archivos subidos (Cloudinary o local)
-- ============================================================

CREATE TABLE IF NOT EXISTS files (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id       BIGINT UNSIGNED NOT NULL,
  user_id           BIGINT UNSIGNED NULL,
  category          ENUM('invoice','receipt','document','evidence','image','other') NOT NULL DEFAULT 'other',
  original_name     VARCHAR(255)    NOT NULL,
  storage           ENUM('cloudinary','local','s3') NOT NULL DEFAULT 'cloudinary',
  storage_key       VARCHAR(500)    NOT NULL COMMENT 'public_id de Cloudinary o ruta local',
  url               VARCHAR(700)    NOT NULL,
  mime_type         VARCHAR(100)    NULL,
  size_bytes        BIGINT UNSIGNED NULL,
  reference_type    VARCHAR(50)     NULL,
  reference_id      BIGINT UNSIGNED NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at        DATETIME        NULL,
  PRIMARY KEY (id),
  KEY idx_files_business (business_id),
  KEY idx_files_user (user_id),
  KEY idx_files_category (category),
  KEY idx_files_reference (reference_type, reference_id),
  CONSTRAINT fk_files_business
    FOREIGN KEY (business_id) REFERENCES businesses (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_files_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;