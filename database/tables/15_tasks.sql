-- ============================================================
-- 15_tasks.sql
-- Tareas asignadas por el propietario a empleados
-- ============================================================

CREATE TABLE IF NOT EXISTS tasks (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id       BIGINT UNSIGNED NOT NULL,
  branch_id         BIGINT UNSIGNED NULL,
  assigned_to       BIGINT UNSIGNED NOT NULL,
  assigned_by       BIGINT UNSIGNED NOT NULL,
  title             VARCHAR(200)    NOT NULL,
  description       TEXT            NULL,
  priority          ENUM('low','medium','high','urgent') NOT NULL DEFAULT 'medium',
  status            ENUM('pending','in_progress','completed','canceled') NOT NULL DEFAULT 'pending',
  due_date          DATETIME        NULL,
  completed_at      DATETIME        NULL,
  evidence_url      VARCHAR(500)    NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_tasks_business (business_id),
  KEY idx_tasks_branch (branch_id),
  KEY idx_tasks_assigned_to (assigned_to),
  KEY idx_tasks_assigned_by (assigned_by),
  KEY idx_tasks_status (status),
  KEY idx_tasks_due (due_date),
  CONSTRAINT fk_tasks_business
    FOREIGN KEY (business_id) REFERENCES businesses (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_tasks_branch
    FOREIGN KEY (branch_id) REFERENCES branches (id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_tasks_assigned_to
    FOREIGN KEY (assigned_to) REFERENCES users (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_tasks_assigned_by
    FOREIGN KEY (assigned_by) REFERENCES users (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;