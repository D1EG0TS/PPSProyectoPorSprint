# Sistema de Control de Acceso Basado en Roles (RBAC)

## 1. Overview

El sistema ExProof implementa un RBAC jerárquico con **6 roles**, de los cuales **5 tienen cuenta de acceso** al sistema y **1 rol (Visitante) es exclusivamente para acceso público sin autenticación**.

### Principios

1. **Principio de Mínimo Privilegio**: Cada rol tiene únicamente los permisos necesarios para su función
2. **Jerarquía**: Los roles superiores heredan permisos de roles inferiores
3. **Separación de Funciones**: Roles especializados para funciones críticas
4. **Acceso Público Controlado**: Catálogo visible sin autenticación para clientes/proveedores

---

## 2. Estructura de Roles

### 2.1 Definición de Roles

| ID | Rol | Nivel | Cuenta | Descripción |
|----|-----|-------|--------|-------------|
| 1 | **Super Administrador** | 1 | ✅ Sí | Control total del sistema, configuración de infraestructura y desarrollo |
| 2 | **Administrador (Dueños)** | 2 | ✅ Sí | Gestión integral del negocio, supervisión y administración completa |
| 3 | **Moderador (Encargados)** | 3 | ✅ Sí | Gestión de módulos específicos, ejecución de tareas operativas |
| 4 | **Personal Operativo** | 4 | ✅ Sí | Consulta información, genera solicitudes de materiales/EPP |
| 5 | **Visitante** | 5 | ❌ No | Acceso público al catálogo de productos/servicios |
| 6 | **Auditor** | 6 | ✅ Sí | Solo lectura para auditorías, sin capacidad de modificación |

### 2.2 Descripción Detallada de Roles

#### Super Administrador (Nivel 1)
- Acceso total al sistema
- Configuración de infraestructura técnica
- Gestión de usuarios y roles
- Acceso a logs del sistema
- Gestión de módulos y funcionalidades
- **No recomendado para uso diario operativo**

#### Administrador - Dueños (Nivel 2)
- Gestión completa de todos los módulos de negocio
- Supervisión de operaciones
- Gestión de usuarios (excepto otros admins)
- Reportes y estadísticas
- **Nivel ejecutivo/dueño del negocio**

#### Moderador - Encargados (Nivel 3)
- Gestión de módulos específicos asignados
- Aprobación de solicitudes
- Reportes operativos
- Puede gestionar: almacén, flota, EPP, activos
- **Enfocado en módulos específicos**

#### Personal Operativo (Nivel 4)
- Consulta de información general
- Generación de solicitudes de materiales/EPP
- Registro de actividades básicas
- **Para personal de campo y operaciones**

#### Visitante (Nivel 5) - Sin Cuenta
- **NO requiere cuenta de acceso**
- Acceso público al catálogo de productos y servicios
- Sin capacidad de modificación
- Sin acceso a información interna
- **Para clientes, proveedores, público general**

#### Auditor (Nivel 6)
- Solo lectura de todos los módulos
- Acceso a reportes y estadísticas
- Sin capacidad de creación/modificación/eliminación
- Generación de reportes de auditoría
- **Para auditores externos o internos**

### 2.3 Diagrama de Jerarquía

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         JERARQUÍA DE ROLES                              │
│                                                                          │
│    ┌───────────────────────────────────────────────────────────────┐   │
│    │                                                               │   │
│    │                        ┌─────────────────────┐                │   │
│    │                        │  Super Administrador │                │   │
│    │                        │     (Nivel 1)       │                │   │
│    │                        │  ★★★★★★★★★★★★      │                │   │
│    │                        └─────────┬───────────┘                │   │
│    │                                  │                            │   │
│    │                    ┌─────────────┴─────────────┐               │   │
│    │                    │                           │               │   │
│    │          ┌─────────▼─────────┐       ┌─────────▼─────────┐   │   │
│    │          │  Administrador    │       │      Auditor       │   │   │
│    │          │  - Dueños (2)    │       │    (Nivel 6)      │   │   │
│    │          │  ★★★★★★★★★★☆    │       │  ★★★★★★★★☆☆☆☆    │   │   │
│    │          └─────────┬─────────┘       └───────────────────┘   │   │
│    │                    │                                         │   │
│    │          ┌─────────▼─────────────────────────────────┐       │   │
│    │          │                                         │       │   │
│    │   ┌──────▼──────┐                        ┌──────────▼─────┐   │   │
│    │   │ Moderador   │                        │   Visitante    │   │   │
│    │   │ Encargados  │                        │  (Sin Cuenta)  │   │   │
│    │   │ (Nivel 3)  │                        │   (Nivel 5)    │   │   │
│    │   │ ★★★★★★★★☆☆ │                        │  ★☆☆☆☆☆☆☆☆☆☆   │   │   │
│    │   └──────┬──────┘                        └────────────────┘   │   │
│    │          │                                                     │   │
│    │   ┌──────▼──────────────────────────────────────┐            │   │
│    │   │                                              │            │   │
│    │   │              Personal Operativo              │            │   │
│    │   │                (Nivel 4)                    │            │   │
│    │   │              ★★★★★★★★☆☆☆☆                   │            │   │
│    │   │                                              │            │   │
│    │   └──────────────────────────────────────────────┘            │   │
│    │                                                               │   │
│    └───────────────────────────────────────────────────────────────┘   │
│                                                                          │
│    ★ = Acceso completo   ☆ = Acceso parcial   ○ = Sin acceso            │
│                                                                          │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Matriz de Permisos

### 3.1 Permisos por Módulo

| Módulo | Permiso | Descripción |
|--------|---------|-------------|
| **Auth** | `auth:login` | Iniciar sesión |
| | `auth:logout` | Cerrar sesión |
| | `auth:refresh` | Refrescar token |
| **Users** | `users:read` | Ver usuarios |
| | `users:create` | Crear usuarios |
| | `users:update` | Modificar usuarios |
| | `users:delete` | Eliminar usuarios |
| **Employees** | `employees:read` | Ver empleados |
| | `employees:create` | Crear empleados |
| | `employees:update` | Modificar empleados |
| | `employees:delete` | Eliminar empleados |
| | `employees:export` | Exportar datos |
| **Inventory** | `inventory:read` | Ver inventario |
| | `inventory:create` | Crear productos |
| | `inventory:update` | Modificar productos |
| | `inventory:delete` | Eliminar productos |
| | `inventory:adjust` | Ajustar stock |
| | `inventory:public` | Ver catálogo público |
| **Warehouse** | `warehouse:read` | Ver almacenes |
| | `warehouse:create` | Crear almacenes |
| | `warehouse:update` | Modificar almacenes |
| | `warehouse:delete` | Eliminar almacenes |
| | `warehouse:transfer` | Transferencias |
| **Assets** | `assets:read` | Ver activos |
| | `assets:create` | Registrar activos |
| | `assets:update` | Modificar activos |
| | `assets:delete` | Eliminar activos |
| | `assets:maintenance` | Gestionar mantenimientos |
| | `assets:assign` | Asignar activos |
| **Fleet** | `fleet:read` | Ver flota vehicular |
| | `fleet:create` | Registrar vehículos |
| | `fleet:update` | Modificar vehículos |
| | `fleet:delete` | Eliminar vehículos |
| | `fleet:maintenance` | Gestionar mantenimiento vehicular |
| **Requests** | `requests:create` | Crear solicitudes |
| | `requests:read` | Ver solicitudes |
| | `requests:approve` | Aprobar solicitudes |
| | `requests:reject` | Rechazar solicitudes |
| **Reports** | `reports:view` | Ver reportes |
| | `reports:export` | Exportar reportes |
| | `reports:create` | Crear reportes personalizados |
| **Settings** | `settings:read` | Ver configuración |
| | `settings:update` | Modificar configuración |
| | `settings:system` | Configuración del sistema |
| **Audit** | `audit:read` | Ver logs de auditoría |

### 3.2 Matriz Completa

| Permiso | Super Admin | Admin | Moderador | Op. | Auditor | Visitante |
|---------|:-----------:|:-----:|:---------:|:---:|:-------:|:---------:|
| | 1 | 2 | 3 | 4 | 6 | 5 |
| **AUTH** | | | | | | |
| auth:login | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| auth:logout | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| auth:refresh | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| **USERS** | | | | | | |
| users:read | ✅ | ✅ | ❌ | ❌ | ✅ | ❌ |
| users:create | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| users:update | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| users:delete | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **EMPLOYEES** | | | | | | |
| employees:read | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| employees:create | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| employees:update | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| employees:delete | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| employees:export | ✅ | ✅ | ✅ | ❌ | ✅ | ❌ |
| **INVENTORY** | | | | | | |
| inventory:read | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| inventory:create | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| inventory:update | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| inventory:delete | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| inventory:adjust | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| inventory:public | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **WAREHOUSE** | | | | | | |
| warehouse:read | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| warehouse:create | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| warehouse:update | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| warehouse:delete | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| warehouse:transfer | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| **ASSETS** | | | | | | |
| assets:read | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| assets:create | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| assets:update | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| assets:delete | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| assets:maintenance | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| assets:assign | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| **FLEET** | | | | | | |
| fleet:read | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| fleet:create | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| fleet:update | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| fleet:delete | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| fleet:maintenance | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| **REQUESTS** | | | | | | |
| requests:create | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| requests:read | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| requests:approve | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| requests:reject | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| **REPORTS** | | | | | | |
| reports:view | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| reports:export | ✅ | ✅ | ✅ | ❌ | ✅ | ❌ |
| reports:create | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| **SETTINGS** | | | | | | |
| settings:read | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| settings:update | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| settings:system | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **AUDIT** | | | | | | |
| audit:read | ✅ | ✅ | ❌ | ❌ | ✅ | ❌ |

---

## 4. Permisos Especiales por Módulo

### 4.1 Moderador - Gestión por Área

Los moderadores pueden tener permisos específicos según su área asignada:

| Área | Moderador puede Gestionar |
|------|-------------------------|
| **Almacén** | inventory:*, warehouse:*, requests:approve |
| **Flota** | fleet:*, assets:assign (vehículos) |
| **EPP** | inventory:*, requests:approve, assets:* (EPP) |
| **Activos Informáticos** | assets:*, requests:approve |
| **Múltiples** | Combinación de las anteriores |

```typescript
// Ejemplo de configuración de moderador por área
const moderatorPermissions = {
  warehouse_moderator: [
    'inventory:read', 'inventory:create', 'inventory:update', 'inventory:adjust',
    'warehouse:read', 'warehouse:create', 'warehouse:update', 'warehouse:transfer',
    'requests:read', 'requests:approve', 'requests:reject',
    'reports:view',
  ],
  fleet_moderator: [
    'fleet:read', 'fleet:create', 'fleet:update', 'fleet:maintenance',
    'assets:read', 'assets:create', 'assets:update', 'assets:assign',
    'requests:read', 'requests:approve', 'requests:reject',
    'reports:view',
  ],
};
```

---

## 5. Implementación

### 5.1 Schema de Base de Datos

```prisma
// apps/api/prisma/schema.prisma

model Role {
  id          String   @id @default(uuid())
  slug        String   @unique  // super_admin, admin, moderator, operative, auditor, visitor
  name        String   // Nombre visible
  level       Int      // 1-6, menor = más permisos
  description String?
  hasAccount  Boolean  @default(true)  // false solo para visitante
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  permissions RolePermission[]
  users       User[]
}

model Permission {
  id          String   @id @default(uuid())
  module      String   // auth, users, inventory, warehouse, etc.
  action      String   // read, create, update, delete, approve, etc.
  description String?
  
  roles       RolePermission[]

  @@unique([module, action])
  @@index([module])
}

model RolePermission {
  roleId       String
  permissionId String

  role       Role       @relation(fields: [roleId], references: [id], onDelete: Cascade)
  permission Permission @relation(fields: [permissionId], references: [id], onDelete: Cascade)

  @@id([roleId, permissionId])
}

model User {
  id            String    @id @default(uuid())
  email         String    @unique
  password      String
  firstName     String
  lastName      String
  roleId        String
  isActive      Boolean   @default(true)
  lastLoginAt   DateTime?
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  role          Role      @relation(fields: [roleId], references: [id])
  sessions      Session[]
  auditLogs     AuditLog[]

  @@index([email])
  @@index([roleId])
}
```

### 5.2 Seed de Roles y Permisos

```typescript
// apps/api/prisma/seed.ts
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const permissions = [
  // Auth
  { module: 'auth', action: 'login' },
  { module: 'auth', action: 'logout' },
  { module: 'auth', action: 'refresh' },
  
  // Users
  { module: 'users', action: 'read' },
  { module: 'users', action: 'create' },
  { module: 'users', action: 'update' },
  { module: 'users', action: 'delete' },
  
  // Employees
  { module: 'employees', action: 'read' },
  { module: 'employees', action: 'create' },
  { module: 'employees', action: 'update' },
  { module: 'employees', action: 'delete' },
  { module: 'employees', action: 'export' },
  
  // Inventory
  { module: 'inventory', action: 'read' },
  { module: 'inventory', action: 'create' },
  { module: 'inventory', action: 'update' },
  { module: 'inventory', action: 'delete' },
  { module: 'inventory', action: 'adjust' },
  { module: 'inventory', action: 'public' },
  
  // Warehouse
  { module: 'warehouse', action: 'read' },
  { module: 'warehouse', action: 'create' },
  { module: 'warehouse', action: 'update' },
  { module: 'warehouse', action: 'delete' },
  { module: 'warehouse', action: 'transfer' },
  
  // Assets
  { module: 'assets', action: 'read' },
  { module: 'assets', action: 'create' },
  { module: 'assets', action: 'update' },
  { module: 'assets', action: 'delete' },
  { module: 'assets', action: 'maintenance' },
  { module: 'assets', action: 'assign' },
  
  // Fleet
  { module: 'fleet', action: 'read' },
  { module: 'fleet', action: 'create' },
  { module: 'fleet', action: 'update' },
  { module: 'fleet', action: 'delete' },
  { module: 'fleet', action: 'maintenance' },
  
  // Requests
  { module: 'requests', action: 'create' },
  { module: 'requests', action: 'read' },
  { module: 'requests', action: 'approve' },
  { module: 'requests', action: 'reject' },
  
  // Reports
  { module: 'reports', action: 'view' },
  { module: 'reports', action: 'export' },
  { module: 'reports', action: 'create' },
  
  // Settings
  { module: 'settings', action: 'read' },
  { module: 'settings', action: 'update' },
  { module: 'settings', action: 'system' },
  
  // Audit
  { module: 'audit', action: 'read' },
];

const roles = [
  {
    slug: 'super_admin',
    name: 'Super Administrador',
    level: 1,
    description: 'Acceso total al sistema, configuración de infraestructura',
    hasAccount: true,
    permissions: permissions.map(p => `${p.module}:${p.action}`),
  },
  {
    slug: 'admin',
    name: 'Administrador (Dueños)',
    level: 2,
    description: 'Gestión integral del negocio',
    hasAccount: true,
    permissions: permissions
      .filter(p => !['users:delete', 'settings:system', 'audit:read'].includes(`${p.module}:${p.action}`))
      .map(p => `${p.module}:${p.action}`),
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
      'reports:view', 'reports:export', 'reports:create',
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
    permissions: [
      'inventory:public',
    ],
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
  console.log('Seeding permissions...');
  
  for (const perm of permissions) {
    await prisma.permission.upsert({
      where: { module_action: { module: perm.module, action: perm.action } },
      update: {},
      create: perm,
    });
  }

  console.log('Seeding roles...');
  
  for (const role of roles) {
    const { permissions: permNames, ...roleData } = role;
    
    const permissionRecords = await prisma.permission.findMany({
      where: {
        OR: permNames.map(p => {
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
          create: permissionRecords.map(p => ({
            permissionId: p.id,
          })),
        },
      },
    });
  }

  console.log('Seeding complete!');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
```

### 5.3 Middleware de Autorización

```typescript
// apps/api/src/plugins/auth.ts
import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

declare module 'fastify' {
  interface FastifyRequest {
    user?: {
      id: string;
      email: string;
      roleId: string;
      role: {
        slug: string;
        name: string;
        level: number;
        hasAccount: boolean;
      };
    };
  }
}

export async function requirePermission(permission: string) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    // Verificar si el rol tiene cuenta (excepto para endpoints públicos)
    if (request.user?.role && !request.user.role.hasAccount) {
      return reply.code(403).send({ 
        error: 'Forbidden',
        message: 'Este rol no tiene cuenta de acceso'
      });
    }

    if (!request.user) {
      return reply.code(401).send({ error: 'Unauthorized' });
    }

    const user = await prisma.user.findUnique({
      where: { id: request.user.id },
      include: {
        role: {
          include: {
            permissions: {
              include: { permission: true },
            },
          },
        },
      },
    });

    const hasPermission = user?.role.permissions.some(
      (rp) => `${rp.permission.module}:${rp.permission.action}` === permission
    );

    if (!hasPermission) {
      return reply.code(403).send({ 
        error: 'Forbidden',
        message: `Permission denied: ${permission}`
      });
    }
  };
}

export async function requireMinLevel(maxLevel: number) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.user || !request.user.role) {
      return reply.code(401).send({ error: 'Unauthorized' });
    }

    // Nivel mayor = menos permisos
    if (request.user.role.level > maxLevel) {
      return reply.code(403).send({ 
        error: 'Forbidden',
        message: `Minimum role level required: ${maxLevel}`
      });
    }
  };
}

// Verificar si tiene cuenta
export async function requireAccount() {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.user || !request.user.role) {
      return reply.code(401).send({ error: 'Unauthorized' });
    }

    if (!request.user.role.hasAccount) {
      return reply.code(403).send({ 
        error: 'Forbidden',
        message: 'Este endpoint requiere cuenta de acceso'
      });
    }
  };
}
```

### 5.4 Uso en Rutas

```typescript
// apps/api/src/modules/inventory/routes.ts
import { FastifyInstance } from 'fastify';
import { requirePermission } from '../../plugins/auth';

export async function inventoryRoutes(fastify: FastifyInstance) {
  
  // Catálogo público - NO requiere autenticación
  fastify.get('/inventory/public', async (request, reply) => {
    // Lógica para catálogo público
    // Solo devuelve productos marcados como públicos
  });

  // Inventario completo - Requiere auth
  fastify.get('/inventory', {
    preHandler: [requirePermission('inventory:read')],
  }, async (request, reply) => {
    // Handler...
  });

  // Crear producto
  fastify.post('/inventory', {
    preHandler: [requirePermission('inventory:create')],
  }, async (request, reply) => {
    // Handler...
  });

  // Eliminar producto - Solo Admin y Super Admin
  fastify.delete('/inventory/:id', {
    preHandler: [requirePermission('inventory:delete')],
  }, async (request, reply) => {
    // Handler...
  });
}
```

---

## 6. Frontend: Hook de Permisos

```typescript
// packages/auth/src/hooks/usePermission.ts
import { useAuthStore } from '../stores/auth.store';

type Permission = string;

export function usePermission(permission: Permission): boolean {
  const user = useAuthStore((state) => state.user);
  
  if (!user?.permissions) return false;
  
  return user.permissions.includes(permission);
}

export function usePermissions(permissions: Permission[]): boolean[] {
  const user = useAuthStore((state) => state.user);
  
  if (!user?.permissions) return permissions.map(() => false);
  
  return permissions.map(p => user.permissions!.includes(p));
}

export function useCanAccess(maxLevel: number): boolean {
  const user = useAuthStore((state) => state.user);
  
  if (!user?.roleLevel) return false;
  
  return user.roleLevel <= maxLevel;
}

export function useHasAccount(): boolean {
  const user = useAuthStore((state) => state.user);
  
  return user?.roleHasAccount ?? false;
}

// Ejemplo de uso en componente
/*
function InventoryPage() {
  const canCreate = usePermission('inventory:create');
  const canDelete = usePermission('inventory:delete');
  const canApprove = usePermission('requests:approve');
  
  return (
    <div>
      <h1>Gestión de Inventario</h1>
      {canCreate && <Button>Nuevo Producto</Button>}
      <InventoryTable 
        onDelete={canDelete ? handleDelete : undefined}
        onApprove={canApprove ? handleApprove : undefined}
      />
    </div>
  );
}
*/
```

### 6.1 Componente ProtectedRoute

```typescript
// apps/web/src/components/auth/ProtectedRoute.tsx
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/auth.store';
import { usePermission, useHasAccount } from '@exproof/auth';

interface ProtectedRouteProps {
  children: React.ReactNode;
  permission?: string;
  minLevel?: number;
  requireAccount?: boolean;
  fallback?: React.ReactNode;
}

export function ProtectedRoute({ 
  children, 
  permission,
  minLevel,
  requireAccount = true,
  fallback 
}: ProtectedRouteProps) {
  const { isAuthenticated, isLoading } = useAuthStore();
  const hasAccount = useHasAccount();
  const router = useRouter();

  const hasPermission = permission ? usePermission(permission) : true;
  const hasLevel = minLevel ? useCanAccess(minLevel) : true;

  useEffect(() => {
    if (!isLoading) {
      if (!isAuthenticated) {
        router.push('/login');
      } else if (requireAccount && !hasAccount) {
        router.push('/');
      }
    }
  }, [isLoading, isAuthenticated, hasAccount, requireAccount, router]);

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (!isAuthenticated || (requireAccount && !hasAccount) || !hasPermission || !hasLevel) {
    return fallback ?? <AccessDenied />;
  }

  return <>{children}</>;
}
```

---

## 7. Catálogo Público (Visitante)

### 7.1 Endpoint Público

El catálogo público es accesible sin autenticación para mostrar productos y servicios disponibles.

```typescript
// apps/api/src/modules/inventory/routes/public.ts

export async function publicCatalogRoutes(fastify: FastifyInstance) {
  
  // GET /catalog/products - Lista pública de productos
  fastify.get('/catalog/products', {
    schema: {
      querystring: {
        type: 'object',
        properties: {
          category: { type: 'string' },
          search: { type: 'string' },
          page: { type: 'integer' },
          limit: { type: 'integer' },
        }
      }
    }
  }, async (request, reply) => {
    const { category, search, page = 1, limit = 20 } = request.query;
    
    const products = await prisma.product.findMany({
      where: {
        isPublic: true,
        isActive: true,
        ...(category && { categoryId: category }),
        ...(search && {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } },
          ]
        }),
      },
      include: {
        category: { select: { name: true } },
      },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      success: true,
      data: {
        products,
        pagination: { page, limit }
      }
    };
  });

  // GET /catalog/categories - Categorías públicas
  fastify.get('/catalog/categories', async (request, reply) => {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      select: { id: true, name: true, description: true },
    });

    return { success: true, data: { categories } };
  });

  // GET /catalog/services - Servicios públicos
  fastify.get('/catalog/services', async (request, reply) => {
    const services = await prisma.service.findMany({
      where: { isPublic: true, isActive: true },
    });

    return { success: true, data: { services } };
  });
}
```

### 7.2 Página Pública (Sin Auth)

```
apps/web/src/app/(public)/
├── layout.tsx              # Layout sin sidebar ni header de app
├── page.tsx                 # Landing/redirect
├── catalog/
│   ├── page.tsx            # Catálogo de productos
│   └── [category]/
│       └── page.tsx        # Productos por categoría
└── services/
    └── page.tsx            # Lista de servicios
```

---

## 8. Roles de Usuario Inicial

Para el primer acceso al sistema, se crearán los siguientes usuarios:

| Email | Password | Rol | Nivel |
|-------|----------|-----|-------|
| superadmin@exprooftecmx.tech | Cambiar en primer login | Super Administrador | 1 |
| admin@exprooftecmx.tech | Cambiar en primer login | Administrador (Dueños) | 2 |

**Nota**: El rol Visitante no tiene usuarios asociados, es exclusivamente para acceso público.

---

## 9. Auditoría de Permisos

Todas las acciones sensibles se registran en el audit log:

```typescript
// apps/api/src/utils/audit.ts
interface AuditLog {
  id: string;
  userId: string | null;
  action: 'CREATE' | 'READ' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT';
  resource: string;
  resourceId?: string;
  changes?: Record<string, { old: any; new: any }>;
  ip: string;
  userAgent: string;
  timestamp: Date;
}
```

### Acciones Auditadas

- Inicio/cierre de sesión
- Creación, modificación, eliminación de usuarios
- Cambios de rol
- Aprobación/rechazo de solicitudes
- Modificaciones en configuración del sistema
- Exportación de datos sensibles
- Movimientos de inventario
- Asignación de activos

---

## 10. Resumen Visual de Roles

```
┌────────────────────────────────────────────────────────────────────────────┐
│                        RESUMEN DE ROLES                                    │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│  ┌──────────────────┬────────────┬───────────┬───────────────────────┐   │
│  │      Rol         │   Nivel    │   Cuenta  │         Uso           │   │
│  ├──────────────────┼────────────┼───────────┼───────────────────────┤   │
│  │ Super Admin      │     1      │    ✅      │ Mantenimiento técnico  │   │
│  │ Admin (Dueños)   │     2      │    ✅      │ Dirección/Gestión     │   │
│  │ Moderador        │     3      │    ✅      │ Gestión por módulos   │   │
│  │ Personal Op.     │     4      │    ✅      │ Campo/Operaciones     │   │
│  │ Auditor          │     6      │    ✅      │ Auditoría/Lectura     │   │
│  │ Visitante        │     5      │    ❌      │ Catálogo público      │   │
│  └──────────────────┴────────────┴───────────┴───────────────────────┘   │
│                                                                            │
└────────────────────────────────────────────────────────────────────────────┘
```
