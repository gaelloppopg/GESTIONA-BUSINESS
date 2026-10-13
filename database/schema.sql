-- ============================================================
-- GESTIONA BUSINESS — schema.sql
-- Script maestro: ejecuta todos los tables/*.sql en orden.
-- Uso:  mysql -u gestiona_app -p gestiona_business < database/schema.sql
-- ============================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 1;
SET sql_mode = 'STRICT_TRANS_TABLES,NO_ZERO_DATE,NO_ZERO_IN_DATE,ERROR_FOR_DIVISION_BY_ZERO';

-- 01-04 Núcleo
SOURCE database/tables/01_businesses.sql;
SOURCE database/tables/02_branches.sql;
SOURCE database/tables/03_roles_permissions.sql;
SOURCE database/tables/04_users.sql;

-- 05-09 Catálogos y almacén
SOURCE database/tables/05_employees.sql;
SOURCE database/tables/06_customers.sql;
SOURCE database/tables/07_suppliers.sql;
SOURCE database/tables/08_products.sql;
SOURCE database/tables/09_inventory.sql;

-- 10-13 Operaciones
SOURCE database/tables/10_movements.sql;
SOURCE database/tables/11_sales.sql;
SOURCE database/tables/12_purchases.sql;
SOURCE database/tables/13_expenses.sql;

-- 14-17 Caja, tareas, incidencias, notificaciones
SOURCE database/tables/14_cash.sql;
SOURCE database/tables/15_tasks.sql;
SOURCE database/tables/16_incidents.sql;
SOURCE database/tables/17_notifications.sql;

-- 18-19 Auditoría y archivos
SOURCE database/tables/18_audit.sql;
SOURCE database/tables/19_files.sql;

-- 20-23 Suscripciones y pagos
SOURCE database/tables/20_subscription_plans.sql;
SOURCE database/tables/21_subscriptions.sql;
SOURCE database/tables/22_payments.sql;
SOURCE database/tables/23_payment_events.sql;