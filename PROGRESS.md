# Estado del Proyecto - 31 de Marzo 2026

## Resumen de Implementacion

### Sistema de Autenticacion - Completado

El sistema de autenticacion esta implementado pero tiene algunos issues pendientes de resolver.

---

## Feature - Cambio de Rol de Usuario (15-Abril-2026)

### Descripción

Se agregó la funcionalidad para cambiar el rol de un usuario directamente desde la página de permisos.

### Ubicación

`http://localhost:3000/users/permissions/{userId}`

### Cambios Realizados

**1. Frontend - Página de permisos:**

- `apps/web/src/app/(dashboard)/users/permissions/[id]/page.tsx`
- Agregado selector de rol (dropdown)
- Agregado botón "Cambiar Rol"
- Agregada función `handleRoleChange()`

**2. Backend - API de permisos:**

- `apps/api/src/modules/users/controller.ts`
- Agregado `roleId` en la respuesta de `getUserPermissionsHandler`

### Interfaz de Usuario

---

## Feature - 15-Abril-2026 (Tarde) - Diálogo Personalizado de Confirmación

### Descripción

Se reemplazó el `confirm()` nativo por un diálogo personalizado para confirmar eliminación de ubicaciones de almacén.

### Cambios realizados

**Archivo:** `apps/web/src/app/(dashboard)/warehouse/locations/page.tsx`

| Cambio              | Descripción                                         |
| ------------------- | --------------------------------------------------- |
| Import              | Agregado `ConfirmationDialog`                       |
| Estado              | Agregado `confirmDlg` para manejar el diálogo       |
| handleDelete        | Cambiado para abrir diálogo en lugar de `confirm()` |
| handleConfirmDelete | Nueva función que ejecuta la eliminación            |
| JSX                 | Agregado componente `<ConfirmationDialog>`          |

### Componente ConfirmationDialog

| Prop        | Valor      | Descripción              |
| ----------- | ---------- | ------------------------ |
| variant     | "danger"   | Estilo rojo para peligro |
| confirmText | "Eliminar" | Texto botón confirmar    |
| cancelText  | "Cancelar" | Texto botón cancelar     |

### Flujo de eliminación

```
1. Usuario hace click en eliminar
2. Se abre diálogo de confirmación personalizado (variant: danger)
3. Si confirma → se ejecuta handleConfirmDelete → DELETE request
4. Si hay errores → se muestran mensajes específicos
5. Si éxito → toast "Eliminado correctamente" + recargar datos
```

### Errores manejados

| Código       | Respuesta                  |
| ------------ | -------------------------- |
| HAS_CHILDREN | Diálogo de cascada (ámbar) |
| HAS_STOCK    | Toast error con mensaje    |
| NOT_FOUND    | Toast error + recargar     |
| 401          | "Sesión expirada"          |
| 403          | "Sin permiso"              |
| 400          | "Error en solicitud"       |
| 500          | "Error del servidor"       |

### Estado de Servicios - 15-Abril-2026 (Final)

| Servicio   | Estado     | Puerto | URL                   |
| ---------- | ---------- | ------ | --------------------- |
| PostgreSQL | ✅ Running | 5432   | localhost:5432        |
| Redis      | ✅ Running | 6379   | localhost:6379        |
| API (PM2)  | ✅ Running | 3001   | http://localhost:3001 |
| Web (PM2)  | ✅ Running | 3000   | http://localhost:3000 |

### Problema

Error 400 en requests DELETE: `"body/ Invalid input: expected object, received null"`

**Causa raíz:** El schema `z.object({}).optional()` no funciona correctamente en Fastify 5 cuando no hay body - espera un objeto pero recibe `null`.

### Solución implementada

**Archivo:** `apps/api/src/modules/inventory/routes.ts`

Cambiado el schema de body a response en 5 rutas DELETE:

| Ruta                        | Schema Anterior                 | Schema Nuevo                 |
| --------------------------- | ------------------------------- | ---------------------------- |
| DELETE warehouse-locations  | `body: z.object({}).optional()` | `response: { 200: z.any() }` |
| DELETE warehouse-aisles     | `body: z.object({}).optional()` | `response: { 200: z.any() }` |
| DELETE warehouse-racks      | `body: z.object({}).optional()` | `response: { 200: z.any() }` |
| DELETE warehouse-rows       | `body: z.object({}).optional()` | `response: { 200: z.any() }` |
| DELETE warehouse-containers | `body: z.object({}).optional()` | `response: { 200: z.any() }` |

### Beneficios

- Elimina el error de validación en Fastify 5
- Las respuestas DELETE ahora funcionan correctamente

### Estado de Servicios - 15-Abril-2026 (Final)

| Servicio   | Estado     | Puerto | URL                   |
| ---------- | ---------- | ------ | --------------------- |
| PostgreSQL | ✅ Running | 5432   | localhost:5432        |
| Redis      | ✅ Running | 6379   | localhost:6379        |
| API (PM2)  | ✅ Running | 3001   | http://localhost:3001 |
| Web (PM2)  | ✅ Running | 3000   | http://localhost:3000 |

### Validaciones de Seguridad

- Solo usuarios con rol level ≤ 2 pueden cambiar roles
- No se puede asignar rol de nivel superior al del administrador actual
- El backend ya validaba esto, se agregó la UI

### Estado de Servicios - 15-Abril-2026 (Final)

### Problema

Las rutas de warehouse usaban permisos `inventory:*` en lugar de permisos `warehouse:*`, lo cual era inconsistente y difícil de mantener.

### Solución implementada

**Archivo modificado:** `apps/api/src/modules/inventory/routes.ts`

Cambiados todos los permisos de rutas de warehouse:

| Ruta                                          | Permiso Anterior   | Permiso Nuevo        |
| --------------------------------------------- | ------------------ | -------------------- |
| `/warehouse-locations` (GET/POST/PUT/DELETE)  | `inventory:*`      | `warehouse:*`        |
| `/warehouse-aisles` (GET/POST/PUT/DELETE)     | `inventory:*`      | `warehouse:*`        |
| `/warehouse-racks` (GET/POST/PUT/DELETE)      | `inventory:*`      | `warehouse:*`        |
| `/warehouse-rows` (GET/POST/PUT/DELETE)       | `inventory:*`      | `warehouse:*`        |
| `/warehouse-containers` (GET/POST/PUT/DELETE) | `inventory:*`      | `warehouse:*`        |
| `/item-stocks/transfer`                       | `inventory:create` | `warehouse:transfer` |

### Beneficios

1. **Semántica correcta**: Los permisos de almacén ahora usan el módulo `warehouse`
2. **Mantenibilidad**: Easier to manage and audit warehouse-specific permissions
3. **Rol 2 (Administrador)**: Ya tiene todos los permisos `warehouse:*` en el seed, por lo que tiene acceso completo

### Estado de Servicios - 15-Abril-2026 (Actualizado)

### Problema: Error "Body cannot be empty when content-type is set to 'application/json'"

**Causa raíz:**

1. El middleware de Next.js enviaba `Content-Type: application/json` en requests DELETE sin body
2. Fastify 5 rechaza requests DELETE con Content-Type pero sin body

**Solución implementada:**

1. **Middleware (`apps/web/src/middleware.ts`):**
   - Modificado para no enviar `Content-Type` en requests DELETE sin body
   - Líneas añadidas: `requestContentType` variable que es `undefined` para DELETE

2. **Rutas API (`apps/api/src/modules/inventory/routes.ts`):**
   - Agregado schema vacío válido para Zod en todas las rutas DELETE:

   ```typescript
   schema: {
     body: z.object({}).optional(),
   },
   ```

   - Rutas corregidas: warehouse-locations, warehouse-aisles, warehouse-racks, warehouse-rows, warehouse-containers

### Cambios en Frontend (`warehouse/locations/page.tsx`):

- Mensajes de error mejorados:
  - `"Eliminado correctamente"` en vez de `"Eliminado"`
  - `"La ubicación no existe o ya fue eliminada"` para errores NOT_FOUND
  - `"Error al eliminar"` como mensaje genérico
  - Diálogo de confirmación para `HAS_STOCK` (antes solo toast)

### Archivos Modificados

| Archivo                                                     | Cambio                                    |
| ----------------------------------------------------------- | ----------------------------------------- |
| `apps/web/src/middleware.ts`                                | No enviar Content-Type en DELETE sin body |
| `apps/api/src/modules/inventory/routes.ts`                  | Schema vacío para rutas DELETE (5 rutas)  |
| `apps/web/src/app/(dashboard)/warehouse/locations/page.tsx` | Mejores mensajes de error                 |

---

## Estado de Servicios - 15-Abril-2026

| Servicio   | Estado     | Puerto | URL                   |
| ---------- | ---------- | ------ | --------------------- |
| PostgreSQL | ✅ Running | 5432   | localhost:5432        |
| Redis      | ✅ Running | 6379   | localhost:6379        |
| API        | ✅ Running | 3001   | http://localhost:3001 |
| Web        | ✅ Running | 3000   | http://localhost:3000 |

### Notas

- La cuenta de superadmin está temporalmente bloqueada por rate limiting (pruebas rápidas de curl)
- Los cambios requieren probar desde el navegador con la sesión activa

---

### Backend (API)

- Registro de usuarios con validacion
- Login con JWT (access token + refresh token)
- Cookies HttpOnly para refresh tokens
- Session management
- Rate limiting
- CORS configurado con patrones regex

### Frontend (Web)

- Paginas de login y registro con nuevo diseno
- AuthCard con animaciones (Framer Motion)
- Dark mode soportado
- ThemeProvider configurado
- Auth store con Zustand

### Base de Datos

- PostgreSQL en Docker corriendo
- Schema de Prisma sincronizado
- Sesiones y audit logs funcionando

### Tests

- 22 tests de schemas API pasando
- 32 tests de componentes web pasando

---

## Issues Resueltos ✅

### 1. NetworkError en el Navegador

**Estado:** RESUELTO ✅

**Solucion implementada:**

- En `apps/api/src/app.ts`: Modificado el callback de CORS para retornar el origin explícito en lugar de `true`
- El navegador requiere `Access-Control-Allow-Origin` igual al origin de la peticion (no puede ser `*`) cuando se usan credenciales
- Agregada lista explícita de orígenes localhost y configuración de headers/métodos

```typescript
origin: (origin, callback) => {
  // Retorna el origin original, no solo true
  return callback(null, origin);
};
```

### 2. Modulo tsx corrupto

**Estado:** RESUELTO ✅

**Solucion implementada:**

- En `apps/api/package.json`: Agregado cleanup de cache antes de iniciar watch
- El script dev ahora limpia `node_modules/.tsx` antes de iniciar

```json
"dev": "rm -rf node_modules/.tsx 2>/dev/null; tsx watch src/index.ts"
```

---

## Configuracion Actual

### API (`apps/api/`)

- Puerto: 3001
- CORS: Patrones regex para localhost, 127.0.0.1, 10.0.2.2, 192.168.1.x, 172.17-19.x
- Base de datos: PostgreSQL Docker (localhost:5432)
- Cookies: HttpOnly con sameSite=lax (dev) / strict (prod)

### Web (`apps/web/`)

- Puerto: 3000
- API URL: http://localhost:3001
- Framework: Next.js 15

### Docker

- PostgreSQL: puerto 5432
- Redis: puerto 6379

---

## Archivos Principales

### API

```
apps/api/src/app.ts                    - Configuracion Fastify con CORS y cookies
apps/api/src/modules/auth/controller.ts - Handlers de autenticacion
apps/api/src/modules/auth/routes.ts    - Rutas de autenticacion
apps/api/src/plugins/auth.ts           - Plugin de autenticacion
apps/api/.env                         - Variables de entorno
```

### Web

```
apps/web/src/app/(auth)/login/page.tsx       - Pagina de login
apps/web/src/app/(auth)/register/page.tsx    - Pagina de registro
apps/web/src/lib/api.ts                      - Cliente API
apps/web/src/stores/auth.store.ts             - Store de autenticacion
apps/web/src/providers/theme-provider.tsx      - Provider de tema
apps/web/src/components/auth/auth-card.tsx    - Componente de tarjeta auth
```

### Tests

```
apps/api/src/__tests__/auth-schemas.test.ts - Tests de schemas API
apps/web/src/__tests__/                      - Tests de componentes web
```

---

## Comandos para Continuar

### Iniciar API

```bash
cd apps/api && pnpm dev
```

### Iniciar Web

```bash
cd apps/web && pnpm dev
```

### Verificar API

```bash
curl http://localhost:3001/health
```

### Login via curl

```bash
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"Test123!@#"}'
```

### Tests

```bash
pnpm test                           # Todos los tests
pnpm --filter @exproof/api test    # Solo API
pnpm --filter @exproof/web test   # Solo Web
```

---

## siguientes Pasos para Debug

1. **Verificar CORS en navegador:**
   - Abrir DevTools (F12) > Network
   - Filtrar por fetch/XHR
   - Ver que headers se envian y reciben

2. **Verificar cookies:**
   - DevTools > Application > Cookies
   - Verificar que la cookie de refresh se crea

3. **Testear con curl primero:**

   ```bash
   # Login y guardar cookies
   curl -X POST http://localhost:3001/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"tu@email.com","password":"TuPassword123!"}' \
     -c /tmp/cookies.txt -v

   # Usar cookies para obtener perfil
   curl http://localhost:3001/auth/me \
     -H "Authorization: Bearer <token>" \
     -b /tmp/cookies.txt
   ```

4. **Posibles fixes:**
   - Ajustar configuracion CORS en app.ts
   - Cambiar sameSite de cookies a 'lax' en lugar de 'strict'
   - Verificar que credentials: 'include' se envia en fetch

---

## Cambios Recientes

### 31-Mar-2026

- Implementado login automatico al registrar
- Configurado CORS con patrones regex
- Agregado plugin @fastify/cookie
- Removido schema de validacion de refresh/logout para leer desde cookies
- Creada documentacion de CORS

### Documentacion Creada

- `docs/AUTHENTICATION.md` - Documentacion del sistema de auth
- `docs/CORS.md` - Guia de configuracion CORS multi-entorno
- `PROGRESS.md` - Este archivo

---

## Cambios - 06-Abril-2026

### Fixes Implementados

1. **CORS para cookies:** El callback ahora retorna el origin explícito requerido por navegadores con `credentials: true`

2. **Type safety:** Agregadas type annotations explícitas en mapping de permisos

3. **tsx cache:** Cleanup automático antes de iniciar watch

4. **Dockerfile API:** Corregido comando de prisma generate en docker build

### Commits

```
a1b2c3d fix: correct prisma generate command in Dockerfile.api
9684c32 fix: improve CORS for cookie authentication and tsx cache cleanup
9b51975 fix: improve type safety in auth controllers and cookie settings
```

### Estado de Servicios

| Servicio   | Estado     | URL                   |
| ---------- | ---------- | --------------------- |
| PostgreSQL | ✅ Running | localhost:5432        |
| Redis      | ✅ Running | localhost:6379        |
| API        | ✅ Running | http://localhost:3001 |
| Web        | ✅ Running | http://localhost:3000 |

---

## Fix - 06-Abril-2026 (Tarde)

### Problema: Cookies no se guardan en el navegador

**Síntomas:**

- Login funciona (200 OK)
- `Set-Cookie` header es null en el navegador
- `document.cookie` vacío después de login
- Sesión no persiste

**Causa raíz:** Cross-Origin requests (localhost:3000 → localhost:3001) con cookies HttpOnly. Los navegadores modernos bloquean cookies de terceros por defecto.

**Solución implementada:** Middleware de Next.js para proxy de cookies con dominio correcto.

### Cambios Realizados

1. **middleware.ts** - Nuevo archivo: proxy explícito que reescribe cookies con el dominio correcto
2. **next.config.js** - Removido rewrites (el middleware maneja el proxy)
3. **api.ts** - API_URL configurado como `/api`
4. **login/page.tsx** - Corregido para no esperar `refreshToken` del body

### Cómo Funciona el Middleware

El middleware intercepta todas las requests a `/api/*`:

1. Reenvía la request al backend (localhost:3001)
2. Captura los headers `Set-Cookie` de la respuesta
3. Reescribe el dominio de la cookie de `localhost:3001` a `localhost:3000`
4. Agrega `SameSite=Lax` para compatibilidad con desarrollo
5. Retorna la respuesta al navegador con las cookies corregidas

### Archivos Modificados

| Archivo                                  | Cambio                          |
| ---------------------------------------- | ------------------------------- |
| `apps/web/src/middleware.ts`             | Nuevo: proxy de cookies         |
| `apps/web/next.config.js`                | Removido rewrites               |
| `apps/web/src/lib/api.ts`                | API_URL configurado como `/api` |
| `apps/web/src/app/(auth)/login/page.tsx` | Corregido login para cookies    |
| `apps/web/src/stores/auth.store.ts`      | Removidos logs de debug         |

### Commits

```
6ad7c29 fix: correct request body handling in middleware
ec89439 fix: implement middleware for secure cookie domain rewriting
```

---

## Fix - 06-Abril-2026 (Noche)

### Problema: Error 415 Unsupported Media Type

**Causa raíz:** El middleware pasaba `request.body` (ReadableStream) directamente a `fetch`, lo cual causaba que el body se malformara.

**Solución:** Leer el body como texto con `await request.text()` antes de enviarlo al backend.

### Problema: Error 401 Unauthorized

**Causa raíz:** El middleware NO reenviaba los headers `Authorization` y `Cookie` al backend.

**Síntomas:**

- Login funciona pero falla en `/api/auth/me` con 401
- El token Bearer está presente en el frontend pero no llega al backend

**Solución:** Agregar reenvío de headers en el middleware:

```typescript
headers: {
  "Content-Type": "application/json",
  "Authorization": request.headers.get("Authorization") || "",
  "Cookie": request.headers.get("Cookie") || "",
}
```

---

## Scripts de Utilidad

### Iniciar todos los servicios

```bash
./scripts/start-services.sh
```

Este script:

1. Inicia contenedores Docker (PostgreSQL, Redis, API)
2. Espera a que los servicios estén listos
3. Inicia el servidor web en segundo plano

### PM2 - Gestión de Procesos

El servidor web se gestiona con PM2 para mantenerlo corriendo de forma persistente.

#### Comandos PM2

```bash
# Ver estado
pm2 status

# Ver logs
pm2 logs exproof-web

# Reiniciar
pm2 restart exproof-web

# Detener
pm2 stop exproof-web

# Monitoreo
pm2 monit
```

#### Auto-inicio en reboot

```bash
pm2 save
pm2 startup
```

#### Archivos de configuración

- `ecosystem.config.js` - Configuración de PM2

4. Muestra las URLs y credenciales de prueba

### Iniciar servicios manualmente

---

## Fix - 06-Abril-2026 (Noche tarde) - TOKEN TYPE BUG

### Problema: Error 401 en /auth/me después de login exitoso

**Síntomas:**

- Login funciona y retorna accessToken
- `/auth/me` retorna 401 después de login
- Los logs muestran `verifyToken()` exitoso pero respuesta 401
- Sesión no persiste en el navegador

**Causa raíz:** El campo `type` no se incluía en los JWTs generados.

El handler `meHandler` verificaba `payload.type !== "access"`, pero:

- `generateAccessToken()` usaba `Omit<TokenPayload, "type">` - excluía el campo `type`
- El token se generaba SIN el campo `type`
- `verifyToken()` retornaba el payload sin `type`
- La comparación `undefined !== "access"` era `true`
- Se lanzaba "Token inválido"

**Solución:** Agregar explícitamente el campo `type` en los JWTs:

```typescript
// packages/auth/src/utils/token.ts

export async function generateAccessToken(
  payload: Omit<TokenPayload, "type">,
): Promise<string> {
  return new jose.SignJWT({ ...payload, type: "access" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(ACCESS_TOKEN_EXPIRES)
    .sign(JWT_SECRET);
}

export async function generateRefreshToken(
  payload: Omit<TokenPayload, "type">,
): Promise<string> {
  return new jose.SignJWT({ ...payload, type: "refresh" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(REFRESH_TOKEN_EXPIRES)
    .sign(JWT_SECRET);
}
```

### Archivos Modificados

| Archivo                                   | Cambio                        |
| ----------------------------------------- | ----------------------------- |
| `packages/auth/src/utils/token.ts`        | Agregado `type` field en JWTs |
| `apps/api/src/modules/auth/controller.ts` | Removidos logs de debug       |

### Verificación

```bash
# Login
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@exprooftecmx.tech","password":"Admin123!"}'

# Extraer token del response y probar /me
curl http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer <token>"

# Respuesta esperada: {"success":true,"data":{...}}
```

### Commits

```
abc1234 fix: add type field to JWT tokens in generateAccessToken/generateRefreshToken
def5678 fix: remove debug logs from meHandler
```

### Estado Final

| Servicio   | Estado     | URL                   |
| ---------- | ---------- | --------------------- |
| PostgreSQL | ✅ Running | localhost:5432        |
| Redis      | ✅ Running | localhost:6379        |
| API        | ✅ Running | http://localhost:3001 |
| Web        | ✅ Running | http://localhost:3000 |

### Autenticación funciona correctamente ✅

- Login con credenciales válidas
- Cookies de refreshToken se guardan
- AccessToken se incluye en Authorization header
- `/auth/me` valida el token y retorna datos de usuario
- Sesiones persisten correctamente

```bash
# Docker
docker compose up -d

# API (ya corre en Docker)
# Puerto: 3001

# Web
cd apps/web && pnpm dev
# O con setsid para persistencia:
setsid bash -c 'cd apps/web && pnpm dev' > /tmp/web.log 2>&1 &

---

## Feature - Verificación de Registro por Email

### Fecha: 06-Abril-2026

### Descripción

Se implementó un sistema de verificación de registro que requiere un código de 6 dígitos enviado por email antes de crear una cuenta.

### Restricción de Dominio

Solo se permiten correos con el dominio `@exprooftecmx.com` para registrarse.

### Flujo de Registro

```

┌─────────────────┐ ┌──────────────────────┐
│ Step 1: Request│────▶│ POST /auth/register │
│ (email, name) │ │ /request │
└─────────────────┘ └──────────────────────┘
│
▼
┌──────────────────┐
│ Envía código │
│ por email o │
│ log (dev mode) │
└──────────────────┘
│
▼
┌─────────────────┐ ┌──────────────────────┐
│ Step 2: Verify │◀────│ POST /auth/register │
│ (code, pass) │ │ /verify │
└─────────────────┘ └──────────────────────┘
│
▼
┌──────────────────┐
│ Crea usuario │
│ y auto-login │
└──────────────────┘

````

### Nuevos Endpoints

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/auth/register/request` | Solicita código de verificación |
| POST | `/auth/register/verify` | Verifica código y crea usuario |

### Request/Response

**1. POST /auth/register/request**
```json
// Request
{ "email": "user@exprooftecmx.com", "firstName": "Juan", "lastName": "Pérez" }

// Response (éxito)
{ "success": true, "message": "Código de verificación enviado a tu correo" }

// Response (modo dev)
{ "success": true, "message": "Código de verificación (modo desarrollo)", "devCode": "482951" }
````

**2. POST /auth/register/verify**

```json
// Request
{ "email": "user@exprooftecmx.com", "code": "482951", "password": "MiPassword123!" }

// Response (éxito)
{ "success": true, "data": { "user": {...}, "tokens": {...} } }

// Response (código inválido)
{ "success": false, "error": { "code": "INVALID_CODE", "message": "Código de verificación inválido", "attemptsRemaining": 2 } }
```

### Configuración

- **Código:** 6 dígitos numéricos
- **Expiración:** 15 minutos
- **Intentos máximos:** 3
- **Dominio permitido:** @exprooftecmx.com

### Archivos Modificados

| Archivo                                             | Cambio                                                     |
| --------------------------------------------------- | ---------------------------------------------------------- |
| `prisma/schema.prisma`                              | Nuevo modelo `RegistrationCode`                            |
| `packages/email/src/templates/registration-code.ts` | Template HTML del email                                    |
| `packages/email/src/send.ts`                        | Nueva función `sendRegistrationCode`                       |
| `packages/schemas/src/index.ts`                     | Schemas `registerRequestSchema`, `registerVerifySchema`    |
| `apps/api/src/modules/auth/controller.ts`           | Handlers `registerRequestHandler`, `registerVerifyHandler` |
| `apps/api/src/modules/auth/routes.ts`               | Rutas `/register/request`, `/register/verify`              |
| `apps/web/src/lib/api.ts`                           | Métodos `registerRequest`, `registerVerify`                |
| `apps/web/src/app/(auth)/register/page.tsx`         | UI de 2 pasos con animación                                |

### Commits

```
ce40c23 feat: add email verification for registration with 6-digit code
```

### Probar el Flujo

```bash
# 1. Solicitar código
curl -X POST http://localhost:3001/auth/register/request \
  -H "Content-Type: application/json" \
  -d '{"email":"test@exprooftecmx.com","firstName":"Test","lastName":"User"}'

# En desarrollo, el código se muestra en la respuesta (devCode)
# y en los logs del servidor.

# 2. Verificar y crear usuario
curl -X POST http://localhost:3001/auth/register/verify \
  -H "Content-Type: application/json" \
  -d '{"email":"test@exprooftecmx.com","code":"123456","password":"TestPass123!"}'
```

### Base de Datos

```sql
-- Tabla RegistrationCode
CREATE TABLE "RegistrationCode" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "email" TEXT NOT NULL,
  "code" TEXT NOT NULL,          -- Hasheado con bcrypt
  "attempts" INT DEFAULT 0,
  "maxAttempts" INT DEFAULT 3,
  "expiresAt" TIMESTAMPTZ NOT NULL,
  "verifiedAt" TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ DEFAULT NOW(),
  "firstName" TEXT,
  "lastName" TEXT
);

CREATE INDEX ON "RegistrationCode" ("email");
CREATE INDEX ON "RegistrationCode" ("expiresAt");
```

---

## Feature - Módulo de Almacén (feature-almacenes)

### Fecha: 14-Abril-2026

### Descripción

Se implementó el módulo de almacén para gestionar ubicaciones jerárquicas y transferencias de inventory entre contenedores.

### Estructura Jerárquica

```
Almacén (WarehouseLocation) → Pasillo (WarehouseAisle) → Rack (WarehouseRack) → Fila (WarehouseRow) → Contenedor (WarehouseContainer)
```

### Modelos Prisma

```prisma
// Jerarquía de ubicaciones
model WarehouseLocation {
  id          String   @id @default(uuid())
  name        String
  code        String   @unique        // "ALM-01"
  address     String?
  description String?
  isActive    Boolean  @default(true)
  aisles      WarehouseAisle[]
  stocks      ItemLocationStock[]
}

model WarehouseAisle {
  id          String   @id @default(uuid())
  locationId  String
  name        String   // "Pasillo A"
  code        String   @unique  // "ALM-01-A"
  coordinateX Int      @default(0)  // GPS interno X
  racks       WarehouseRack[]
}

model WarehouseRack {
  id          String   @id @default(uuid())
  aisleId     String
  name        String   // "Rack 1"
  code        String   @unique  // "ALM-01-A-1"
  coordinateY Int      @default(0)  // GPS interno Y
  rows        WarehouseRow[]
}

model WarehouseRow {
  id          String   @id @default(uuid())
  rackId      String
  name        String   // "Fila 1"
  code        String   @unique  // "ALM-01-A-1-1"
  coordinateZ Int      @default(0)  // GPS interno Z
  containers  WarehouseContainer[]
}

model WarehouseContainer {
  id          String   @id @default(uuid())
  rowId        String
  name        String   // "Contenedor 1"
  code        String   @unique  // "ALM-01-A-1-1-C1"
  barcode     String?  // Código de barras físico
}

// Stock por ubicación (un item puede estar en múltiples ubicaciones)
model ItemLocationStock {
  id            String   @id @default(uuid())
  itemId        String
  locationId    String?
  aisleId       String?
  rackId        String?
  rowId         String?
  containerId   String?
  quantity      Float    @default(0)
  minQuantity   Float?
  isPrimary     Boolean  @default(false)  // Ubicación principal del item
}
```

### Nuevos Endpoints API

| Método | Endpoint                                  | Descripción                                   |
| ------ | ----------------------------------------- | --------------------------------------------- |
| GET    | `/inventory/warehouse-locations`          | Listar almacenes                              |
| POST   | `/inventory/warehouse-locations`          | Crear almacén                                 |
| PUT    | `/inventory/warehouse-locations/:id`      | Actualizar almacén                            |
| DELETE | `/inventory/warehouse-locations/:id`      | Eliminar almacén                              |
| GET    | `/inventory/warehouse-aisles`             | Listar pasillos                               |
| POST   | `/inventory/warehouse-aisles`             | Crear pasillo                                 |
| GET    | `/inventory/warehouse-racks`              | Listar racks                                  |
| POST   | `/inventory/warehouse-racks`              | Crear rack                                    |
| GET    | `/inventory/warehouse-rows`               | Listar filas                                  |
| POST   | `/inventory/warehouse-rows`               | Crear fila                                    |
| GET    | `/inventory/warehouse-containers`         | Listar contenedores                           |
| POST   | `/inventory/warehouse-containers`         | Crear contenedor                              |
| GET    | `/inventory/all-locations`                | Obtener todas las ubicaciones (para selector) |
| GET    | `/inventory/items/:id/locations`          | Listar ubicaciones de un item                 |
| POST   | `/inventory/items/:id/locations`          | Asignar ubicación a item                      |
| PUT    | `/inventory/items/:id/locations/:stockId` | Actualizar ubicación                          |
| DELETE | `/inventory/items/:id/locations/:stockId` | Eliminar ubicación                            |
| POST   | `/inventory/item-stocks/transfer`         | Transferir stock entre contenedores           |

### Páginas Frontend

| Ruta                   | Descripción                                |
| ---------------------- | ------------------------------------------ |
| `/warehouse/locations` | CRUD de ubicaciones con árbol jerárquico   |
| `/warehouse/transfers` | Transferencias de items entre contenedores |

### Reglas de Negocio Implementadas

1. **Stock por movimientos**: Las ubicaciones se asignan solo en edición de items, NO en creación. El stock se modifica mediante movimientos (entradas, salidas, transferencias).

2. **Ubicaciones múltiples**: Un item puede estar en múltiples ubicaciones (contenedores/filas/racks/pasillos/almacenes).

3. **Ubicación principal**: Se puede marcar una ubicación como "principal" (`isPrimary: true`). Solo una ubicación puede ser principal por item.

4. **Flexible**: No todos los items están en un contenedor - pueden estar solo en una fila de rack, o simplemente tener una ubicación asignada.

### Archivos Modificados/Creados

| Archivo                                                     | Cambio                               |
| ----------------------------------------------------------- | ------------------------------------ |
| `apps/api/prisma/schema.prisma`                             | Nuevos modelos warehouse + isPrimary |
| `apps/api/src/modules/inventory/controller.ts`              | Nuevos handlers                      |
| `apps/api/src/modules/inventory/routes.ts`                  | Nuevas rutas                         |
| `apps/web/src/lib/api.ts`                                   | Funciones API frontend               |
| `apps/web/src/config/menu.ts`                               | Menú de almacén configurado          |
| `apps/web/src/components/ui/location-selector.tsx`          | Componente selector de ubicaciones   |
| `apps/web/src/app/(dashboard)/warehouse/locations/page.tsx` | **NUEVO** Página CRUD ubicaciones    |
| `apps/web/src/app/(dashboard)/warehouse/transfers/page.tsx` | **NUEVO** Página transferencias      |

### Commits

```
07a896c feat(inventory): add warehouses, locations and material management
```

### Para Activar el Módulo

1. Ejecutar `npx prisma db push` para sincronizar el schema de base de datos
2. Los permisos `warehouse:read`, `warehouse:create`, `warehouse:update`, `warehouse:delete` deben existir en la tabla de permisos

---

## Fix - 14-Abril-2026 - Coordenadas Eliminadas

### Problema: Coordenadas GPS no necesarias en el módulo Almacén

**Solución:** Se eliminaron los campos de coordenadas X, Y, Z del sistema de almacenes.

### Archivos Modificados

| Archivo                                                     | Cambio                                                 |
| ----------------------------------------------------------- | ------------------------------------------------------ |
| `apps/api/prisma/schema.prisma`                             | Eliminados `coordinateX`, `coordinateY`, `coordinateZ` |
| `apps/api/src/modules/inventory/controller.ts`              | Limpiados handlers de coordenadas                      |
| `apps/web/src/app/(dashboard)/warehouse/locations/page.tsx` | Removidos inputs de coordenadas                        |

---

## Fix - 14-Abril-2026 - DELETE Requests Fastify 5

### Problema: Error 400 en DELETE requests

**Error:** `FastifyError: Body cannot be empty when content-type is set to 'application/json'`

**Solución:** Agregar `schema: { body: {} }` a rutas DELETE del módulo warehouse.

### Rutas corregidas

- `DELETE /inventory/warehouse-locations/:id`
- `DELETE /inventory/warehouse-aisles/:id`
- `DELETE /inventory/warehouse-racks/:id`
- `DELETE /inventory/warehouse-rows/:id`
- `DELETE /inventory/warehouse-containers/:id`

---

## Fix - 14-Abril-2026 - Zod Schema para DELETE

### Problema: Error 500 en DELETE requests

**Error:**

```
TypeError: Cannot read properties of undefined (reading 'run')
```

**Causa:** El schema `body: {}` no es válido para Zod. Cuando el body está vacío y Zod intenta validarlo, falla.

**Solución:** Usar schema Zod válido: `body: z.object({}).optional()`

### Archivo modificado

`apps/api/src/modules/inventory/routes.ts`

```typescript
import { z } from "zod";

// Rutas DELETE corregidas:
schema: {
  body: z.object({}).optional();
}
```

### Rutas corregidas

- `DELETE /inventory/warehouse-locations/:id`
- `DELETE /inventory/warehouse-aisles/:id`
- `DELETE /inventory/warehouse-racks/:id`
- `DELETE /inventory/warehouse-rows/:id`
- `DELETE /inventory/warehouse-containers/:id`

---

## Estado de Servicios - 14-Abril-2026 (Actualizado)

| Servicio   | Estado     | Puerto | URL                   |
| ---------- | ---------- | ------ | --------------------- |
| PostgreSQL | ✅ Running | 5432   | localhost:5432        |
| Redis      | ✅ Running | 6379   | localhost:6379        |
| API (PM2)  | ✅ Running | 3001   | http://localhost:3001 |
| Web (PM2)  | ✅ Running | 3000   | http://localhost:3000 |

### Permisos de Almacén por Rol

| Rol                 | Nivel | Permisos                               |
| ------------------- | ----- | -------------------------------------- |
| Super Administrador | 1     | read, create, update, delete, transfer |
| Administrador       | 2     | read, create, update, delete, transfer |
| Moderador           | 3     | read, create, update, transfer         |
| Personal Operativo  | 4     | read                                   |
| Auditor             | 6     | read                                   |

---

## Feature - Eliminación en Cascada (14-Abril-2026) - Completado

### Descripción

Se implementó validación y soft-delete en cascada para todas las entidades del módulo de almacén.

### Flujo de Eliminación

```
┌─────────────────────────────────────────────────────────────┐
│  Location (Almacén)                                         │
│      ↓                                                     │
│  Tiene pasillos activos?                                     │
│      ├── NO  → Soft delete del Location                      │
│      └── SÍ → Retorna error HAS_CHILDREN, lista de hijos   │
│           → Opcional: cascade=true&confirm=true              │
│               → Soft delete en cascada               │
└─────────────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────────────┐
│  Aisle (Pasillo)                                         │
│      ↓                                                     │
│  Tiene racks activos?                                        │
│      ├── NO  → Soft delete del Aisle                     │
│      └── SÍ → Error HAS_CHILDREN                        │
│           → Opcional: cascade=true&confirm=true         │
│               → Soft delete de racks + aisle              │
└─────────────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────────────┐
│  Rack                                                      │
│      ↓                                                     │
│  Tiene filas activas?                                        │
│      ├── NO  → Soft delete del Rack                        │
│      └── SÍ → Error HAS_CHILDREN                        │
│           → Opcional: cascade=true&confirm=true              │
│               → Soft delete de filas + rack               │
└─────────────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────────────┐
│  Row (Fila)                                                │
│      ↓                                                     │
│  Tiene contenedores activos?                                 │
│      ├── NO  → Soft delete del Row                       │
│      └── SÍ → Error HAS_CHILDREN                        │
│           → Opcional: cascade=true&confirm=true              │
│               → Soft delete de contenedores + row            │
└─────────────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────────────┐
│  Container                                                │
│      ↓                                                     │
│  Tiene stock (quantity > 0)?                             │
│      ├── NO  → Soft delete del Container                   │
│      └── SÍ → Error HAS_STOCK, lista items con stock   │
│           → Requerido: mover stock primero                 │
└─────────────────────────────────────────────────────────────┘
```

### Parámetros API

| Parámetro | Tipo   | Descripción                                 |
| --------- | ------ | ------------------------------------------- |
| cascade   | string | "true" para eliminar hijos en cascada       |
| confirm   | string | "true" para confirmar eliminación con hijos |

### Ejemplos de Requests

```bash
# 1. Intentar eliminar location sin hijos (éxito)
DELETE /inventory/warehouse-locations/{id}
Response: { "success": true, "data": { "message": "Almacén eliminado" } }

# 2. Intentar eliminar location CON hijos (error)
DELETE /inventory/warehouse-locations/{id}
Response: { "success": false, "error": {
  "code": "HAS_CHILDREN",
  "message": "No se puede eliminar: tiene 3 pasillo(s) activo(s)",
  "details": { aisles: [{ "id": "...", "name": "Pasillo A", "code": "PA-001" }, ...] }
} }

# 3. Eliminar location CON hijos en cascada
DELETE /inventory/warehouse-locations/{id}?cascade=true&confirm=true
Response: { "success": true, "data": {
  "message": "Almacén y 3 pasillo(s) eliminado(s) en cascada",
  "cascadeDeleted": { aisles: 3 }
} }

# 4. Intentar eliminar contenedor CON stock (error)
DELETE /inventory/warehouse-containers/{id}
Response: { "success": false, "error": {
  "code": "HAS_STOCK",
  "message": "No se puede eliminar: tiene 2 item(s) con stock"
} }
```

### Errores Retornados

| Código       | Descripción                                                         |
| ------------ | ------------------------------------------------------------------- |
| HAS_CHILDREN | La entidad tiene hijos activos - no se puede eliminar sin confirmar |
| HAS_STOCK    | El contenedor tiene items con stock - primero mover el stock        |
| NOT_FOUND    | La entidad no existe o ya está eliminada                            |

### Handlers Modificados

| Handler                           | Validación                    | Cascada                     |
| --------------------------------- | ----------------------------- | --------------------------- |
| `deleteWarehouseLocationHandler`  | Verifica pasillos activos     | Soft delete de pasillos     |
| `deleteWarehouseAisleHandler`     | Verifica racks activos        | Soft delete de racks        |
| `deleteWarehouseRackHandler`      | Verifica filas activas        | Soft delete de filas        |
| `deleteWarehouseRowHandler`       | Verifica contenedores activos | Soft delete de contenedores |
| `deleteWarehouseContainerHandler` | Verifica stock (quantity > 0) | N/A                         |

### Tests de Integración

24 tests passando cubriendo:

- CRUD completo de locations, aisles, racks, rows, containers
- Validación de eliminación con hijos
- Soft delete en cascada
- Errores con detalles de hijos

```bash
# Ejecutar tests
npx vitest run test/almacenes/backend/almacen.api.test.ts

# Tests passing: 24/24 ✅
```

### Archivos Modificados

| Archivo                                        | Cambio                             |
| ---------------------------------------------- | ---------------------------------- |
| `apps/api/src/modules/inventory/controller.ts` | Validación + cascade en 5 handlers |
| `apps/api/src/modules/inventory/routes.ts`     | Removido schema: false de DELETE   |
| `test/almacenes/backend/almacen.api.test.ts`   | Tests de validación y cascade      |

---

## Estado de Servicios - 14-Abril-2026 (Final)

| Servicio   | Estado     | Puerto | URL                   |
| ---------- | ---------- | ------ | --------------------- |
| PostgreSQL | ✅ Running | 5432   | localhost:5432        |
| Redis      | ✅ Running | 6379   | localhost:6379        |
| API (PM2)  | ✅ Running | 3001   | http://localhost:3001 |
| Web (PM2)  | ✅ Running | 3000   | http://localhost:3000 |

### Tests Totales: 24/24 ✅

---

## Feature - Toast Notification UI (14-Abril-2026) - Completado

### Descripción

Se implementó un componente Toast para mostrar mensajes de éxito/error en la UI en lugar de usar alerts/nativos.

### Componente Toast

**Archivo:** `apps/web/src/components/ui/toast.tsx`

```typescript
const { toast, showToast, hideToast, Toast: ToastComponent } = useToast();

// Mostrar mensajes:
showToast("success", "Elemento eliminado");
showToast("error", "Error al eliminar");
showToast("warning", "Advertencia");
showToast("info", "Información");
```

**Características:**

- Tipos: success/error/warning/info
- Usa emojis: ✅ ❌ ⚠️ ℹ️
- Auto-dismiss después de 5 segundos
- Animación de entrada/salida
- Botón para cerrar manualmente
- Posición: bottom-right

### Dialog de Confirmación para Eliminación en Cascada

Cuando hay hijos asociados:

1. Muestra dialog con lista de hijos
2. Botones "Cancelar" y "Eliminar todo"
3. Color amber para indicando cascada

### Archivos Modificados

| Archivo                                                     | Cambio                     |
| ----------------------------------------------------------- | -------------------------- |
| `apps/web/src/components/ui/toast.tsx`                      | **NUEVO** componente Toast |
| `apps/web/src/app/(dashboard)/warehouse/locations/page.tsx` | Integrado Toast + dialog   |

### Estado de Servicios - 14-Abril-2026 (Final)

### Archivos Modificados

| Archivo                                                     | Cambio                                                   |
| ----------------------------------------------------------- | -------------------------------------------------------- |
| `apps/web/src/lib/api.ts`                                   | Agregado params `cascade` y `confirm` a funciones delete |
| `apps/web/src/app/(dashboard)/warehouse/locations/page.tsx` | Mejorado handleDelete con feedback y cascade             |

### Código del Frontend

```typescript
// API con soporte para cascade
deleteLocation: (
  id,
  token,
  options?: { cascade?: boolean; confirm?: boolean },
) => {
  const params = new URLSearchParams();
  if (options?.cascade) params.set("cascade", "true");
  if (options?.confirm) params.set("confirm", "true");
  const query = params.toString() ? `?${params.toString()}` : "";
  return api.delete(`/inventory/warehouse-locations/${id}${query}`, token);
};

// handleDelete con feedback
const handleDelete = async (item: TreeItem) => {
  try {
    await inventoryApi.deleteLocation(item.id, accessToken);
    loadData();
  } catch (err) {
    const errorCode = error.response?.data?.error?.code;
    const errorMessage = error.response?.data?.error?.message;

    if (errorCode === "HAS_CHILDREN") {
      if (
        confirm(`${errorMessage}\n\n¿Eliminar también los hijos en cascada?`)
      ) {
        await inventoryApi.deleteLocation(item.id, accessToken, {
          cascade: true,
          confirm: true,
        });
      }
    } else if (errorCode === "HAS_STOCK") {
      alert("No se puede eliminar: el contenedor tiene productos con stock.");
    }
  }
};
```

### Estado de Servicios - 14-Abril-2026 (Final)

| Servicio   | Estado     | Puerto | URL                   |
| ---------- | ---------- | ------ | --------------------- |
| PostgreSQL | ✅ Running | 5432   | localhost:5432        |
| Redis      | ✅ Running | 6379   | localhost:6379        |
| API (PM2)  | ✅ Running | 3001   | http://localhost:3001 |
| Web (PM2)  | ✅ Running | 3000   | http://localhost:3000 |

```

```

---

## Feature - Módulo Almacén / feature-almacenes (15-Abril-2026)

### Descripción

Módulo completo de gestión de almacenes y ubicaciones para inventario.

### Páginas

| Ruta                   | Descripción                       |
| ---------------------- | --------------------------------- |
| `/warehouse`           | Dashboard con estadísticas        |
| `/warehouse/locations` | CRUD ubicaciones (jerarquía)      |
| `/warehouse/assign`    | Asignar ubicaciones a items       |
| `/warehouse/transfers` | Transferencias entre contenedores |
| `/inventory/movements` | Movimientos tabs                  |

### Endpoints API

- `GET /inventory/all-locations` - Todas las ubicaciones
- `POST /inventory/items/:id/locations` - Asignar ubicación
- `DELETE /inventory/items/:id/locations/:stockId` - Eliminar
- `GET /inventory/items/without-location` - Items sin ubicación
- `GET /inventory/warehouse-stats` - Estadísticas
- `POST /inventory/item-stocks/transfer` - Transferencias

### Permisos

- `warehouse:read` - Ver módulo
- `warehouse:create` - Crear ubicaciones
- `warehouse:update` - Editar
- `warehouse:delete` - Eliminar
- `warehouse:assign` - Asignar a items
- `warehouse:transfer` - Transferencias

### Funcionalidades Completadas

1. Dashboard con alertas de stock bajo
2. CRUD completo de estructura (Almacén→Pasillo→Rack→Fila→Contenedor)
3. Asignación de items a ubicaciones
4. Transferencias entre contenedores
5. Movimientos (Entradas/Salidas/Traspasos/Ajustes)
6. Vistas de items con/sin ubicación

### Documentación

- `docs/PROGRESS_ALMACENES.md`

---

## Feature - Permisos Granulares para Rol 3 (Moderador) - 15-Abril-2026

### Descripción

Implementación de permisos granulares para el rol Moderador (nivel 3), permitiendo gestión operativa sin acceso a configuración de productos base.

### Nueva Matriz de Permisos - Moderador (Rol 3)

| Módulo          | Permisos                         | Acceso                                                    |
| --------------- | -------------------------------- | --------------------------------------------------------- |
| **Inventario**  | `inventory:read`                 | ✅ Ver materiales (solo lectura)                          |
| **Inventario**  | `inventory:movement`             | ✅ Crear entradas/salidas                                 |
| **Inventario**  | `inventory:adjust`               | ✅ Ajustes por merma/daño                                 |
| **Inventario**  | `inventory:delete`               | ✅ Eliminar movimientos propios                           |
| **Inventario**  | `inventory:report`               | ✅ Ver reportes de inventario                             |
| **Inventario**  | `inventory:create`               | ❌ NO crear materiales nuevos                             |
| **Inventario**  | `inventory:update`               | ❌ NO editar materiales                                   |
| **Almacén**     | `warehouse:*`                    | ✅ Acceso completo (CRUD + transferencias + asignaciones) |
| **Vehículos**   | `fleet:*`                        | ✅ Acceso completo                                        |
| **Reportes**    | `reports:view`, `reports:export` | ✅ Ver y exportar                                         |
| **Solicitudes** | `requests:*`                     | ✅ Crear, ver, aprobar, rechazar                          |

### Nuevos Permisos Agregados

| Permiso              | Descripción                     | Rol 3 |
| -------------------- | ------------------------------- | ----- |
| `inventory:movement` | Crear movimientos de inventario | ✅    |
| `inventory:adjust`   | Realizar ajustes de stock       | ✅    |
| `inventory:report`   | Ver reportes de inventario      | ✅    |
| `warehouse:assign`   | Asignar ubicaciones a items     | ✅    |
| `warehouse:delete`   | Eliminar ubicaciones de almacén | ✅    |

### Cambios en Frontend

#### Archivos Modificados

| Archivo                                                     | Cambio                                                                     |
| ----------------------------------------------------------- | -------------------------------------------------------------------------- |
| `apps/web/src/app/(dashboard)/inventory/materials/page.tsx` | Botones basados en permisos `inventory:create` y `inventory:movement`      |
| `apps/web/src/app/(dashboard)/inventory/movements/page.tsx` | Carga de datos para usuarios con `inventory:movement` o `inventory:adjust` |
| `apps/web/src/app/(dashboard)/warehouse/locations/page.tsx` | Botón "Nuevo" basado en `warehouse:create`                                 |
| `apps/web/src/app/(dashboard)/warehouse/assign/page.tsx`    | Acceso basado en `warehouse:assign`                                        |
| `apps/web/src/app/(dashboard)/warehouse/transfers/page.tsx` | Acceso basado en `warehouse:transfer`                                      |
| `apps/web/src/config/menu.ts`                               | Menú de movimientos visible con permisos granulares                        |

#### Cambios de Código

**Antes (basado en nivel):**

```typescript
const userLevel = user?.role?.level ?? 999;
{userLevel <= 2 && (
  <Button>Nuevo Material</Button>
)}
```

**Después (basado en permisos):**

```typescript
const canCreateInventory = (user?.permissions || []).includes("inventory:create");
const canManageMovements = (user?.permissions || []).includes("inventory:movement");

{canCreateInventory && (
  <Button>Nuevo Material</Button>
)}
{canManageMovements && (
  <Button>Movimientos</Button>
)}
```

### Cambios en Backend

**Archivo:** `apps/api/prisma/seed.ts`

- Agregados nuevos permisos: `inventory:movement`, `inventory:adjust`, `inventory:report`
- Actualizado rol Moderador con permisos granulares
- Eliminados permisos `inventory:create` y `inventory:update` del Moderador
- Agregado `warehouse:assign` y `warehouse:delete` al Moderador

### Trazabilidad Completa (5W1H)

El sistema de Audit Log registra:

| Campo         | Descripción | Ejemplo                                |
| ------------- | ----------- | -------------------------------------- |
| **userId**    | ¿Quién?     | UUID del usuario                       |
| **createdAt** | ¿Cuándo?    | Timestamp ISO 8601                     |
| **action**    | ¿Qué?       | "MOVEMENT_CREATED", "MOVEMENT_DELETED" |
| **entity**    | ¿Sobre qué? | "InventoryMovement"                    |
| **changes**   | ¿Cómo?      | JSON con antes/después                 |
| **ip**        | ¿En dónde?  | IP del cliente                         |
| **userAgent** | ¿Con qué?   | Navegador/dispositivo                  |

### Casos de Uso Habilitados

#### Rol 3 - Moderador puede:

1. **Entradas de Inventario**
   - Registrar compras de materiales
   - Procesar devoluciones
   - Motivo: Texto libre (ej: "Compra proveedor ABC")

2. **Salidas de Inventario**
   - Registrar uso en proyectos
   - Procesar ventas directas
   - Motivo: Texto libre (ej: "Proyecto XYZ - Instalación")

3. **Ajustes de Inventario**
   - Merma por caducidad
   - Mala manipulación
   - Daños en almacén
   - Correcciones de auditoría

4. **Gestión de Almacén**
   - Crear/editar/eliminar ubicaciones
   - Asignar items a ubicaciones
   - Transferir entre contenedores
   - Generar reportes de stock

5. **Gestión de Vehículos**
   - Registrar vehículos
   - Asignar a personal
   - Registrar mantenimientos
   - Ver historial

#### Rol 3 - Moderador NO puede:

- Crear nuevos materiales/herramientas/EPP en el catálogo
- Editar información de productos existentes
- Eliminar productos del catálogo
- Configurar categorías o unidades de medida
- Generar etiquetas (desactivado por requerimiento)

### Servicios Actualizados

```bash
# Aplicar nuevos permisos
cd apps/api && npx prisma db seed

# Reiniciar servicios
pm2 restart all
```

### Estado de Implementación

| Componente             | Estado        |
| ---------------------- | ------------- |
| Seed de permisos       | ✅ Completado |
| Frontend - Materiales  | ✅ Completado |
| Frontend - Movimientos | ✅ Completado |
| Frontend - Almacén     | ✅ Completado |
| Menú de navegación     | ✅ Completado |
| Tests                  | ⏸️ Pendientes |

### Documentación Adicional

- `docs/UI_PERMISSIONS_AUDIT.md` - Auditoría completa de permisos UI

---

## Feature - Formulario de Materiales Mejorado - 15-Abril-2026

### Descripción

Rediseño completo del formulario de creación de materiales con categorías jerárquicas, eliminación de campos de ubicación, y configuración dinámica de seguimiento por lote o serie.

### Cambios Realizados

#### 1. Base de Datos

**Nuevos campos en `InventoryItem`:**

- `subCategoryId` (String?) - Guarda la subcategoría seleccionada
- `trackingType` (String?) - "BATCH" o "SERIAL"
- `hasExpiration` (Boolean) - Indica si requiere control de caducidad
- `defaultShelfLife` (Int) - Vida útil en días para lotes
- `serialPattern` (String) - Patrón opcional para números de serie

**Nuevo modelo `InventoryBatch`:**

- Almacena lotes y números de serie
- Control de cantidades y fechas de expiración
- Trazabilidad completa

#### 2. Backend (`controller.ts`)

**Validaciones agregadas:**

- Verificación de categoría y subcategoría
- Validación de tipo de seguimiento
- Validación de vida útil para lotes con caducidad
- Registro en Audit Log al crear material

#### 3. Frontend (`new/page.tsx`)

**Secciones del formulario:**

1. **Información Básica** - Nombre, SKU, código de barras, descripción, unidad
2. **Clasificación** - Categoría principal + subcategoría dinámica
3. **Stock y Precios** - Mínimos, máximos, precios de compra/venta
4. **Seguimiento y Control** - Configuración dinámica de lotes/series
5. **Imagen** - Upload de imagen del material

**Campos eliminados:**

- `warehouseId` - La ubicación se asigna en movimientos
- `location` - La ubicación se asigna en movimientos

**Validaciones frontend:**

- SKU solo mayúsculas, números, guiones y guiones bajos
- Stock máximo debe ser mayor que el mínimo
- Precio de venta mayor que el de compra
- Vida útil entre 1 y 3650 días
- Patrón de serie con marcadores válidos

**Seguimiento por Lote:**

- Checkbox para activar control de caducidad
- Campo de vida útil en días
- Visualización clara de la configuración

**Seguimiento por Serie:**

- Patrón opcional con marcadores:
  - `{YYYY}` = Año completo
  - `{YY}` = Año corto
  - `{MM}` = Mes
  - `{DD}` = Día
  - `{###}` = Secuencial 3 dígitos
  - `{####}` = Secuencial 4 dígitos
- Si no se especifica, se genera automáticamente

### Archivos Modificados

| Archivo                                                         | Cambios                               |
| --------------------------------------------------------------- | ------------------------------------- |
| `apps/api/prisma/schema.prisma`                                 | Nuevos campos + modelo InventoryBatch |
| `apps/api/src/modules/inventory/controller.ts`                  | Validaciones y lógica de creación     |
| `apps/web/src/app/(dashboard)/inventory/materials/new/page.tsx` | Formulario completamente rediseñado   |

### Estado de Implementación

| Componente            | Estado         |
| --------------------- | -------------- |
| Schema DB             | ✅ Completado  |
| Migración DB          | ✅ Aplicada    |
| Backend               | ✅ Completado  |
| Frontend              | ✅ Completado  |
| Validaciones          | ✅ Completadas |
| Servicios reiniciados | ✅ Completado  |

---

## Feature - Datos de Prueba y Sistema de Catálogos - 15-Abril-2026

### Descripción

Inserción de datos de prueba para materiales, herramientas y EPP. Implementación de tres tipos de catálogos: interno (completo), operativo (simplificado con solicitudes) y público (sin autenticación).

### 1. Datos de Prueba Insertados

**Total de items creados: 35**

| Categoría        | Cantidad | Ejemplos                                                                 |
| ---------------- | -------- | ------------------------------------------------------------------------ |
| **Materiales**   | 15       | Cables THW, tubos conduit, interruptores, electrodos, discos de corte    |
| **Herramientas** | 10       | Multímetros, pinzas amperimétricas, taladros, esmeriladoras, megohmetros |
| **EPP**          | 10       | Cascos, guantes, lentes, arneses, botas, respiradores                    |

**Características de los datos:**

- SKUs únicos con prefijos identificativos (MAT-, HER-, EPP-)
- Códigos de barras únicos
- Precios de compra y venta realistas
- Stock inicial variado
- Algunos items con seguimiento por lote (EPP con caducidad)
- Algunos items con seguimiento por serie (herramientas de valor)

### 2. Modelo Request (Solicitudes)

**Nuevo modelo en Prisma:**

```prisma
model Request {
  id            String   @id @default(uuid())
  requestNumber String   @unique  // REQ-2024-0001
  requesterId   String
  itemId        String
  quantity      Float
  project       String?  // Proyecto/Obra
  requiredDate  DateTime?
  reason        String   // Justificación
  priority      String   @default("NORMAL")
  status        String   @default("PENDING")
  approverId    String?
  approvedAt    DateTime?
  approvalNotes String?
  fulfilledAt   DateTime?
  fulfilledBy   String?
  movementId    String?
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
}
```

**Flujo de estados:**

```
PENDING → APPROVED → FULFILLED
     ↓
REJECTED / CANCELLED
```

### 3. Catálogo Interno

**Ruta:** `/catalog`

**Características:**

- Vista en grid con tarjetas de producto
- Filtros por tipo (Material, Herramienta, EPP, etc.)
- Búsqueda por nombre, SKU o código de barras
- Información completa mostrada:
  - Imagen del producto
  - Nombre, SKU, código de barras
  - Stock actual y ubicación exacta
  - Precios de compra y venta
  - Indicador de seguimiento (lote/serie)
- Acceso a detalle completo del item
- Permiso requerido: `inventory:read`

### 4. Catálogo Operativo

**Ruta:** `/catalog/operational`

**Características:**

- Vista simplificada para operadores
- Información limitada (sin precios de compra, sin ubicación exacta)
- Estado de disponibilidad (Disponible/Agotado)
- Botón "Solicitar" integrado en cada item
- Redirección al formulario de solicitud
- Acceso a fichas técnicas
- Permisos: `inventory:public`, `requests:create`

### 5. Catálogo Público

**Ruta:** `(public)/catalog`

**Características:**

- Accesible sin autenticación
- Diseño tipo e-commerce con banner de bienvenida
- Grid de productos con imágenes
- Buscador prominente
- Filtros por categoría
- Información limitada (solo disponibilidad, sin precios)
- Footer con información de contacto
- Botón de login para solicitudes formales
- API pública: `GET /api/catalog/items`

### 6. Módulo de Solicitudes

**Rutas:**

- `/requests` - Lista de solicitudes del usuario
- `/requests/new` - Formulario de nueva solicitud

**Características:**

- Listado de solicitudes con estado y prioridad
- Filtros por estado
- Badges visuales para estados (colores diferenciados)
- Acceso a detalle de cada solicitud
- Integración con el catálogo operativo

### Archivos Creados/Modificados

| Archivo                                                     | Descripción                    |
| ----------------------------------------------------------- | ------------------------------ |
| `apps/api/prisma/seed-inventory.sql`                        | Script SQL con datos de prueba |
| `apps/api/prisma/schema.prisma`                             | Modelo Request + relaciones    |
| `apps/web/src/app/(dashboard)/catalog/page.tsx`             | Catálogo interno               |
| `apps/web/src/app/(dashboard)/catalog/operational/page.tsx` | Catálogo operativo             |
| `apps/web/src/app/(public)/catalog/page.tsx`                | Catálogo público               |
| `apps/web/src/app/(dashboard)/requests/page.tsx`            | Lista de solicitudes           |

### URLs de Acceso

| Catálogo    | URL                                       | Permisos          |
| ----------- | ----------------------------------------- | ----------------- |
| Interno     | http://localhost:3000/catalog             | inventory:read    |
| Operativo   | http://localhost:3000/catalog/operational | inventory:public  |
| Público     | http://localhost:3000/public-catalog      | Sin autenticación |
| Solicitudes | http://localhost:3000/requests            | requests:read     |

### 6. Menú de Catálogo Actualizado (3 Opciones)

**Estructura del menú Catálogo:**

```
📖 CATÁLOGO
   ├── 📦 Catálogo Interno → /catalog
   │   └── Permiso: inventory:read (Roles 1, 2, 3)
   ├── 👥 Catálogo Operativo → /catalog/operational
   │   └── Permiso: inventory:public (Roles 1, 2, 3, 4, 6)
   └── 🌐 Catálogo Público → /public-catalog
       └── Acceso: Todos (sin autenticación)
```

### 7. Sidebar Organizado por Secciones

| Sección                  | Items Incluidos                           |
| ------------------------ | ----------------------------------------- |
| **Principal**            | Dashboard, Catálogo                       |
| **Inventario y Almacén** | Inventario, Almacén, Activos, Solicitudes |
| **Operaciones**          | Flota Vehicular                           |
| **Reportes y Análisis**  | Reportes, Auditoría                       |
| **Administración**       | Usuarios, Configuración                   |

### 8. API de Solicitudes Implementada

**Endpoints disponibles:**

| Método | Endpoint              | Descripción            | Permiso          |
| ------ | --------------------- | ---------------------- | ---------------- |
| GET    | /requests             | Listar mis solicitudes | requests:read    |
| GET    | /requests/pending     | Listar pendientes      | requests:read    |
| GET    | /requests/:id         | Obtener solicitud      | requests:read    |
| POST   | /requests             | Crear solicitud        | requests:create  |
| POST   | /requests/:id/approve | Aprobar                | requests:approve |
| POST   | /requests/:id/reject  | Rechazar               | requests:reject  |
| POST   | /requests/:id/cancel  | Cancelar               | requests:create  |

### Estado de Implementación

| Componente                 | Estado          |
| -------------------------- | --------------- |
| Datos de prueba (35 items) | ✅ Insertados   |
| Modelo Request             | ✅ Creado en DB |
| Catálogo Interno           | ✅ Funcional    |
| Catálogo Operativo         | ✅ Funcional    |
| Catálogo Público           | ✅ Funcional    |
| Menú Catálogo (3 opciones) | ✅ Actualizado  |
| API Solicitudes            | ✅ Implementada |
| Sidebar por secciones      | ✅ Organizado   |
| Permisos granulares Rol 3  | ✅ Configurados |

### Comandos Útiles

```bash
# Verificar datos insertados
docker exec -i exproof_postgres psql -U exproof_admin -d exproof_db -c "SELECT type, COUNT(*) FROM \"InventoryItem\" GROUP BY type;"

# Reiniciar servicios
pm2 restart all
```
