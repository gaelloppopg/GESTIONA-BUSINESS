-- ============================================================
-- GESTIONA BUSINESS — seed.sql
-- Datos iniciales: planes, permisos, roles, categorías, demo.
-- Uso: mysql -u gestiona_app -p gestiona_business < database/seed.sql
-- ============================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 1;

-- ══════════════════════════════════════════════════════════════
-- 1. PLANES DE SUSCRIPCIÓN
-- ══════════════════════════════════════════════════════════════
INSERT INTO subscription_plans
  (code, name, description, price_mxn, billing_period,
   max_businesses, max_branches, max_users, max_products, features, is_active)
VALUES
  ('free', 'Free',
   'Plan gratuito para pequeños negocios que están comenzando.',
   0.00, 'monthly', 1, 1, 1, 100,
   JSON_ARRAY('ventas','inventario_basico','caja_basica','gastos_basicos','dashboard_basico'),
   1),

  ('business', 'Business',
   'Plan para negocios en crecimiento. Multi-sucursal, multi-usuario, reportes avanzados.',
   249.00, 'monthly', 1, 3, 5, 5000,
   JSON_ARRAY('ventas','inventario_avanzado','caja_completa','compras','gastos',
              'reportes_avanzados','dashboard_completo','empleados','tiempo_real',
              'alertas','tareas','incidencias','auditoria','import_export','reportes_pdf'),
   1),

  ('enterprise', 'Enterprise',
   'Plan para empresas con operaciones mayores. Múltiples sucursales, API, integraciones.',
   799.00, 'monthly', 5, 50, 15, 100000,
   JSON_ARRAY('todo_business','auditoria_avanzada','indicadores_avanzados','api',
              'integraciones','automatizaciones','soporte_prioritario','personalizaciones'),
   1)
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  description = VALUES(description),
  price_mxn = VALUES(price_mxn),
  features = VALUES(features);


-- ══════════════════════════════════════════════════════════════
-- 2. PERMISOS DEL SISTEMA
--    Patrón: modulo.accion
-- ══════════════════════════════════════════════════════════════
INSERT INTO permissions (code, module, action, description) VALUES
-- Dashboard
('dashboard.view',           'dashboard',   'view',    'Ver dashboard'),

-- Ventas
('sales.view',               'sales',       'view',    'Ver ventas'),
('sales.create',             'sales',       'create',  'Registrar ventas'),
('sales.edit',               'sales',       'edit',    'Editar ventas'),
('sales.cancel',             'sales',       'cancel',  'Cancelar ventas'),
('sales.export',             'sales',       'export',  'Exportar ventas'),

-- Inventario
('inventory.view',           'inventory',   'view',    'Ver inventario'),
('inventory.adjust',         'inventory',   'edit',    'Ajustar inventario'),
('inventory.transfer',       'inventory',   'edit',    'Transferir entre sucursales'),
('inventory.export',         'inventory',   'export',  'Exportar inventario'),

-- Productos
('products.view',            'products',    'view',    'Ver productos'),
('products.create',          'products',    'create',  'Crear productos'),
('products.edit',            'products',    'edit',    'Editar productos'),
('products.delete',          'products',    'delete',  'Eliminar productos'),
('products.import',          'products',    'create',  'Importar productos'),

-- Compras
('purchases.view',           'purchases',   'view',    'Ver compras'),
('purchases.create',         'purchases',   'create',  'Registrar compras'),
('purchases.cancel',         'purchases',   'cancel',  'Cancelar compras'),

-- Gastos
('expenses.view',            'expenses',    'view',    'Ver gastos'),
('expenses.create',          'expenses',    'create',  'Registrar gastos'),
('expenses.cancel',          'expenses',    'cancel',  'Cancelar gastos'),
('expenses.export',          'expenses',    'export',  'Exportar gastos'),

-- Caja
('cash.view',                'cash',        'view',    'Ver caja'),
('cash.open',                'cash',        'create',  'Abrir caja'),
('cash.close',               'cash',        'edit',    'Cerrar caja'),
('cash.movement',            'cash',        'create',  'Registrar movimientos de caja'),
('cash.view_all',            'cash',        'view',    'Ver caja de todas las sucursales'),

-- Clientes
('customers.view',           'customers',   'view',    'Ver clientes'),
('customers.create',         'customers',   'create',  'Crear clientes'),
('customers.edit',           'customers',   'edit',    'Editar clientes'),
('customers.delete',         'customers',   'delete',  'Eliminar clientes'),

-- Proveedores
('suppliers.view',           'suppliers',   'view',    'Ver proveedores'),
('suppliers.create',         'suppliers',   'create',  'Crear proveedores'),
('suppliers.edit',           'suppliers',   'edit',    'Editar proveedores'),
('suppliers.delete',         'suppliers',   'delete',  'Eliminar proveedores'),

-- Empleados
('employees.view',           'employees',   'view',    'Ver empleados'),
('employees.create',         'employees',   'create',  'Crear empleados'),
('employees.edit',           'employees',   'edit',    'Editar empleados'),
('employees.delete',         'employees',   'delete',  'Eliminar empleados'),

-- Sucursales
('branches.view',            'branches',    'view',    'Ver sucursales'),
('branches.create',          'branches',    'create',  'Crear sucursales'),
('branches.edit',            'branches',    'edit',    'Editar sucursales'),
('branches.delete',          'branches',    'delete',  'Eliminar sucursales'),

-- Tareas
('tasks.view',               'tasks',       'view',    'Ver tareas'),
('tasks.create',             'tasks',       'create',  'Crear tareas'),
('tasks.edit',               'tasks',       'edit',    'Editar tareas'),
('tasks.delete',             'tasks',       'delete',  'Eliminar tareas'),
('tasks.complete',           'tasks',       'edit',    'Marcar tareas como completadas'),

-- Incidencias
('incidents.view',           'incidents',   'view',    'Ver incidencias'),
('incidents.create',         'incidents',   'create',  'Reportar incidencias'),
('incidents.resolve',        'incidents',   'edit',    'Resolver incidencias'),

-- Reportes
('reports.view',             'reports',     'view',    'Ver reportes'),
('reports.export',           'reports',     'export',  'Exportar reportes'),

-- Indicadores
('kpis.view',                'kpis',        'view',    'Ver indicadores'),

-- Auditoría
('audit.view',               'audit',       'view',    'Ver auditoría'),

-- Notificaciones
('notifications.view',       'notifications','view',   'Ver notificaciones'),

-- Usuarios
('users.view',               'users',       'view',    'Ver usuarios'),
('users.create',             'users',       'create',  'Crear usuarios'),
('users.edit',               'users',       'edit',    'Editar usuarios'),
('users.delete',             'users',       'delete',  'Eliminar usuarios'),
('users.manage_permissions', 'users',       'manage',  'Administrar permisos'),

-- Seguridad
('security.view',            'security',    'view',    'Ver panel de seguridad'),
('security.manage',          'security',    'manage',  'Administrar seguridad'),

-- Suscripción
('subscription.view',        'subscription','view',    'Ver suscripción'),
('subscription.manage',      'subscription','manage',  'Administrar suscripción'),

-- Negocio
('business.view',            'business',    'view',    'Ver datos del negocio'),
('business.edit',            'business',    'edit',    'Editar datos del negocio')
ON DUPLICATE KEY UPDATE
  module = VALUES(module),
  action = VALUES(action),
  description = VALUES(description);


-- ══════════════════════════════════════════════════════════════
-- 3. NEGOCIO DEMO
-- ══════════════════════════════════════════════════════════════
INSERT INTO businesses
  (id, name, legal_name, email, phone, address, city, state, country, currency, timezone, status)
VALUES
  (1, 'Negocio Demo S.A. de C.V.', 'Negocio Demo S.A. de C.V.',
   'contacto@negociodemo.mx', '+52 55 1234 5678',
   'Av. Reforma 123', 'Ciudad de México', 'CDMX', 'México', 'MXN', 'America/Mexico_City', 'active')
ON DUPLICATE KEY UPDATE name = VALUES(name);


-- ══════════════════════════════════════════════════════════════
-- 4. ROLES GLOBALES (business_id = NULL → aplican a todos)
-- ══════════════════════════════════════════════════════════════
INSERT INTO roles (id, business_id, code, name, description, is_system) VALUES
  (1, NULL, 'owner',    'Propietario',       'Acceso total al negocio. Puede ver y administrar todo.', 1),
  (2, NULL, 'admin',    'Administrador',     'Administra las áreas autorizadas por el propietario.',   1),
  (3, NULL, 'manager',  'Encargado',         'Controla las operaciones de su sucursal.',               1),
  (4, NULL, 'employee', 'Empleado',          'Acceso limitado a las funciones de su trabajo.',         1),
  (5, NULL, 'viewer',   'Consulta',          'Solo lectura. No puede modificar información.',          1)
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  description = VALUES(description);


-- ══════════════════════════════════════════════════════════════
-- 5. ASIGNAR PERMISOS A ROLES
-- ══════════════════════════════════════════════════════════════

-- 5.1 OWNER → TODOS los permisos
INSERT INTO role_permissions (role_id, permission_id)
SELECT 1, id FROM permissions
ON DUPLICATE KEY UPDATE role_id = role_id;

-- 5.2 ADMIN → todos menos los críticos de seguridad y suscripción
INSERT INTO role_permissions (role_id, permission_id)
SELECT 2, id FROM permissions
WHERE code NOT IN (
  'security.manage',
  'subscription.manage',
  'users.manage_permissions',
  'business.edit'
)
ON DUPLICATE KEY UPDATE role_id = role_id;

-- 5.3 MANAGER → operación diaria de su sucursal
INSERT INTO role_permissions (role_id, permission_id)
SELECT 3, id FROM permissions
WHERE code IN (
  'dashboard.view',
  'sales.view','sales.create','sales.cancel','sales.export',
  'inventory.view','inventory.adjust','inventory.transfer','inventory.export',
  'products.view','products.create','products.edit',
  'purchases.view','purchases.create',
  'expenses.view','expenses.create',
  'cash.view','cash.open','cash.close','cash.movement',
  'customers.view','customers.create','customers.edit',
  'suppliers.view',
  'employees.view',
  'branches.view',
  'tasks.view','tasks.create','tasks.edit','tasks.complete',
  'incidents.view','incidents.create','incidents.resolve',
  'reports.view','reports.export',
  'kpis.view',
  'notifications.view',
  'subscription.view',
  'business.view'
)
ON DUPLICATE KEY UPDATE role_id = role_id;

-- 5.4 EMPLOYEE → solo lo necesario para su trabajo
INSERT INTO role_permissions (role_id, permission_id)
SELECT 4, id FROM permissions
WHERE code IN (
  'dashboard.view',
  'sales.view','sales.create',
  'inventory.view',
  'products.view',
  'cash.view','cash.open','cash.close','cash.movement',
  'customers.view','customers.create',
  'tasks.view','tasks.complete',
  'incidents.view','incidents.create',
  'notifications.view',
  'business.view'
)
ON DUPLICATE KEY UPDATE role_id = role_id;

-- 5.5 VIEWER → solo lectura
INSERT INTO role_permissions (role_id, permission_id)
SELECT 5, id FROM permissions
WHERE action = 'view' OR code IN ('reports.export')
ON DUPLICATE KEY UPDATE role_id = role_id;


-- ══════════════════════════════════════════════════════════════
-- 6. SUCURSALES DEMO
-- ══════════════════════════════════════════════════════════════
INSERT INTO branches
  (id, business_id, name, code, address, city, state, phone, status, opened_at)
VALUES
  (1, 1, 'Sucursal Centro', 'CENTRO', 'Av. Juárez 456', 'Ciudad de México', 'CDMX', '+52 55 1111 1111', 'active', '2024-01-15'),
  (2, 1, 'Sucursal Norte',  'NORTE',  'Calz. Vallejo 789', 'Ciudad de México', 'CDMX', '+52 55 2222 2222', 'active', '2024-06-01')
ON DUPLICATE KEY UPDATE name = VALUES(name);


-- ══════════════════════════════════════════════════════════════
-- 7. USUARIOS DEMO
--    Password para TODOS: Demo1234!
--    (hash bcrypt con 12 rondas)
-- ══════════════════════════════════════════════════════════════
SET @demo_hash = '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5UO4y5CqvLwPy';

INSERT INTO users
  (id, business_id, branch_id, role_id, first_name, last_name, email, phone,
   password_hash, status, email_verified_at, last_login_at)
VALUES
  (1, 1, 1, 1, 'Ana',    'García',   'owner@demo.mx',     '+52 55 1000 0001',
   @demo_hash, 'active', NOW(), NULL),

  (2, 1, 1, 2, 'Luis',   'Martínez', 'admin@demo.mx',     '+52 55 1000 0002',
   @demo_hash, 'active', NOW(), NULL),

  (3, 1, 1, 3, 'Carlos', 'Ramírez',  'manager@demo.mx',   '+52 55 1000 0003',
   @demo_hash, 'active', NOW(), NULL),

  (4, 1, 2, 4, 'Juan',   'Pérez',    'employee@demo.mx',  '+52 55 1000 0004',
   @demo_hash, 'active', NOW(), NULL)
ON DUPLICATE KEY UPDATE
  first_name = VALUES(first_name),
  last_name  = VALUES(last_name),
  status     = VALUES(status);


-- ══════════════════════════════════════════════════════════════
-- 8. FICHAS DE EMPLEADO (ligadas a los users 3 y 4)
-- ══════════════════════════════════════════════════════════════
INSERT INTO employees
  (id, business_id, branch_id, user_id, employee_code, position, department,
   hire_date, salary, salary_period, status)
VALUES
  (1, 1, 1, 3, 'EMP-001', 'Encargado de Sucursal', 'Operaciones',
   '2024-01-15', 12000.00, 'monthly', 'active'),

  (2, 1, 2, 4, 'EMP-002', 'Vendedor',              'Ventas',
   '2024-06-01', 8500.00,  'monthly', 'active')
ON DUPLICATE KEY UPDATE
  position = VALUES(position),
  status   = VALUES(status);


-- ══════════════════════════════════════════════════════════════
-- 9. CATEGORÍAS DE PRODUCTOS
-- ══════════════════════════════════════════════════════════════
INSERT INTO product_categories (id, business_id, name, description) VALUES
  (1, 1, 'Bebidas',        'Refrescos, aguas, jugos'),
  (2, 1, 'Alimentos',      'Productos comestibles'),
  (3, 1, 'Limpieza',       'Artículos de limpieza'),
  (4, 1, 'Papelería',      'Artículos de oficina'),
  (5, 1, 'General',        'Sin categoría específica')
ON DUPLICATE KEY UPDATE name = VALUES(name);


-- ══════════════════════════════════════════════════════════════
-- 10. CATEGORÍAS DE GASTOS
-- ══════════════════════════════════════════════════════════════
INSERT INTO expense_categories (id, business_id, name, description) VALUES
  (1, 1, 'Renta',           'Renta del local'),
  (2, 1, 'Servicios',       'Luz, agua, internet, teléfono'),
  (3, 1, 'Nómina',          'Sueldos y prestaciones'),
  (4, 1, 'Transporte',      'Gasolina, envíos, fletes'),
  (5, 1, 'Mantenimiento',   'Reparaciones y mantenimiento'),
  (6, 1, 'Insumos',         'Material de trabajo'),
  (7, 1, 'Publicidad',      'Marketing y publicidad'),
  (8, 1, 'Otros',           'Gastos varios')
ON DUPLICATE KEY UPDATE name = VALUES(name);


-- ══════════════════════════════════════════════════════════════
-- 11. SUSCRIPCIÓN DEMO (plan FREE)
-- ══════════════════════════════════════════════════════════════
INSERT INTO subscriptions
  (id, business_id, plan_id, status, started_at, current_period_start, current_period_end)
VALUES
  (1, 1,
   (SELECT id FROM subscription_plans WHERE code = 'free'),
   'free', NOW(), NOW(), DATE_ADD(NOW(), INTERVAL 100 YEAR))
ON DUPLICATE KEY UPDATE status = VALUES(status);


-- ══════════════════════════════════════════════════════════════
-- FIN
-- ══════════════════════════════════════════════════════════════
SELECT '✅ Seed aplicado correctamente' AS resultado;