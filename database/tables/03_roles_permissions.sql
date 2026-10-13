-- ============================================================
-- 03_roles_permissions.sql
-- Roles, permisos y su relación
-- ============================================================

CREATE TABLE IF NOT EXISTS roles (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id       BIGINT UNSIGNED NULL COMMENT 'NULL = rol global del sistema',
  code              VARCHAR(50)     NOT NULL COMMENT 'owner, admin, manager, employee, viewer',
  name              VARCHAR(100)    NOT NULL,
  description       VARCHAR(255)    NULL,
  is_system         TINYINT(1)      NOT NULL DEFAULT 0 COMMENT '1 = no editable/borrable',
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_roles_business_code (business_id, code),
  KEY idx_roles_business (business_id),
  CONSTRAINT fk_roles_business
    FOREIGN KEY (business_id) REFERENCES businesses (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS permissions (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code              VARCHAR(100)    NOT NULL COMMENT 'ej: sales.create, inventory.view',
  module            VARCHAR(50)     NOT NULL COMMENT 'sales, inventory, cash, ...',
  action            VARCHAR(50)     NOT NULL COMMENT 'view, create, edit, delete, approve, cancel, export, manage',
  description       VARCHAR(255)    NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_permissions_code (code),
  KEY idx_permissions_module (module)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id           BIGINT UNSIGNED NOT NULL,
  permission_id     BIGINT UNSIGNED NOT NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (role_id, permission_id),
  KEY idx_rp_permission (permission_id),
  CONSTRAINT fk_rp_role
    FOREIGN KEY (role_id) REFERENCES roles (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_rp_permission
    FOREIGN KEY (permission_id) REFERENCES permissions (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;