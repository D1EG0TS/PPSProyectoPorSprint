# Estructura del Proyecto (Monorepo)

## 1. Visión General

El proyecto utiliza un monorepo con **pnpm workspaces** y **Turborepo** para gestionar múltiples aplicaciones y paquetes compartidos.

---

## 2. Estructura de Carpetas

```
exproof-system/
│
├── apps/                           # Aplicaciones
│   ├── api/                        # Backend Fastify
│   ├── web/                        # Frontend Next.js
│   └── mobile/                     # Mobile Expo
│
├── packages/                       # Paquetes compartidos
│   ├── types/                      # Tipos TypeScript
│   ├── schemas/                    # Esquemas Zod
│   ├── ui/                         # Componentes UI
│   ├── auth/                       # Lógica de autenticación
│   ├── db/                         # Cliente Prisma
│   └── config/                     # Configuraciones compartidas
│
├── docker/                         # Dockerfiles
│   ├── Dockerfile.api
│   ├── Dockerfile.web
│   └── Dockerfile.mobile
│
├── nginx/                          # Configuraciones Nginx
│   ├── nginx.conf
│   └── conf.d/
│       ├── api.exprooftecmx.tech.conf
│       ├── app.exprooftecmx.tech.conf
│       └── laravel.exprooftecmx.tech.conf
│
├── scripts/                        # Scripts de automatización
│   ├── deploy.sh
│   ├── backup-db.sh
│   └── setup-ssl.sh
│
├── docs/                           # Documentación
│
├── turbo.json                      # Config Turborepo
├── pnpm-workspace.yaml             # Config pnpm workspaces
├── package.json                    # Root package.json
├── .env.example                    # Variables de entorno ejemplo
├── docker-compose.yml              # Orquestación Docker
├── .gitignore
├── README.md
└── LICENSE
```

---

## 3. Aplicaciones

### 3.1 API (Backend)

```
apps/api/
├── prisma/
│   ├── schema.prisma              # Schema de base de datos
│   ├── migrations/                # Migraciones Prisma
│   └── seed.ts                    # Datos iniciales
│
├── src/
│   ├── index.ts                   # Entry point
│   ├── app.ts                     # Configuración Fastify
│   │
│   ├── plugins/                   # Plugins Fastify
│   │   ├── auth.ts                # JWT Authentication
│   │   ├── cors.ts                # CORS configuration
│   │   ├── redis.ts               # Redis client
│   │   ├── rate-limit.ts          # Rate limiting
│   │   └── swagger.ts             # API documentation
│   │
│   ├── modules/                   # Módulos de la API
│   │   ├── auth/
│   │   │   ├── routes.ts          # Rutas
│   │   │   ├── service.ts         # Lógica de negocio
│   │   │   ├── schemas.ts         # Validación Zod
│   │   │   └── controller.ts      # Controlador
│   │   │
│   │   ├── users/
│   │   │   ├── routes.ts
│   │   │   ├── service.ts
│   │   │   ├── schemas.ts
│   │   │   └── controller.ts
│   │   │
│   │   ├── employees/
│   │   │   ├── routes.ts
│   │   │   ├── service.ts
│   │   │   ├── schemas.ts
│   │   │   └── controller.ts
│   │   │
│   │   ├── inventory/
│   │   │   ├── routes.ts
│   │   │   ├── service.ts
│   │   │   ├── schemas.ts
│   │   │   └── controller.ts
│   │   │
│   │   ├── warehouse/
│   │   │   ├── routes.ts
│   │   │   ├── service.ts
│   │   │   ├── schemas.ts
│   │   │   └── controller.ts
│   │   │
│   │   ├── assets/
│   │   │   ├── routes.ts
│   │   │   ├── service.ts
│   │   │   ├── schemas.ts
│   │   │   └── controller.ts
│   │   │
│   │   └── dashboard/
│   │       ├── routes.ts
│   │       ├── service.ts
│   │       └── controller.ts
│   │
│   ├── utils/                      # Utilidades
│   │   ├── response.ts            # Respuestas estandarizadas
│   │   ├── errors.ts              # Manejo de errores
│   │   ├── pagination.ts          # Paginación
│   │   └── audit.ts               # Logging de auditoría
│   │
│   └── types/                      # Tipos específicos de la API
│       └── index.ts
│
├── tests/                          # Tests
│   ├── unit/
│   └── integration/
│
├── Dockerfile
├── package.json
├── tsconfig.json
└── vitest.config.ts
```

### 3.2 Web (Frontend)

```
apps/web/
├── public/                        # Archivos estáticos
│   ├── favicon.ico
│   └── images/
│
├── src/
│   ├── app/                       # Next.js App Router
│   │   ├── layout.tsx             # Root layout
│   │   ├── page.tsx               # Landing/redirect
│   │   │
│   │   ├── (auth)/                # Grupo de rutas auth
│   │   │   ├── layout.tsx         # Layout sin sidebar
│   │   │   ├── login/
│   │   │   │   └── page.tsx
│   │   │   └── register/
│   │   │       └── page.tsx
│   │   │
│   │   ├── (dashboard)/           # Grupo de rutas protegidas
│   │   │   ├── layout.tsx         # Layout con sidebar
│   │   │   ├── page.tsx           # Dashboard principal
│   │   │   │
│   │   │   ├── employees/
│   │   │   │   ├── page.tsx       # Lista de empleados
│   │   │   │   ├── new/
│   │   │   │   │   └── page.tsx   # Crear empleado
│   │   │   │   └── [id]/
│   │   │   │       ├── page.tsx   # Detalle empleado
│   │   │   │       └── edit/
│   │   │   │           └── page.tsx
│   │   │   │
│   │   │   ├── inventory/
│   │   │   │   ├── page.tsx
│   │   │   │   ├── new/
│   │   │   │   │   └── page.tsx
│   │   │   │   └── [id]/
│   │   │   │       ├── page.tsx
│   │   │   │       └── edit/
│   │   │   │           └── page.tsx
│   │   │   │
│   │   │   ├── warehouse/
│   │   │   │   ├── page.tsx
│   │   │   │   ├── new/
│   │   │   │   │   └── page.tsx
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx
│   │   │   │
│   │   │   ├── assets/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx
│   │   │   │
│   │   │   ├── reports/
│   │   │   │   └── page.tsx
│   │   │   │
│   │   │   └── settings/
│   │   │       └── page.tsx
│   │   │
│   │   └── api/                   # API routes (opcional)
│   │       └── [...slug]/
│   │           └── route.ts
│   │
│   ├── components/                 # Componentes
│   │   ├── ui/                    # shadcn/ui
│   │   │   ├── button.tsx
│   │   │   ├── input.tsx
│   │   │   └── ...
│   │   │
│   │   ├── layout/                # Layout components
│   │   │   ├── sidebar.tsx
│   │   │   ├── header.tsx
│   │   │   └── footer.tsx
│   │   │
│   │   ├── shared/               # Componentes compartidos
│   │   │   ├── data-table.tsx
│   │   │   ├── stats-card.tsx
│   │   │   └── ...
│   │   │
│   │   └── forms/                # Formularios
│   │       ├── employee-form.tsx
│   │       ├── product-form.tsx
│   │       └── ...
│   │
│   ├── hooks/                     # Custom hooks
│   │   ├── useAuth.ts
│   │   ├── useEmployees.ts
│   │   ├── useDebounce.ts
│   │   └── ...
│   │
│   ├── stores/                    # Zustand stores
│   │   ├── auth.store.ts
│   │   ├── ui.store.ts
│   │   └── ...
│   │
│   ├── lib/                       # Utilidades
│   │   ├── api.ts                 # Cliente API
│   │   ├── utils.ts               # Helpers
│   │   └── constants.ts           # Constantes
│   │
│   └── styles/                    # Estilos
│       └── globals.css
│
├── tests/                         # Tests
│   ├── unit/
│   └── e2e/
│
├── Dockerfile
├── next.config.js
├── tailwind.config.ts
├── package.json
└── tsconfig.json
```

### 3.3 Mobile (Expo)

```
apps/mobile/
├── app/                          # Expo Router (file-based routing)
│   ├── _layout.tsx               # Root layout
│   ├── index.tsx                 # Redirect a login/home
│   │
│   ├── (auth)/
│   │   ├── _layout.tsx
│   │   ├── login.tsx
│   │   └── register.tsx
│   │
│   ├── (tabs)/                   # Tab navigation
│   │   ├── _layout.tsx
│   │   ├── index.tsx             # Dashboard
│   │   ├── employees.tsx
│   │   ├── inventory.tsx
│   │   ├── warehouse.tsx
│   │   └── assets.tsx
│   │
│   └── (stack)/
│       ├── _layout.tsx
│       ├── employee/
│       │   ├── [id].tsx
│       │   └── new.tsx
│       ├── inventory/
│       │   ├── [id].tsx
│       │   └── new.tsx
│       └── settings.tsx
│
├── src/
│   ├── components/               # Componentes Tamagui
│   │   ├── ui/                   # Componentes base
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   └── ...
│   │   │
│   │   └── features/             # Componentes de características
│   │       ├── employee-card.tsx
│   │       └── ...
│   │
│   ├── db/                       # WatermelonDB
│   │   ├── schema.ts
│   │   ├── models/
│   │   │   ├── Employee.ts
│   │   │   ├── Product.ts
│   │   │   └── ...
│   │   ├── sync.ts
│   │   └── index.ts
│   │
│   ├── atoms/                    # Jotai atoms
│   │   ├── auth.atom.ts
│   │   ├── theme.atom.ts
│   │   └── ...
│   │
│   ├── services/                 # Servicios API
│   │   ├── api.ts
│   │   ├── auth.service.ts
│   │   └── ...
│   │
│   ├── utils/                    # Utilidades
│   │   ├── storage.ts
│   │   └── helpers.ts
│   │
│   └── tamagui.config.ts          # Config Tamagui
│
├── android/                      # Android native
├── ios/                          # iOS native
├── assets/                       # Recursos
│   ├── images/
│   └── fonts/
│
├── app.json
├── package.json
└── tsconfig.json
```

---

## 4. Paquetes Compartidos

### 4.1 Packages/Types

```
packages/types/
├── src/
│   ├── index.ts                  # Exportaciones
│   │
│   ├── api/                      # Tipos de API
│   │   ├── response.ts
│   │   ├── pagination.ts
│   │   └── errors.ts
│   │
│   ├── auth/                     # Tipos de autenticación
│   │   ├── user.ts
│   │   ├── token.ts
│   │   └── session.ts
│   │
│   ├── employees/                # Tipos de empleados
│   │   ├── employee.ts
│   │   ├── department.ts
│   │   └── position.ts
│   │
│   ├── inventory/               # Tipos de inventario
│   │   ├── product.ts
│   │   ├── category.ts
│   │   ├── warehouse.ts
│   │   └── stock.ts
│   │
│   ├── assets/                   # Tipos de activos
│   │   ├── asset.ts
│   │   ├── maintenance.ts
│   │   └── assignment.ts
│   │
│   └── dashboard/                # Tipos de dashboard
│       ├── stats.ts
│       └── charts.ts
│
├── package.json
└── tsconfig.json
```

### 4.2 Packages/Schemas

```
packages/schemas/
├── src/
│   ├── index.ts
│   │
│   ├── auth/                     # Esquemas de auth
│   │   ├── login.schema.ts
│   │   ├── register.schema.ts
│   │   └── refresh.schema.ts
│   │
│   ├── employees/                # Esquemas de empleados
│   │   ├── create.schema.ts
│   │   ├── update.schema.ts
│   │   └── query.schema.ts
│   │
│   ├── inventory/
│   │   ├── product.schema.ts
│   │   ├── category.schema.ts
│   │   └── stock.schema.ts
│   │
│   ├── warehouse/
│   │   ├── warehouse.schema.ts
│   │   └── transfer.schema.ts
│   │
│   ├── assets/
│   │   ├── asset.schema.ts
│   │   └── maintenance.schema.ts
│   │
│   └── common/                   # Esquemas comunes
│       ├── pagination.schema.ts
│       ├── id.schema.ts
│       └── date.schema.ts
│
├── package.json
└── tsconfig.json
```

### 4.3 Packages/UI

```
packages/ui/
├── src/
│   ├── components/               # Componentes compartidos
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   ├── Card.tsx
│   │   ├── Badge.tsx
│   │   ├── Avatar.tsx
│   │   ├── Select.tsx
│   │   ├── Dialog.tsx
│   │   ├── Table.tsx
│   │   ├── DropdownMenu.tsx
│   │   ├── Toast.tsx
│   │   └── ...
│   │
│   ├── index.ts                  # Exportaciones
│   │
│   └── styles/                   # Estilos compartidos
│       ├── theme.ts
│       └── animations.ts
│
├── package.json
├── tsconfig.json
└── tamagui.config.ts
```

### 4.4 Packages/Auth

```
packages/auth/
├── src/
│   ├── index.ts
│   │
│   ├── hooks/                    # Hooks de autenticación
│   │   ├── useAuth.ts
│   │   ├── useLogin.ts
│   │   ├── useLogout.ts
│   │   └── usePermission.ts
│   │
│   ├── utils/                    # Utilidades
│   │   ├── token.ts
│   │   ├── permissions.ts
│   │   └── rbac.ts
│   │
│   ├── stores/                   # Stores de auth
│   │   └── auth.store.ts
│   │
│   └── types/                    # Tipos
│       └── index.ts
│
├── package.json
└── tsconfig.json
```

### 4.5 Packages/DB

```
packages/db/
├── src/
│   ├── index.ts                  # Prisma client export
│   ├── client.ts                 # Cliente Prisma
│   │
│   ├── utils/                    # Utilidades de DB
│   │   ├── pagination.ts
│   │   ├── filters.ts
│   │   └── transactions.ts
│   │
│   └── types/                    # Tipos generados
│       └── index.ts
│
├── package.json
└── tsconfig.json
```

---

## 5. Archivos de Configuración

### 5.1 Root package.json

```json
{
  "name": "exproof-system",
  "version": "1.0.0",
  "private": true,
  "workspaces": ["apps/*", "packages/*"],
  "scripts": {
    "dev": "turbo dev",
    "build": "turbo build",
    "lint": "turbo lint",
    "test": "turbo test",
    "db:migrate": "pnpm --filter api prisma migrate dev",
    "db:generate": "pnpm --filter api prisma generate",
    "db:seed": "pnpm --filter api prisma db seed",
    "db:studio": "pnpm --filter api prisma studio",
    "docker:up": "docker compose up -d",
    "docker:down": "docker compose down",
    "docker:logs": "docker compose logs -f"
  },
  "devDependencies": {
    "turbo": "^2.0.0",
    "typescript": "^5.6.0",
    "vitest": "^2.0.0"
  }
}
```

### 5.2 pnpm-workspace.yaml

```yaml
packages:
  - 'apps/*'
  - 'packages/*'
```

### 5.3 turbo.json

```json
{
  "$schema": "https://turbo.build/schema.json",
  "globalDependencies": [".env"],
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": [".next/**", "dist/**", ".expo/**"],
      "env": ["NODE_ENV"]
    },
    "dev": {
      "cache": false,
      "persistent": true,
      "env": ["NODE_ENV"]
    },
    "lint": {
      "dependsOn": ["^build"]
    },
    "test": {
      "dependsOn": ["build"],
      "outputs": ["coverage/**"]
    },
    "db:generate": {
      "cache": false
    },
    "db:migrate": {
      "cache": false
    }
  }
}
```

---

## 6. Flujo de Importación

```
┌─────────────────────────────────────────────────────────────────────┐
│                         IMPORT FLOW                                  │
│                                                                      │
│  ┌─────────────┐                                                    │
│  │  packages/  │                                                    │
│  │   types     │ ◀────── Exporta tipos compartidos                  │
│  └──────┬──────┘                                                    │
│         │                                                           │
│  ┌──────▼──────┐     ┌─────────────┐                               │
│  │  packages/  │ ◀───│  packages/ │                               │
│  │  schemas    │     │   auth      │                               │
│  └──────┬──────┘     └─────────────┘                               │
│         │                                                           │
│  ┌──────▼──────┐     ┌─────────────┐     ┌─────────────┐           │
│  │  packages/  │ ◀───│  packages/ │     │  packages/  │           │
│  │    ui       │     │    db      │     │   types     │           │
│  └──────┬──────┘     └─────────────┘     └─────────────┘           │
│         │                                                           │
│  ┌──────▼──────┐                      ┌─────────────┐              │
│  │  apps/web   │ ◀───────────────────│  packages/  │              │
│  │  (Next.js)  │                      │   ui        │              │
│  └──────┬──────┘                      └─────────────┘              │
│         │                                                           │
│  ┌──────▼──────┐                      ┌─────────────┐              │
│  │ apps/mobile │ ◀───────────────────│  packages/  │              │
│  │   (Expo)    │                      │   ui        │              │
│  └──────┬──────┘                      └─────────────┘              │
│         │                                                           │
│  ┌──────▼──────┐     ┌─────────────┐                               │
│  │   apps/api  │ ───▶│  packages/  │                               │
│  │  (Fastify)  │     │   types     │                               │
│  └─────────────┘     └─────────────┘                               │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 7. Convenciones de Nombres

### 7.1 Archivos

| Tipo | Convención | Ejemplo |
|------|------------|---------|
| Componentes | PascalCase | `EmployeeCard.tsx` |
| Hooks | camelCase con `use` | `useEmployees.ts` |
| Stores | camelCase con `store` | `auth.store.ts` |
| Services | camelCase | `apiClient.ts` |
| Schemas | camelCase con `.schema` | `employee.schema.ts` |
| Utils | camelCase | `formatDate.ts` |
| Constants | UPPER_SNAKE_CASE | `ROLES.ts` |

### 7.2 Rutas

| Tipo | Convención | Ejemplo |
|------|------------|---------|
| Módulos | plural | `/employees`, `/inventory` |
| Archivos | plural | `employees/`, `inventory/` |
| Parámetros | singular | `/employees/:id` |

### 7.3 Variables y Funciones

```typescript
// Variables
const userName = 'Juan';
const isActive = true;
const MAX_RETRIES = 3;

// Funciones
function getUserById() {}
function createEmployee() {}
function updateInventoryStock() {}

// Tipos/Interfaces
interface UserProfile {}
type EmployeeStatus = 'ACTIVO' | 'INACTIVO';

// Constantes
const API_BASE_URL = 'https://api.exprooftecmx.tech';
const ROLES = { ADMIN: 'admin', USER: 'user' } as const;
```

---

## 8. Comandos Rápidos

```bash
# Desarrollo
pnpm dev                 # Iniciar todos los servicios
pnpm dev --filter=api    # Solo API
pnpm dev --filter=web    # Solo Web
pnpm dev --filter=mobile # Solo Mobile

# Build
pnpm build              # Build todo
pnpm build --filter=api # Solo API

# Base de datos
pnpm db:generate        # Generar cliente Prisma
pnpm db:migrate         # Ejecutar migraciones
pnpm db:seed            # Poblar datos iniciales
pnpm db:studio          # Abrir Prisma Studio

# Docker
pnpm docker:up          # Iniciar contenedores
pnpm docker:down        # Detener contenedores
pnpm docker:logs        # Ver logs
```
