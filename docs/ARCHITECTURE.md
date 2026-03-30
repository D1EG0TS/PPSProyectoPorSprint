# Arquitectura del Sistema ExProof

## 1. Visión General

ExProof es una aplicación de administración empresarial construida con una arquitectura de **microservicios ligera** dentro de un monorepo, optimizada para desplegarse en un VPS con Nginx.

### Principios de Diseño

1. **Modularidad**: Cada módulo (empleados, inventario, almacén, activos) es independiente
2. **Type-Safety**: TypeScript en toda la aplicación
3. **Código Compartido**: Paquetes npm para componentes, tipos y schemas
4. **Offline-First (Mobile)**: WatermelonDB para sincronización
5. **Seguridad**: JWT + RBAC + HTTPS en producción

---

## 2. Arquitectura de Alto Nivel

```
┌─────────────────────────────────────────────────────────────────────────┐
│                              CLIENTS                                     │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│   ┌─────────────┐     ┌─────────────┐     ┌─────────────┐              │
│   │    Web      │     │   Mobile    │     │   Other     │              │
│   │  (Next.js)  │     │   (Expo)    │     │  Clients    │              │
│   │   :3000     │     │   :3002     │     │   :3001     │              │
│   └──────┬──────┘     └──────┬──────┘     └──────┬──────┘              │
│          │                    │                    │                     │
│          └────────────────────┼────────────────────┘                     │
│                               │                                          │
│                    ┌──────────▼──────────┐                              │
│                    │       HTTPS         │                              │
│                    │   (Let's Encrypt)   │                              │
│                    └──────────┬──────────┘                              │
│                               │                                          │
└───────────────────────────────┼──────────────────────────────────────────┘
                                │
┌───────────────────────────────▼──────────────────────────────────────────┐
│                         NGINX LAYER                                      │
├──────────────────────────────────────────────────────────────────────────┤
│                                                                           │
│   ┌─────────────────────────────────────────────────────────────────┐    │
│   │                    Reverse Proxy / Load Balancer                 │    │
│   │                                                                   │    │
│   │   app.exprooftecmx.tech  ──────►  :3000 (Next.js)              │    │
│   │   api.exprooftecmx.tech  ──────►  :3001 (Fastify)             │    │
│   │   exprooftecmx.tech      ──────►  :8080 (Laravel)             │    │
│   │                                                                   │    │
│   └─────────────────────────────────────────────────────────────────┘    │
│                                                                           │
└───────────────────────────────────────────────────────────────────────────┘
                                │
            ┌───────────────────┼───────────────────┐
            │                   │                   │
            ▼                   ▼                   ▼
┌───────────────────┐ ┌───────────────────┐ ┌───────────────────┐
│       Web         │ │       API         │ │     Laravel       │
│     Container     │ │    Container      │ │     Container     │
│      :3000       │ │      :3001        │ │       :8080       │
└─────────┬─────────┘ └─────────┬─────────┘ └─────────┬─────────┘
          │                       │                       │
          │              ┌────────┴────────┐             │
          │              │                 │             │
          │              ▼                 ▼             │
          │     ┌─────────────┐   ┌─────────────┐     │
          │     │  PostgreSQL │   │    Redis    │     │
          │     │    :5432    │   │    :6379    │     │
          │     └─────────────┘   └─────────────┘     │
          │                                               │
          └───────────────────────────────────────────────┘
                                │
                     ┌──────────▼──────────┐
                     │     VPS HOSTINGER   │
                     │   (Docker Network)  │
                     └─────────────────────┘
```

---

## 3. Arquitectura del Backend (API)

### Tecnologías

- **Runtime**: Node.js 24.x
- **Framework**: Fastify 5.x
- **ORM**: Prisma 6.x
- **Validación**: Zod 3.x
- **Auth**: JWT (access + refresh tokens)

### Estructura de Capas

```
┌─────────────────────────────────────────────────────────┐
│                    PRESENTATION LAYER                   │
│  ┌─────────────────────────────────────────────────┐   │
│  │              Routes / Controllers               │   │
│  │   (auth, employees, inventory, warehouse, etc) │   │
│  └─────────────────────────────────────────────────┘   │
└────────────────────────────┬──────────────────────────┘
                             │
┌────────────────────────────▼──────────────────────────┐
│                    BUSINESS LAYER                      │
│  ┌─────────────────────────────────────────────────┐   │
│  │                   Services                      │   │
│  │  - AuthService (login, register, refresh)       │   │
│  │  - EmployeeService (CRUD, search, reports)     │   │
│  │  - InventoryService (stock, movements)         │   │
│  │  - WarehouseService (locations, transfers)     │   │
│  │  - AssetService (maintenance, history)         │   │
│  │  - DashboardService (stats, charts)           │   │
│  └─────────────────────────────────────────────────┘   │
└────────────────────────────┬──────────────────────────┘
                             │
┌────────────────────────────▼──────────────────────────┐
│                    DATA ACCESS LAYER                   │
│  ┌─────────────────────────────────────────────────┐   │
│  │                    Prisma ORM                    │   │
│  │   - Repositories (custom queries)              │   │
│  │   - Prisma Client (type-safe DB access)        │   │
│  │   - Migrations (version control for schema)    │   │
│  └─────────────────────────────────────────────────┘   │
└────────────────────────────┬──────────────────────────┘
                             │
┌────────────────────────────▼──────────────────────────┐
│                   DATABASE (PostgreSQL)                 │
│                                                          │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐     │
│  │ users   │ │employee │ │inventory│ │warehouse│     │
│  │ roles   │ │departmen │ │category │ │  stock  │     │
│  │sessions │ │position  │ │ product │ │transfer │     │
│  │  audit  │ │contract  │ │movement │ │ location│     │
│  └─────────┘ └─────────┘ └─────────┘ └─────────┘     │
│                                                          │
└──────────────────────────────────────────────────────────┘
```

### Flujo de Peticiones

```
HTTP Request
      │
      ▼
┌──────────────┐
│   Nginx      │  ─── SSL Termination
│   Proxy      │
└──────┬───────┘
       │
       ▼
┌──────────────┐
│   Fastify    │  ─── Route Matching
│   Server     │
└──────┬───────┘
       │
       ▼
┌──────────────┐
│   Plugins    │  ─── Auth, CORS, Rate Limit
│              │
└──────┬───────┘
       │
       ▼
┌──────────────┐
│   Middleware │  ─── JWT Validation, RBAC Check
│              │
└──────┬───────┘
       │
       ▼
┌──────────────┐
│   Handler    │  ─── Request/Response
│              │
└──────┬───────┘
       │
       ▼
┌──────────────┐
│   Service    │  ─── Business Logic
│              │
└──────┬───────┘
       │
       ▼
┌──────────────┐
│   Repository │  ─── DB Queries (Prisma)
│              │
└──────┬───────┘
       │
       ▼
    Response
```

---

## 4. Arquitectura del Frontend (Web)

### Tecnologías

- **Framework**: Next.js 15 (App Router)
- **UI**: Tailwind CSS + shadcn/ui
- **State**: Zustand (global) + React Query (server)
- **Forms**: React Hook Form + Zod

### Patrón de Componentes

```
┌─────────────────────────────────────────────────────────┐
│                    PAGE LAYER                           │
│  app/dashboard/page.tsx                                │
│  - Server Component (fetch data)                       │
│  - Suspense boundaries                                 │
└────────────────────────────┬──────────────────────────┘
                             │
┌────────────────────────────▼──────────────────────────┐
│                  COMPONENT LAYER                      │
│                                                         │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐   │
│  │   Layout    │  │   Card      │  │   Table     │   │
│  │   Header    │  │   Stats     │  │   Data      │   │
│  │   Sidebar   │  │   Chart     │  │   Paginator │   │
│  └─────────────┘  └─────────────┘  └─────────────┘   │
│                                                         │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐   │
│  │   Form      │  │   Modal     │  │   Button    │   │
│  │   Input     │  │   Dialog    │  │   Badge     │   │
│  │   Select    │  │   Alert     │  │   Avatar    │   │
│  └─────────────┘  └─────────────┘  └─────────────┘   │
│                                                         │
│  ┌─────────────────────────────────────────────────┐  │
│  │              shadcn/ui Components               │   │
│  │  (Button, Input, Select, Dialog, Table, etc.)    │  │
│  └─────────────────────────────────────────────────┘  │
│                                                         │
└─────────────────────────────────────────────────────────┘
                             │
┌────────────────────────────▼──────────────────────────┐
│                   STATE LAYER                          │
│                                                         │
│  ┌─────────────────────────────────────────────────┐  │
│  │              Zustand Stores                      │  │
│  │  - authStore (user, token, isAuthenticated)     │  │
│  │  - uiStore (sidebar, theme, notifications)      │  │
│  └─────────────────────────────────────────────────┘  │
│                                                         │
│  ┌─────────────────────────────────────────────────┐  │
│  │              React Query (TanStack)             │  │
│  │  - useEmployees()                                │  │
│  │  - useInventory()                               │  │
│  │  - useDashboard()                               │  │
│  └─────────────────────────────────────────────────┘  │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

## 5. Arquitectura Mobile (Expo)

### Tecnologías

- **Framework**: Expo SDK 52
- **UI**: Tamagui (componentes universales)
- **State**: Jotai (atómico)
- **Offline**: WatermelonDB
- **Navigation**: Expo Router

### Arquitectura Offline-First

```
┌─────────────────────────────────────────────────────────┐
│                    MOBILE APP                           │
│                                                          │
│  ┌─────────────────────────────────────────────────┐   │
│  │              Expo Router (File-based routing)    │   │
│  └─────────────────────────────────────────────────┘   │
│                           │                             │
│                           ▼                             │
│  ┌─────────────────────────────────────────────────┐   │
│  │              UI Components (Tamagui)             │   │
│  │  - Cross-platform (iOS, Android, Web)           │   │
│  │  - Shared with web package                      │   │
│  └─────────────────────────────────────────────────┘   │
│                           │                             │
│                           ▼                             │
│  ┌─────────────────────────────────────────────────┐   │
│  │              State Management (Jotai)            │   │
│  │  - Atomic state primitives                      │   │
│  │  - Derived atoms (computed values)             │   │
│  └─────────────────────────────────────────────────┘   │
│                           │                             │
│                           ▼                             │
│  ┌─────────────────────────────────────────────────┐   │
│  │              WatermelonDB (Local DB)             │   │
│  │  - SQLite-backed                               │   │
│  │  - Offline-first                               │   │
│  │  - Sync with server                            │   │
│  └─────────────────────────────────────────────────┘   │
│                           │                             │
│                           ▼                             │
│  ┌─────────────────────────────────────────────────┐   │
│  │              Sync Service                        │   │
│  │  - Bidirectional sync                           │   │
│  │  - Conflict resolution                         │   │
│  │  - Background sync                             │   │
│  └─────────────────────────────────────────────────┘   │
│                           │                             │
└───────────────────────────┼─────────────────────────────┘
                            │
                            ▼
                     ┌─────────────┐
                     │  REST API   │
                     │  :3001      │
                     └─────────────┘
```

### WatermelonDB Schema

```
┌─────────────────────────────────────────────────────┐
│                 LOCAL (Mobile)                      │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐            │
│  │employee │  │product  │  │ warehouse│           │
│  │  _sync  │  │  _sync  │  │  _sync  │            │
│  │  _local │  │  _local │  │  _local │            │
│  └─────────┘  └─────────┘  └─────────┘            │
└────────────────────────┬──────────────────────────┘
                         │ Sync
                         ▼
┌─────────────────────────────────────────────────────┐
│                 REMOTE (Server)                      │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐            │
│  │employee │  │product  │  │ warehouse│           │
│  │ created │  │ created │  │ created │            │
│  │ updated │  │ updated │  │ updated │            │
│  │ deleted │  │ deleted │  │ deleted │            │
│  └─────────┘  └─────────┘  └─────────┘            │
└─────────────────────────────────────────────────────┘
```

---

## 6. Arquitectura de Datos

### Flujo de Datos

```
┌─────────────────────────────────────────────────────────────────────┐
│                           DATA FLOW                                   │
│                                                                       │
│  ┌──────────┐         ┌──────────┐         ┌──────────┐            │
│  │   User   │────────▶│  Client  │────────▶│   API    │            │
│  │  Action  │         │  Request │         │  Server  │            │
│  └──────────┘         └──────────┘         └────┬─────┘            │
│                                                  │                   │
│                                                  ▼                   │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │                      Fastify Server                             │ │
│  │                                                                 │ │
│  │   ┌──────────┐    ┌──────────┐    ┌──────────┐               │ │
│  │   │  Auth    │───▶│ Service  │───▶│Prisma    │               │ │
│  │   │  Plugin  │    │  Layer   │    │ Client   │               │ │
│  │   └──────────┘    └──────────┘    └────┬─────┘               │ │
│  │                                         │                     │ │
│  └─────────────────────────────────────────┼─────────────────────┘ │
│                                             │                       │
└─────────────────────────────────────────────┼───────────────────────┘
                                              │
                                              ▼
                                    ┌──────────────────┐
                                    │   PostgreSQL     │
                                    │   Database       │
                                    └──────────────────┘
```

---

## 7. Arquitectura de Seguridad

### Capas de Seguridad

```
┌─────────────────────────────────────────────────────────────┐
│                    SECURITY LAYERS                            │
│                                                              │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  Layer 1: Network                                     │   │
│  │  - HTTPS (TLS 1.3)                                    │   │
│  │  - Nginx reverse proxy                                │   │
│  │  - Firewall rules                                     │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                              │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  Layer 2: Application                                 │   │
│  │  - JWT authentication                                 │   │
│  │  - RBAC authorization                                 │   │
│  │  - Input validation (Zod)                            │   │
│  │  - Rate limiting                                      │   │
│  │  - CORS configuration                                 │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                              │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  Layer 3: Data                                       │   │
│  │  - Password hashing (bcrypt)                         │   │
│  │  - SQL injection prevention (Prisma)                 │   │
│  │  - Audit logging                                     │   │
│  │  - Data encryption at rest (optional)                │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                              │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  Layer 4: Infrastructure                              │   │
│  │  - Docker isolation                                   │   │
│  │  - Secret management (.env)                         │   │
│  │  - Regular backups                                   │   │
│  │  - Monitoring & alerts                               │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

---

## 8. Arquitectura de Despliegue

### Entorno de Producción

```
┌─────────────────────────────────────────────────────────────────┐
│                         VPS HOSTINGER                             │
│                                                                   │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                    Docker Network                          │  │
│  │                                                            │  │
│  │   ┌─────────────┐  ┌─────────────┐  ┌─────────────┐      │  │
│  │   │   Nginx     │  │   Redis     │  │  PostgreSQL │      │  │
│  │   │   Proxy     │  │   Cache     │  │   Database  │      │  │
│  │   │   :80/443   │  │   :6379    │  │   :5432    │      │  │
│  │   └──────┬──────┘  └─────────────┘  └─────────────┘      │  │
│  │          │                                                  │  │
│  │   ┌──────┴──────────────────────────────────────┐          │  │
│  │   │                                              │          │  │
│  │   │   ┌─────────────┐  ┌─────────────┐         │          │  │
│  │   │   │    API      │  │    Web      │         │          │  │
│  │   │   │  Fastify    │  │  Next.js    │         │          │  │
│  │   │   │   :3001     │  │   :3000     │         │          │  │
│  │   │   └─────────────┘  └─────────────┘         │          │  │
│  │   │                                              │          │  │
│  │   └──────────────────────────────────────────────┘          │  │
│  │                                                            │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                   │
└───────────────────────────────────────────────────────────────────┘
```

---

## 9. Diagrama de Componentes

### Sistema de Autenticación

```
┌─────────────────────────────────────────────────────────────┐
│                    AUTHENTICATION FLOW                        │
│                                                              │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐            │
│  │   Login  │───▶│   API    │───▶│ Validate │            │
│  │   Form   │    │  /login  │    │  Credentials │        │
│  └──────────┘    └────┬─────┘    └──────────┘            │
│                        │                                    │
│                        ▼                                    │
│              ┌──────────────────┐                          │
│              │  bcrypt compare  │                          │
│              │  + RBAC check    │                          │
│              └────────┬─────────┘                          │
│                       │                                    │
│                       ▼                                    │
│              ┌──────────────────┐                          │
│              │ Generate Tokens │                          │
│              │  - Access JWT    │                          │
│              │  - Refresh Token│                          │
│              └────────┬─────────┘                          │
│                       │                                    │
│         ┌─────────────┴─────────────┐                       │
│         ▼                           ▼                      │
│  ┌─────────────┐             ┌─────────────┐             │
│  │   Store    │             │   HTTP      │             │
│  │   (Zustand)│             │   Response  │             │
│  │ - user     │             │ - accessToken             │
│  │ - token    │             │ - refreshToken             │
│  │ - role     │             │ - user data   │             │
│  └─────────────┘             └─────────────┘             │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

---

## 10. Tecnologías por Capa

| Capa | Tecnología | Rol |
|------|------------|-----|
| **Presentation** | Next.js, Expo, Tamagui | Renderizado UI |
| **State** | Zustand, Jotai, React Query | Estado global y de servidor |
| **API** | Fastify | Endpoints REST |
| **Business** | Services (TypeScript) | Lógica de negocio |
| **Data** | Prisma | Acceso a datos type-safe |
| **Database** | PostgreSQL | Almacenamiento |
| **Cache** | Redis | Sesiones, cache |
| **Proxy** | Nginx | SSL, routing |
| **Container** | Docker | Aislamiento |

---

## 11. Consideraciones de Rendimiento

### Optimizaciones Implementadas

1. **API**: Fastify (2x más rápido que Express)
2. **DB**: Índices en campos de búsqueda frecuente
3. **Caching**: Redis para sesiones y queries frecuentes
4. **Code Splitting**: Lazy loading de rutas
5. **Image Optimization**: Next.js Image component
6. **Bundle Size**: Turborepo para mejor tree-shaking

### Límites de Recursos (VPS 8GB RAM)

| Service | RAM Asignado | vCPU |
|---------|--------------|------|
| PostgreSQL | 1GB | 1 |
| Redis | 256MB | 0.5 |
| API (Fastify) | 1GB | 1 |
| Web (Next.js) | 2GB | 1 |
| Nginx | 128MB | 0.5 |
| **Total** | ~4.4GB | 4 |

---

## 12. Monitoreo y Logging

### Logging Strategy

```
┌─────────────────────────────────────────────────────┐
│                    LOGGING FLOW                      │
│                                                      │
│   ┌─────────┐   ┌─────────┐   ┌─────────┐           │
│   │ Console│   │  File   │   │  Cloud  │           │
│   │ stdout │   │  .log   │   │  (opt)  │           │
│   └────┬────┘   └────┬────┘   └────┬────┘           │
│        │             │             │                  │
│        └─────────────┴─────────────┘                  │
│                      │                               │
│                      ▼                               │
│              ┌───────────────┐                      │
│              │  Pino Logger  │                      │
│              │  (Fastify)    │                      │
│              └───────────────┘                      │
│                                                      │
└──────────────────────────────────────────────────────┘
```

### Health Checks

- `/health` - API status
- `/health/ready` - Readiness probe
- `/health/live` - Liveness probe

---

## 13. Backups y Recuperación

### Estrategia de Backups

| Tipo | Frecuencia | Retención |
|------|------------|-----------|
| PostgreSQL | Diario (2:00 AM) | 7 días |
| PostgreSQL | Semanal | 4 semanas |
| PostgreSQL | Mensual | 12 meses |
| Archivos | Semanal | 4 semanas |

### Punto de Recuperación (RPO)

- **RPO**: 24 horas (máximo tolerable de pérdida de datos)
- **RTO**: 2 horas (tiempo máximo de inactividad)
