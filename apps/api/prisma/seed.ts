import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const hashPassword = async (password: string) => bcrypt.hash(password, 12);

const prisma = new PrismaClient();

const permissions = [
  // Auth
  { module: 'auth', action: 'login', description: 'Iniciar sesión' },
  { module: 'auth', action: 'logout', description: 'Cerrar sesión' },
  { module: 'auth', action: 'refresh', description: 'Refrescar token' },

  // Users
  { module: 'users', action: 'read', description: 'Ver usuarios' },
  { module: 'users', action: 'create', description: 'Crear usuarios' },
  { module: 'users', action: 'update', description: 'Modificar usuarios' },
  { module: 'users', action: 'delete', description: 'Eliminar usuarios' },

  // Employees
  { module: 'employees', action: 'read', description: 'Ver empleados' },
  { module: 'employees', action: 'create', description: 'Crear empleados' },
  { module: 'employees', action: 'update', description: 'Modificar empleados' },
  { module: 'employees', action: 'delete', description: 'Eliminar empleados' },
  { module: 'employees', action: 'export', description: 'Exportar empleados' },

  // Inventory
  { module: 'inventory', action: 'read', description: 'Ver inventario' },
  { module: 'inventory', action: 'create', description: 'Crear productos' },
  { module: 'inventory', action: 'update', description: 'Modificar productos' },
  { module: 'inventory', action: 'delete', description: 'Eliminar productos' },
  { module: 'inventory', action: 'adjust', description: 'Ajustar stock' },
  { module: 'inventory', action: 'public', description: 'Ver catálogo público' },

  // Warehouse
  { module: 'warehouse', action: 'read', description: 'Ver almacenes' },
  { module: 'warehouse', action: 'create', description: 'Crear almacenes' },
  { module: 'warehouse', action: 'update', description: 'Modificar almacenes' },
  { module: 'warehouse', action: 'delete', description: 'Eliminar almacenes' },
  { module: 'warehouse', action: 'transfer', description: 'Transferencias' },

  // Assets
  { module: 'assets', action: 'read', description: 'Ver activos' },
  { module: 'assets', action: 'create', description: 'Registrar activos' },
  { module: 'assets', action: 'update', description: 'Modificar activos' },
  { module: 'assets', action: 'delete', description: 'Eliminar activos' },
  { module: 'assets', action: 'maintenance', description: 'Gestionar mantenimientos' },
  { module: 'assets', action: 'assign', description: 'Asignar activos' },

  // Fleet
  { module: 'fleet', action: 'read', description: 'Ver flota vehicular' },
  { module: 'fleet', action: 'create', description: 'Registrar vehículos' },
  { module: 'fleet', action: 'update', description: 'Modificar vehículos' },
  { module: 'fleet', action: 'delete', description: 'Eliminar vehículos' },
  { module: 'fleet', action: 'maintenance', description: 'Mantenimiento vehicular' },

  // Requests
  { module: 'requests', action: 'create', description: 'Crear solicitudes' },
  { module: 'requests', action: 'read', description: 'Ver solicitudes' },
  { module: 'requests', action: 'approve', description: 'Aprobar solicitudes' },
  { module: 'requests', action: 'reject', description: 'Rechazar solicitudes' },

  // Reports
  { module: 'reports', action: 'view', description: 'Ver reportes' },
  { module: 'reports', action: 'export', description: 'Exportar reportes' },
  { module: 'reports', action: 'create', description: 'Crear reportes' },

  // Settings
  { module: 'settings', action: 'read', description: 'Ver configuración' },
  { module: 'settings', action: 'update', description: 'Modificar configuración' },
  { module: 'settings', action: 'system', description: 'Configuración del sistema' },

  // Audit
  { module: 'audit', action: 'read', description: 'Ver logs de auditoría' },
];

const roles = [
  {
    slug: 'super_admin',
    name: 'Super Administrador',
    level: 1,
    description: 'Acceso total al sistema, configuración de infraestructura',
    hasAccount: true,
    permissions: permissions.map((p) => `${p.module}:${p.action}`),
  },
  {
    slug: 'admin',
    name: 'Administrador (Dueños)',
    level: 2,
    description: 'Gestión integral del negocio',
    hasAccount: true,
    permissions: permissions
      .filter((p) => !['users:delete', 'settings:system', 'audit:read'].includes(`${p.module}:${p.action}`))
      .map((p) => `${p.module}:${p.action}`),
  },
  {
    slug: 'moderator',
    name: 'Moderador (Encargados)',
    level: 3,
    description: 'Gestión de módulos específicos',
    hasAccount: true,
    permissions: [
      'auth:login', 'auth:logout', 'auth:refresh',
      'employees:read', 'employees:create', 'employees:update',
      'inventory:read', 'inventory:create', 'inventory:update', 'inventory:adjust', 'inventory:public',
      'warehouse:read', 'warehouse:create', 'warehouse:update', 'warehouse:transfer',
      'assets:read', 'assets:create', 'assets:update', 'assets:maintenance', 'assets:assign',
      'fleet:read', 'fleet:create', 'fleet:update', 'fleet:maintenance',
      'requests:create', 'requests:read', 'requests:approve', 'requests:reject',
      'reports:view', 'reports:export',
      'settings:read',
    ],
  },
  {
    slug: 'operative',
    name: 'Personal Operativo',
    level: 4,
    description: 'Consulta y genera solicitudes',
    hasAccount: true,
    permissions: [
      'auth:login', 'auth:logout', 'auth:refresh',
      'employees:read',
      'inventory:read', 'inventory:public',
      'warehouse:read',
      'assets:read',
      'fleet:read',
      'requests:create', 'requests:read',
      'reports:view',
    ],
  },
  {
    slug: 'visitor',
    name: 'Visitante',
    level: 5,
    description: 'Acceso público al catálogo (sin cuenta)',
    hasAccount: false,
    permissions: ['inventory:public'],
  },
  {
    slug: 'auditor',
    name: 'Auditor',
    level: 6,
    description: 'Solo lectura para auditorías',
    hasAccount: true,
    permissions: [
      'auth:login', 'auth:logout', 'auth:refresh',
      'employees:read', 'employees:export',
      'inventory:read', 'inventory:public',
      'warehouse:read',
      'assets:read',
      'fleet:read',
      'requests:read',
      'reports:view', 'reports:export',
      'audit:read',
    ],
  },
];

async function main() {
  console.log('🌱 Starting seed...');

  // Create permissions
  console.log('Creating permissions...');
  for (const perm of permissions) {
    await prisma.permission.upsert({
      where: { module_action: { module: perm.module, action: perm.action } },
      update: {},
      create: perm,
    });
  }

  // Create roles
  console.log('Creating roles...');
  for (const role of roles) {
    const { permissions: permNames, ...roleData } = role;

    const permissionRecords = await prisma.permission.findMany({
      where: {
        OR: permNames.map((p) => {
          const [module, action] = p.split(':');
          return { module, action };
        }),
      },
    });

    await prisma.role.upsert({
      where: { slug: role.slug },
      update: {},
      create: {
        ...roleData,
        permissions: {
          create: permissionRecords.map((p) => ({
            permissionId: p.id,
          })),
        },
      },
    });
  }

  // Create default users
  console.log('Creating default users...');

  const superAdminRole = await prisma.role.findUnique({ where: { slug: 'super_admin' } });
  const adminRole = await prisma.role.findUnique({ where: { slug: 'admin' } });

  if (superAdminRole) {
    const existingSuperAdmin = await prisma.user.findUnique({
      where: { email: 'superadmin@exprooftecmx.tech' },
    });

    if (!existingSuperAdmin) {
      await prisma.user.create({
        data: {
          email: 'superadmin@exprooftecmx.tech',
          password: await hashPassword('SuperAdmin123!'),
          firstName: 'Super',
          lastName: 'Admin',
          roleId: superAdminRole.id,
        },
      });
      console.log('✅ Created superadmin@exprooftecmx.tech (password: SuperAdmin123!)');
    }
  }

  if (adminRole) {
    const existingAdmin = await prisma.user.findUnique({
      where: { email: 'admin@exprooftecmx.tech' },
    });

    if (!existingAdmin) {
      await prisma.user.create({
        data: {
          email: 'admin@exprooftecmx.tech',
          password: await hashPassword('Admin123!'),
          firstName: 'Admin',
          lastName: 'Dueño',
          roleId: adminRole.id,
        },
      });
      console.log('✅ Created admin@exprooftecmx.tech (password: Admin123!)');
    }
  }

  console.log('✅ Seed completed!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
