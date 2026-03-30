# Prompts por Módulo - ExProof System

## Instrucciones de Uso

Este documento contiene las plantillas de prompts específicas para cada módulo del sistema. Copiar y adaptar según necesidad.

---

## PROMPT: Módulo Auth - Fase 1

```
═══════════════════════════════════════════════════════════════════════════════
                      PROMPT: MÓDULO AUTH - FASE 1
═══════════════════════════════════════════════════════════════════════════════

DESARROLLADOR: Dev 1
MÓDULO: Authentication & Authorization
TIPO: Backend + Frontend
PRIORIDAD: CRÍTICA (bloquea todo)

─────────────────────────────────────────────────────────────────────────────
REQUISITOS FUNCIONALES
─────────────────────────────────────────────────────────────────────────────

1. REGISTRO DE USUARIOS
   - Email único (validar formato + existencia)
   - Contraseña: mínimo 8 caracteres, 1 mayúscula, 1 número
   - Nombre(s) y apellido(s)
   - Asignación de rol (solo para Super Admin al crear)
   - Hash con bcrypt (12 rounds)

2. INICIO DE SESIÓN (LOGIN)
   - Email + contraseña
   - Retornar access token (15 min) + refresh token (7 días)
   - Registrar lastLoginAt
   - Rate limit: 5 intentos por 15 minutos

3. CIERRE DE SESIÓN (LOGOUT)
   - Invalidar refresh token en DB
   - Limpiar cookies/tokens del cliente

4. REFRESCO DE TOKEN
   - Recibir refresh token válido
   - Generar nuevo access token
   - Rotación: invalidar refresh token usado, generar nuevo
   - Si refresh token expirado: forzar login

5. OBTENER USUARIO ACTUAL
   - GET /auth/me
   - Retornar datos de usuario + rol + permisos

─────────────────────────────────────────────────────────────────────────────
STRUCTURA DE ARCHIVOS A CREAR
─────────────────────────────────────────────────────────────────────────────

apps/api/src/modules/auth/
├── routes.ts        # Endpoints
├── service.ts       # Lógica de negocio
├── schemas.ts       # Validación Zod
├── controller.ts    # Handlers
└── utils.ts         # Helpers JWT

apps/web/src/app/(auth)/
├── login/page.tsx
└── register/page.tsx

packages/auth/
├── src/
│   ├── hooks/useAuth.ts
│   ├── hooks/useLogin.ts
│   ├── hooks/useLogout.ts
│   ├── stores/auth.store.ts
│   └── utils/token.ts

─────────────────────────────────────────────────────────────────────────────
SCHEMA PRISMA - Modelos a crear/actualizar
─────────────────────────────────────────────────────────────────────────────

model User {
  id            String    @id @default(uuid())
  email         String    @unique
  password      String
  firstName     String
  lastName      String
  roleId        String
  role          Role      @relation(...)
  isActive      Boolean   @default(true)
  lastLoginAt   DateTime?
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  sessions      Session[]
}

model Session {
  id           String   @id @default(uuid())
  userId       String
  refreshToken String   @unique
  expiresAt    DateTime
  createdAt    DateTime @default(now())
  revokedAt   DateTime?
}

─────────────────────────────────────────────────────────────────────────────
ENDPOINTS API
─────────────────────────────────────────────────────────────────────────────

POST /auth/register
  Body: { email, password, firstName, lastName, roleId? }
  Response: { user, tokens }
  Auth: Ninguna (público)

POST /auth/login
  Body: { email, password }
  Response: { user, tokens }
  Auth: Ninguna (público)

POST /auth/logout
  Body: { refreshToken }
  Response: { success: true }
  Auth: Access token

POST /auth/refresh
  Body: { refreshToken }
  Response: { accessToken, expiresIn }
  Auth: Ninguna (público)

GET /auth/me
  Response: { user }
  Auth: Access token (cualquier rol)

─────────────────────────────────────────────────────────────────────────────
SEGURIDAD REQUERIDA
─────────────────────────────────────────────────────────────────────────────

✅ Contraseñas hasheadas con bcrypt (12 rounds)
✅ JWT con firma HS256
✅ Refresh tokens encriptados en DB
✅ Rate limiting en /auth/login (5/15min)
✅ Validación de email y contraseña
✅ No exponer passwords en respuestas
✅ HttpOnly cookies para refresh token (production)

─────────────────────────────────────────────────────────────────────────────
TESTS REQUERIDOS
─────────────────────────────────────────────────────────────────────────────

- Registro exitoso
- Registro con email duplicado → 409
- Login exitoso
- Login con credenciales inválidas → 401
- Token expirado → 401
- Refresh token inválido → 401
- Logout invalida sesión

═══════════════════════════════════════════════════════════════════════════════
```

---

## PROMPT: Módulo RBAC - Fase 1

```
═══════════════════════════════════════════════════════════════════════════════
                      PROMPT: MÓDULO RBAC - FASE 1
═══════════════════════════════════════════════════════════════════════════════

DESARROLLADOR: Dev 1
MÓDULO: Roles & Permissions (RBAC)
TIPO: Backend + Frontend
PRIORIDAD: CRÍTICA (depende de Auth)

─────────────────────────────────────────────────────────────────────────────
LOS 6 ROLES DEL SISTEMA
─────────────────────────────────────────────────────────────────────────────

| Nivel | Slug | Nombre | hasAccount | Descripción |
|-------|------|--------|------------|-------------|
| 1 | super_admin | Super Administrador | true | Control total, config técnica |
| 2 | admin | Administrador (Dueños) | true | Gestión integral negocio |
| 3 | moderator | Moderador (Encargados) | true | Gestión módulos específicos |
| 4 | operative | Personal Operativo | true | Consulta, genera solicitudes |
| 5 | visitor | Visitante | false | Catálogo público (sin cuenta) |
| 6 | auditor | Auditor | true | Solo lectura para auditorías |

─────────────────────────────────────────────────────────────────────────────
PERMISOS POR MÓDULO
─────────────────────────────────────────────────────────────────────────────

AUTH: login, logout, refresh
USERS: read, create, update, delete
INVENTORY: read, create, update, delete, adjust, public
WAREHOUSE: read, create, update, delete, transfer
ASSETS: read, create, update, delete, maintenance, assign
FLEET: read, create, update, delete, maintenance
REQUESTS: create, read, approve, reject
REPORTS: view, export, create
SETTINGS: read, update, system
AUDIT: read

─────────────────────────────────────────────────────────────────────────────
MATRIZ DE PERMISOS
─────────────────────────────────────────────────────────────────────────────

Super Admin: TODOS los permisos
Admin: TODOS excepto users:delete, settings:system
Moderator: inventory, warehouse, assets, fleet, requests (por área)
Operative: read general + requests:create
Auditor: solo read + audit:read
Visitor: SOLO inventory:public (sin cuenta)

─────────────────────────────────────────────────────────────────────────────
SCHEMA PRISMA
─────────────────────────────────────────────────────────────────────────────

model Permission {
  id       String @id @default(uuid())
  module   String
  action   String
  roles    RolePermission[]
  
  @@unique([module, action])
}

model RolePermission {
  roleId       String
  permissionId String
  
  role       Role       @relation(...)
  permission Permission @relation(...)
  
  @@id([roleId, permissionId])
}

─────────────────────────────────────────────────────────────────────────────
MIDDLEWARE DE AUTORIZACIÓN
─────────────────────────────────────────────────────────────────────────────

// Middleware para verificar permiso específico
requirePermission('inventory:create')

// Middleware para verificar nivel máximo
requireMinLevel(3) // Nivel 3 o menor (más permisos)

// Middleware para verificar que tiene cuenta
requireAccount() // Rechaza rol Visitor

─────────────────────────────────────────────────────────────────────────────
SEED DATA - Roles y Permisos
─────────────────────────────────────────────────────────────────────────────

Crear archivo seed.ts con:
1. Todos los permisos (33 total)
2. Los 6 roles con sus permisos asignados
3. 2 usuarios iniciales:
   - superadmin@exprooftecmx.tech (Super Admin)
   - admin@exprooftecmx.tech (Admin)

═══════════════════════════════════════════════════════════════════════════════
```

---

## PROMPT: Módulo Users CRUD - Fase 1

```
═══════════════════════════════════════════════════════════════════════════════
                      PROMPT: MÓDULO USERS CRUD - FASE 1
═══════════════════════════════════════════════════════════════════════════════

DESARROLLADOR: Dev 1
MÓDULO: Users Management
TIPO: Backend + Frontend
PRIORIDAD: MEDIA (depende de Auth + RBAC)

─────────────────────────────────────────────────────────────────────────────
ENDPOINTS CRUD
─────────────────────────────────────────────────────────────────────────────

GET /users
  Query: page, limit, search, roleId, isActive
  Response: { users[], pagination }
  Permiso: users:read
  Nota: No retornar password

GET /users/:id
  Response: { user }
  Permiso: users:read

POST /users
  Body: { email, password, firstName, lastName, roleId }
  Response: { user }
  Permiso: users:create
  Restricción: Solo Admin y Super Admin pueden crear usuarios

PUT /users/:id
  Body: { firstName?, lastName?, roleId?, isActive? }
  Response: { user }
  Permiso: users:update
  Restricción: Super Admin puede cambiar cualquier rol

DELETE /users/:id
  Response: { success: true }
  Permiso: users:delete
  Restricción: SOLO Super Admin
  Tipo: Soft delete (isActive = false)

─────────────────────────────────────────────────────────────────────────────
PAGINACIÓN
─────────────────────────────────────────────────────────────────────────────

Siempre incluir en respuestas de lista:
{
  pagination: {
    page: number,
    limit: number,
    total: number,
    totalPages: number,
    hasNextPage: boolean,
    hasPrevPage: boolean
  }
}

─────────────────────────────────────────────────────────────────────────────
VALIDACIÓN ZOD
─────────────────────────────────────────────────────────────────────────────

createUserSchema: { email, password, firstName, lastName, roleId }
updateUserSchema: { firstName?, lastName?, roleId?, isActive? }
queryUserSchema: { page?, limit?, search?, roleId?, isActive? }

─────────────────────────────────────────────────────────────────────────────
AUDIT LOG
─────────────────────────────────────────────────────────────────────────────

Registrar en AuditLog para cada operación:
- CREATE: quién creó, datos del usuario creado
- UPDATE: quién actualizó, campos cambiados
- DELETE: quién eliminó, datos antes de eliminar

═══════════════════════════════════════════════════════════════════════════════
```

---

## PROMPT: Módulo Inventario - Fase 2

```
═══════════════════════════════════════════════════════════════════════════════
                      PROMPT: MÓDULO INVENTARIO - FASE 2
═══════════════════════════════════════════════════════════════════════════════

DESARROLLADOR: Dev 2
MÓDULO: Inventory & Stock
TIPO: Backend + Frontend
PRIORIDAD: ALTA

─────────────────────────────────────────────────────────────────────────────
CONTEXTO
─────────────────────────────────────────────────────────────────────────────

- Este módulo depende de Auth y RBAC (Fase 1 completa)
- Usuario inicial de prueba: admin@exprooftecmx.tech
- DB: PostgreSQL con Prisma

─────────────────────────────────────────────────────────────────────────────
REQUISITOS FUNCIONALES
─────────────────────────────────────────────────────────────────────────────

1. GESTIÓN DE PRODUCTOS
   - CRUD completo de productos
   - Campos: sku, name, description, categoryId, unit, unitPrice, minStock, maxStock
   - Búsqueda por nombre, sku
   - Filtros por categoría

2. GESTIÓN DE CATEGORÍAS
   - CRUD de categorías
   - Soporte para categorías padre/hijo
   - Categorías públicas para catálogo

3. CONTROL DE STOCK
   - Stock por almacén (tabla Stock)
   - Alertas cuando stock < minStock
   - Ajustes de stock (incremento/decremento con razón)

4. MOVIMIENTOS CON TRAZABILIDAD
   - Registro de cada movimiento
   - Campos obligatorios:
     * ¿Quién? → performedBy (user_id)
     * ¿Cuándo? → createdAt (timestamp automático)
     * ¿Qué? → product_id, quantity, type
     * ¿Por qué? → reason, notes
   - Tipos: ENTRADA, SALIDA, AJUSTE, TRANSFERENCIA

5. ALMACENES
   - CRUD de almacenes
   - Transferencias entre almacenes

─────────────────────────────────────────────────────────────────────────────
MODELOS PRISMA A CREAR
─────────────────────────────────────────────────────────────────────────────

model Product {
  id          String   @id @default(uuid())
  sku         String   @unique
  name        String
  description String?
  categoryId  String
  unit        String   @default("pieza")
  unitPrice   Decimal
  minStock    Int      @default(0)
  maxStock    Int?
  isActive    Boolean  @default(true)
  isPublic    Boolean  @default(false)  // Para catálogo público
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  category    Category @relation(...)
  stock       Stock[]
  movements   StockMovement[]
}

model Category {
  id          String    @id @default(uuid())
  name        String
  code        String    @unique
  parentId    String?
  isPublic    Boolean   @default(true)
  createdAt   DateTime  @default(now())

  parent      Category?  @relation(...)
  children    Category[] @relation(...)
  products    Product[]
}

model Warehouse {
  id          String   @id @default(uuid())
  name        String
  code        String   @unique
  address     Json?
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())

  stock       Stock[]
}

model Stock {
  id          String   @id @default(uuid())
  productId   String
  warehouseId String
  quantity    Int      @default(0)

  product     Product   @relation(...)
  warehouse   Warehouse @relation(...)

  @@unique([productId, warehouseId])
}

model StockMovement {
  id            String       @id @default(uuid())
  productId     String
  warehouseId   String?
  quantity      Int          // Positivo = entrada, Negativo = salida
  type          MovementType
  reason        String?
  notes         String?
  performedBy   String       // user_id
  createdAt     DateTime     @default(now())

  product       Product     @relation(...)

  @@index([productId])
  @@index([createdAt])
}

enum MovementType {
  ENTRADA
  SALIDA
  AJUSTE
  TRANSFERENCIA
}

─────────────────────────────────────────────────────────────────────────────
ENDPOINTS API
─────────────────────────────────────────────────────────────────────────────

PRODUCTOS:
GET    /products              - Listar (paginación, filtros)
POST   /products              - Crear (auth:inventory:create)
GET    /products/:id          - Detalle
PUT    /products/:id          - Actualizar (auth:inventory:update)
DELETE /products/:id          - Eliminar (auth:inventory:delete)
POST   /products/:id/adjust   - Ajustar stock (auth:inventory:adjust)
GET    /products/:id/movements - Historial de movimientos

CATEGORÍAS:
GET    /categories            - Listar
POST   /categories           - Crear
GET    /categories/:id       - Detalle
PUT    /categories/:id       - Actualizar
DELETE /categories/:id       - Eliminar

ALMACENES:
GET    /warehouses           - Listar
POST   /warehouses           - Crear
GET    /warehouses/:id       - Detalle
PUT    /warehouses/:id       - Actualizar
DELETE /warehouses/:id       - Eliminar
GET    /warehouses/:id/stock - Stock del almacén
POST   /warehouses/:id/transfer - Transferencia entre almacenes

─────────────────────────────────────────────────────────────────────────────
TRAZABILIDAD - OBLIGATORIO
─────────────────────────────────────────────────────────────────────────────

Cada movimiento DEBE registrar:
1. user_id (performedBy) - Quién hizo el movimiento
2. timestamp (createdAt) - Cuándo
3. product_id, warehouse_id, quantity, type - Qué
4. reason, notes - Por qué

El backend DEBE incluir estos campos en cada operación.

─────────────────────────────────────────────────────────────────────────────
UI REQUERIDA
─────────────────────────────────────────────────────────────────────────────

- Lista de productos con tabla, paginación, búsqueda
- Formulario de producto con validación
-Vista de detalle con historial de movimientos
- Dashboard con alertas de stock bajo
- Transferencias entre almacenes
- Ajustes de stock con razón obligatoria

═══════════════════════════════════════════════════════════════════════════════
```

---

## Template: Prompt para Nuevo Módulo

```
═══════════════════════════════════════════════════════════════════════════════
                         PROMPT: MÓDULO [NOMBRE]
═══════════════════════════════════════════════════════════════════════════════

DESARROLLADOR: [DEV_1 o DEV_2]
MÓDULO: [NOMBRE_DEL_MÓDULO]
TIPO: Backend + Frontend
PRIORIDAD: [ALTA/MEDIA/BAJA]
FASE: [1, 2, 3]

─────────────────────────────────────────────────────────────────────────────
CONTEXTO DEL PROYECTO
─────────────────────────────────────────────────────────────────────────────

- Monorepo: Turborepo + pnpm workspaces
- Stack: Fastify (API) + Next.js (Web) + Expo (Mobile)
- DB: PostgreSQL + Prisma ORM
- Auth: JWT con refresh tokens
- Auth base ya implementado (Fase 1)

─────────────────────────────────────────────────────────────────────────────
REQUISITOS ESPECÍFICOS
─────────────────────────────────────────────────────────────────────────────

1. [Requisito 1]
2. [Requisito 2]
3. [Requisito 3]

─────────────────────────────────────────────────────────────────────────────
MODELOS PRISMA
─────────────────────────────────────────────────────────────────────────────

[Definir modelos necesarios]

─────────────────────────────────────────────────────────────────────────────
ENDPOINTS
─────────────────────────────────────────────────────────────────────────────

[Listar endpoints]

─────────────────────────────────────────────────────────────────────────────
PERMISOS RBAC
─────────────────────────────────────────────────────────────────────────────

[Listar permisos requeridos]

─────────────────────────────────────────────────────────────────────────────
TRAZABILIDAD
─────────────────────────────────────────────────────────────────────────────

¿quién?: [campo]
¿cuándo?: [timestamp]
¿qué?: [datos]
¿por qué?: [razón]

─────────────────────────────────────────────────────────────────────────────
UI REQUERIDA
─────────────────────────────────────────────────────────────────────────────

[Listar componentes necesarios]

═══════════════════════════════════════════════════════════════════════════════
```

---

*Versión: 1.0*
