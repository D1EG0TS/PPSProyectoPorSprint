# Plan de Trabajo Colaborativo - ExProof System

## Resumen del Esquema

| Aspecto | Decisión |
|---------|----------|
| **Desarrolladores** | 2 (fullstack por módulo) |
| **Repositorio** | Nuevo monorepo desde cero |
| **Estilo commits** | Por feature completa |
| **Metodología** | Scrum con sprints de 2 semanas |
| **Monorepo** | Turborepo + pnpm workspaces |

---

## 1. Estrategia de Ramas (Git Flow)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         GIT BRANCH STRATEGY                                │
├─────────────────────────────────────────────────────────────────────────────┤
│  main (PRODUCCIÓN)                                                        │
│    └── Solo recibe merges de release branches                              │
│    └── Protected: requiere PR + 1 approval                                 │
│                                      ▲                                     │
│  release/fase-1                                                           │
│    └── QA y preparación para despliegue Fase 1                            │
│    └── Merge a main cuando esté aprobado                                 │
│                                      ▲                                     │
│  develop (INTEGRACIÓN)                                                     │
│    └── Branch base para features                                          │
│    └── Todos los features se mergean aquí primero                         │
│                                      ▲                                     │
│         ┌─────────────────────┬─────────────────────┐                    │
│         │                     │                     │                     │
│  feature/auth              feature/inventory     feature/flota            │
│  (Dev 1 - Fase 1)         (Dev 2 - Fase 2)     (Dev 2 - Fase 3)       │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Convenciones de Nombres

| Tipo | Formato | Ejemplo |
|------|---------|---------|
| Feature | `feature/[modulo]-[descripcion]` | `feature/auth-jwt`, `feature/inventory-stock` |
| Bugfix | `bugfix/[modulo]-[descripcion]` | `bugfix/auth-token-expiry` |
| Hotfix | `hotfix/[descripcion]` | `hotfix/security-patch` |
| Release | `release/fase-[n]` | `release/fase-1` |

### Ramas por Desarrollador (Fase 1)

```
DESARROLLADOR 1 (Auth, RBAC, Users):
┌────────────────────────────────────────────┐
│  develop                                    │
│  └── feature/auth-jwt                      │
│      └── feature/auth-refresh-tokens       │
│      └── feature/rbac-permissions          │
│      └── feature/users-crud                │
│  └── feature/auth-ui (web)                 │
│  └── feature/auth-mobile                   │
└────────────────────────────────────────────┘

DESARROLLADOR 2 (Espera Fase 1, luego):
┌────────────────────────────────────────────┐
│  develop (espera merge de release/fase-1) │
│  └── feature/inventory-products            │
│  └── feature/inventory-stock               │
│  └── feature/inventory-movements          │
└────────────────────────────────────────────┘
```

---

## 2. Estructura del Monorepo

```
exproof-system/
├── apps/
│   ├── api/
│   │   └── src/modules/
│   │       ├── auth/       ← Dev 1: Fase 1
│   │       ├── users/      ← Dev 1: Fase 1
│   │       ├── roles/      ← Dev 1: Fase 1
│   │       ├── inventory/  ← Dev 2: Fase 2
│   │       ├── warehouse/  ← Dev 2: Fase 2
│   │       ├── requests/   ← Dev 2: Fase 2
│   │       ├── fleet/      ← Dev 2: Fase 3
│   │       ├── assets/     ← Dev 2: Fase 3
│   │       └── dashboard/
│   │
│   ├── web/
│   │   └── src/app/
│   │       ├── (auth)/    ← Dev 1: login, register
│   │       ├── (dashboard)/
│   │       │   ├── employees/
│   │       │   ├── inventory/   ← Dev 2: Fase 2
│   │       │   ├── warehouse/    ← Dev 2: Fase 2
│   │       │   ├── fleet/        ← Dev 2: Fase 3
│   │       │   └── assets/       ← Dev 2: Fase 3
│   │       └── (public)/catalog/
│   │
│   └── mobile/
│
├── packages/
│   ├── types/              # Compartido
│   ├── schemas/            # Zod (compartido)
│   ├── ui/                 # Componentes (compartido)
│   ├── auth/               ← Dev 1: lógica auth
│   └── db/                 # Prisma (compartido)
│
├── docker/
├── nginx/
├── docs/
└── scripts/
```

---

## 3. Fases de Desarrollo

### Fase 1: Base del Sistema (Dev 1 - Semanas 1-2)

```
═══════════════════════════════════════════════════════════════════════════════
                          FASE 1: AUTH + USERS
                        Desarrollador 1 - Fullstack
═══════════════════════════════════════════════════════════════════════════════

SEMANA 1: Backend Auth
├── Autenticación JWT (access + refresh tokens)
├── Registro de usuarios
├── Login / Logout
├── Refresh token con rotación
├── Middleware de autenticación
└── Rate limiting para auth

SEMANA 2: RBAC + Users CRUD
├── Sistema de roles y permisos (6 roles)
├── CRUD completo de usuarios
├── Endpoints protegidos por rol
├── Seed de roles y usuarios iniciales
└── Tests básicos de integración

ENTREGABLE FASE 1:
✅ Login/Logout funcional
✅ 6 roles configurados
✅ CRUD de usuarios
✅ API protegida con JWT

MILESTONE: release/fase-1 → merge → main
         Dev 2 puede comenzar a partir de este punto
═══════════════════════════════════════════════════════════════════════════════
```

### Fase 2: Inventario + Almacén (Dev 2 - Semanas 3-4)

```
═══════════════════════════════════════════════════════════════════════════════
                    FASE 2: INVENTORY + WAREHOUSE
                        Desarrollador 2 - Fullstack
═══════════════════════════════════════════════════════════════════════════════

SEMANA 3: Productos + Stock
├── CRUD de productos
├── CRUD de categorías
├── Control de stock por almacén
├── Alertas de stock mínimo
└── Búsqueda y filtros

SEMANA 4: Movimientos + Trazabilidad
├── Registro de movimientos (entradas/salidas)
├── Transferencias entre almacenes
├── Historial completo con audit log
│   ├── ¿Quién? (user_id)
│   ├── ¿Cuándo? (timestamp)
│   ├── ¿Qué? (product_id, quantity)
│   └── ¿Por qué? (reason/notes)
└── Dashboard básico de inventario

ENTREGABLE FASE 2:
✅ CRUD productos y categorías
✅ Stock por almacén
✅ Movimientos con trazabilidad
✅ Transferencias
═══════════════════════════════════════════════════════════════════════════════
```

### Fase 3: Activos + Flota (Dev 2 - Semanas 5-6)

```
═══════════════════════════════════════════════════════════════════════════════
                        FASE 3: ASSETS + FLEET
═══════════════════════════════════════════════════════════════════════════════

SEMANA 5: Activos Fijos
├── CRUD de activos
├── Asignación a empleados
├── Mantenimiento preventivo/correctivo
└── Estados: disponible, en_uso, mantenimiento, dado_baja

SEMANA 6: Flota Vehicular
├── Registro de vehículos
├── Asignación a personal
├── Mantenimiento vehicular
└── Kilometraje e historial

ENTREGABLE FASE 3:
✅ Activos fijos (EPP, herramientas, equipos)
✅ Mantenimiento de activos
✅ Flota vehicular completa
═══════════════════════════════════════════════════════════════════════════════
```

---

## 4. Protocolo de Integración

### 4.1 Cuando Dev 1 termina Fase 1

```bash
# 1. Dev 1: Asegurar que todo funciona
pnpm build
pnpm test
pnpm lint

# 2. Dev 1: Commit final de feature
git add .
git commit -m "feat(auth): completando fase 1 - auth, rbac, users"

# 3. Dev 1: Push y crear PR a develop
git push origin feature/users-crud
gh pr create --base develop --head feature/users-crud

# 4. Review de código (Dev 2 revisa)
gh pr review approve PR-XXX

# 5. Merge a develop
gh pr merge PR-XXX

# 6. Crear release branch
git checkout -b release/fase-1
git push origin release/fase-1

# 7. Testing en release/fase-1

# 8. Merge a main
git checkout main
git merge release/fase-1
git push origin main

# 9. Dev 2: Actualizar desde main
git checkout develop
git pull origin main
git checkout -b feature/inventory-products
```

### 4.2 Checklist de Feature Completo

Antes de crear PR, verificar:

```
□ Build exitoso (pnpm build)
□ Lint sin errores (pnpm lint)
□ Tests pasan (pnpm test)
□ No hay console.log o debugger
□ Variables de entorno en .env.example
□ Documentación actualizada
□ API endpoints documentados
□ Cambios no afectan otros módulos
□ Seed de datos actualizado si aplica
```

---

## 5. Template de Prompt Base para IA

**Cada vez que inicies sesión, copia y adapta este template:**

```
═══════════════════════════════════════════════════════════════════════════════
                              PROMPT BASE MÓDULO
═══════════════════════════════════════════════════════════════════════════════

CONTEXTO DEL PROYECTO:
- Monorepo: Turborepo + pnpm workspaces
- Stack: Fastify (API) + Next.js (Web) + Expo (Mobile)
- DB: PostgreSQL + Prisma ORM
- Auth: JWT con refresh tokens
- Metodología: Scrum con sprints de 2 semanas

MÓDULO ACTUAL: [NOMBRE_DEL_MÓDULO]
DESARROLLADOR: [DEV_1 o DEV_2]
FASE: [1, 2, 3, etc.]
FECHA: [FECHA]

REQUISITOS ESPECÍFICOS:
1. [Requisito 1 con detalle]
2. [Requisito 2 con detalle]
3. [Requisito n con detalle]

PERMISOS RBAC REQUERIDOS:
- permission:read
- permission:create
- permission:update
- permission:delete

TRAZABILIDAD REQUERIDA:
- ¿Quién?: [campo user_id en todas las operaciones]
- ¿Cuándo?: [timestamp automatico]
- ¿Qué?: [datos del registro]
- ¿Por qué?: [campo reason/notes]

MODELOS DE PRISMA EXISTENTES:
[listar modelos relevantes]

MODELOS DE PRISMA A CREAR:
[listar nuevos modelos]

ENDPOINTS A IMPLEMENTAR:
- GET /[modulo] - Listar
- POST /[modulo] - Crear
- GET /[modulo]/:id - Detalle
- PUT /[modulo]/:id - Actualizar
- DELETE /[modulo]/:id - Eliminar (soft delete)

COMPONENTES UI REQUERIDOS:
- Lista con tabla/paginación
- Formulario de creación/edición
- Modal de confirmación
- Notificaciones de éxito/error

RESTRICCIONES:
- No modificar código de otros módulos
- Usar schemas Zod compartidos
- Mantener convenciones de nombres
- Actualizar types compartidos

═══════════════════════════════════════════════════════════════════════════════
```

---

## 6. Los 6 Roles del Sistema

| Nivel | Slug | Nombre | hasAccount | Descripción |
|-------|------|--------|------------|-------------|
| 1 | super_admin | Super Administrador | true | Control total, config técnica |
| 2 | admin | Administrador (Dueños) | true | Gestión integral negocio |
| 3 | moderator | Moderador (Encargados) | true | Gestión módulos específicos |
| 4 | operative | Personal Operativo | true | Consulta, genera solicitudes |
| 5 | visitor | Visitante | false | Catálogo público (sin cuenta) |
| 6 | auditor | Auditor | true | Solo lectura para auditorías |

### Permisos por Módulo

```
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
```

---

## 7. Checklist de Calidad por Feature

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         CHECKLIST DE QUALITY GATE                           │
├─────────────────────────────────────────────────────────────────────────────┤
│ CÓDIGO                                                                     │
│ □ Nombres de variables/functions en inglés                                 │
│ □ Nombres descriptivos (no abreviaciones confusas)                        │
│ □ Comentarios solo donde sea necesario                                     │
│ □ No código duplicado                                                     │
│ □ Tipos TypeScript estrictos                                               │
│ □ Error handling en todos los async/await                                 │
├─────────────────────────────────────────────────────────────────────────────┤
│ BACKEND                                                                     │
│ □ Schema Zod para validación de entrada                                   │
│ □ Errores con códigos HTTP apropiados (400, 401, 403, 404, 500)          │
│ □ Paginación en endpoints de lista                                        │
│ □ Índices en Prisma para campos de búsqueda                               │
│ □ Soft delete donde aplique                                               │
│ □ Audit log para operaciones sensibles                                    │
│ □ Rate limiting donde aplique                                            │
├─────────────────────────────────────────────────────────────────────────────┤
│ FRONTEND                                                                    │
│ □ Loading states                                                           │
│ □ Error states con mensajes útiles                                        │
│ □ Form validation con feedback en tiempo real                             │
│ □ Confirmación antes de eliminar                                          │
│ □ Optimistic updates donde tenga sentido                                   │
│ □ Responsive design                                                       │
├─────────────────────────────────────────────────────────────────────────────┤
│ SEGURIDAD                                                                  │
│ □ No exponer información sensible en logs/respuestas                       │
│ □ Validación server-side                                                  │
│ □ Permisos verificados en backend                                         │
│ □ Contraseñas hasheadas                                                    │
│ □ Tokens con expiración                                                   │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 8. Resumen de Responsabilidades

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         RESUMEN DE RESPONSABILIDADES                        │
├─────────────────────────────────────────────────────────────────────────────┤
│ DESARROLLADOR 1:                                                           │
│ ├── Fase 1: Auth + RBAC + Users (Semanas 1-2)                            │
│ ├── Disponible para soporte en Fases 2+                                   │
│ └── Revisión de código de Dev 2                                           │
├─────────────────────────────────────────────────────────────────────────────┤
│ DESARROLLADOR 2:                                                           │
│ ├── Espera merge de release/fase-1                                        │
│ ├── Fase 2: Inventario + Almacén (Semanas 3-4)                           │
│ └── Fase 3: Activos + Flota (Semanas 5-6)                                │
├─────────────────────────────────────────────────────────────────────────────┤
│ REVISIONES CRUZADAS:                                                       │
│ ├── Dev 1 revisa PRs de Dev 2 (a partir de Fase 2)                       │
│ └── Dev 2 revisa PRs de Dev 1 (durante Fase 1)                          │
├─────────────────────────────────────────────────────────────────────────────┤
│ MERGE A MAIN:                                                              │
│ ├── Fase 1 → Semana 2                                                     │
│ ├── Fase 2 → Semana 4                                                     │
│ └── Fase 3 → Semana 6                                                     │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 9. Comandos Rápidos de Referencia

```bash
# Development
pnpm dev                          # Iniciar todo
pnpm dev --filter=api            # Solo API
pnpm dev --filter=web            # Solo Web

# Build & Test
pnpm build                       # Build todo
pnpm lint                        # Lint todo
pnpm test                        # Tests todo

# Database
pnpm --filter api prisma generate    # Generar cliente
pnpm --filter api prisma migrate dev # Migraciones
pnpm --filter api prisma db seed     # Seed data
pnpm --filter api prisma studio      # Studio

# Git
git checkout -b feature/nombre       # Nueva rama
git add . && git commit -m "feat: descripción"  # Commit
git push origin feature/nombre        # Push
```

---

*Versión: 1.0*
*Documento vivo - actualizar según necesidades del proyecto*
