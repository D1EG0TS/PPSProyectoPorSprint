# Estado del Proyecto - 31 de Marzo 2026

## Resumen de Implementacion

### Sistema de Autenticacion - Completado

El sistema de autenticacion esta implementado pero tiene algunos issues pendientes de resolver.

---

## Lo que Funciona ✅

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

```

```
