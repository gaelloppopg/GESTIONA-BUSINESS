-- ============================================================
-- 04_users.sql
-- Usuarios del sistema (pertenecen a un negocio)
-- ============================================================

CREATE TABLE IF NOT EXISTS users (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id       BIGINT UNSIGNED NOT NULL,
  branch_id         BIGINT UNSIGNED NULL COMMENT 'Sucursal principal del usuario',
  role_id           BIGINT UNSIGNED NOT NULL,
  first_name        VARCHAR(100)    NOT NULL,
  last_name         VARCHAR(100)    NULL,
  email             VARCHAR(150)    NOT NULL,
  phone             VARCHAR(30)     NULL,
  password_hash     VARCHAR(255)    NOT NULL COMMENT 'bcrypt/argon2',
  avatar_url        VARCHAR(500)    NULL,
  status            ENUM('active','inactive','suspended','pending') NOT NULL DEFAULT 'pending',
  email_verified_at DATETIME        NULL,
  last_login_at     DATETIME        NULL,
  last_activity_at  DATETIME        NULL,
  failed_attempts   INT UNSIGNED    NOT NULL DEFAULT 0,
  locked_until      DATETIME        NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at        DATETIME        NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_users_email (email),
  KEY idx_users_business (business_id),
  KEY idx_users_branch (branch_id),
  KEY idx_users_role (role_id),
  KEY idx_users_status (status),
  CONSTRAINT fk_users_business
    FOREIGN KEY (business_id) REFERENCES businesses (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_users_branch
    FOREIGN KEY (branch_id) REFERENCES branches (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_users_role
    FOREIGN KEY (role_id) REFERENCES roles (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Aquí ya existe users, así que podemos cerrar la FK pendiente
-- de branches.manager_user_id
-- ------------------------------------------------------------
ALTER TABLE branches
  ADD CONSTRAINT fk_branches_manager
    FOREIGN KEY (manager_user_id) REFERENCES users (id)
    ON DELETE SET NULL ON UPDATE CASCADE;

-- ------------------------------------------------------------
-- Sesiones activas (refresh tokens)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_sessions (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id           BIGINT UNSIGNED NOT NULL,
  refresh_token_hash VARCHAR(255)   NOT NULL,
  user_agent        VARCHAR(255)    NULL,
  ip_address        VARCHAR(45)     NULL,
  expires_at        DATETIME        NOT NULL,
  revoked_at        DATETIME        NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_sessions_user (user_id),
  KEY idx_sessions_expires (expires_at),
  CONSTRAINT fk_sessions_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Recuperación de contraseña
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS password_resets (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id           BIGINT UNSIGNED NOT NULL,
  token_hash        VARCHAR(255)    NOT NULL,
  expires_at        DATETIME        NOT NULL,
  used_at           DATETIME        NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_pr_user (user_id),
  KEY idx_pr_token (token_hash),
  CONSTRAINT fk_pr_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Verificación de email / cuenta
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS email_verifications (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id           BIGINT UNSIGNED NOT NULL,
  token_hash        VARCHAR(255)    NOT NULL,
  expires_at        DATETIME        NOT NULL,
  verified_at       DATETIME        NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_ev_user (user_id),
  CONSTRAINT fk_ev_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;