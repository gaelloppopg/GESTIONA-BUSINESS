-- ============================================================
-- 05_employees.sql
-- Empleados (ficha laboral ligada a un user)
-- ============================================================

CREATE TABLE IF NOT EXISTS employees (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id       BIGINT UNSIGNED NOT NULL,
  branch_id         BIGINT UNSIGNED NULL,
  user_id           BIGINT UNSIGNED NOT NULL COMMENT 'Cuenta de acceso',
  employee_code     VARCHAR(50)     NULL COMMENT 'Número interno de empleado',
  position          VARCHAR(100)    NULL COMMENT 'Puesto',
  department        VARCHAR(100)    NULL,
  hire_date         DATE            NULL,
  termination_date  DATE            NULL,
  salary            DECIMAL(12,2)   NULL,
  salary_period     ENUM('hourly','daily','weekly','biweekly','monthly') NULL DEFAULT 'monthly',
  emergency_contact VARCHAR(150)    NULL,
  emergency_phone   VARCHAR(30)     NULL,
  notes             TEXT            NULL,
  status            ENUM('active','inactive','terminated') NOT NULL DEFAULT 'active',
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at        DATETIME        NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_employees_user (user_id),
  UNIQUE KEY uk_employees_business_code (business_id, employee_code),
  KEY idx_employees_business (business_id),
  KEY idx_employees_branch (branch_id),
  KEY idx_employees_status (status),
  CONSTRAINT fk_employees_business
    FOREIGN KEY (business_id) REFERENCES businesses (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_employees_branch
    FOREIGN KEY (branch_id) REFERENCES branches (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_employees_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;