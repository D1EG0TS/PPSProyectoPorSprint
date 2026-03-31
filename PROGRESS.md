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

## Issues Pendientes ❌

### 1. NetworkError en el Navegador

**Problema:** Error de CORS o cookies cuando el frontend intenta comunicarse con la API.

**Sintomas:**

- Login desde el navegador retorna "NetworkError when attempting to fetch resource"
- El preflight OPTIONS pasa (204)
- La peticion POST falla

**Investigacion:**

- API responde correctamente via curl
- Login funciona (200)
- El problema parece estar en como el navegador envia las cookies o maneja CORS

### 2. Modulo tsx corrupto

**Problema:** Al reiniciar el servidor de API aparece error de modulo no encontrado.

**Solucion temporal:** Reinstalar dependencias con `pnpm install`

---

## Configuracion Actual

### API (`apps/api/`)

- Puerto: 3001
- CORS: Patrones regex para localhost, 127.0.0.1, 10.0.2.2, 192.168.1.x, 172.17-19.x
- Base de datos: PostgreSQL Docker (localhost:5432)
- Cookies: HttpOnly con sameSite=strict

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
