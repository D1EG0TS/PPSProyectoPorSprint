# ExProof System - Guía de Configuración para Desarrolladores

## Requisitos Previos

| Requisito      | Versión Mínima | Notas                           |
| -------------- | -------------- | ------------------------------- |
| Node.js        | >=24.0.0       | Preferiblemente 24.x LTS        |
| pnpm           | >=9.0.0        | Gestor de paquetes del monorepo |
| Docker         | Latest         | Para PostgreSQL y Redis         |
| Docker Compose | Latest         | Orquestación de servicios       |

### Instalación de Node.js 24

```bash
# Usando nvm (recomendado)
nvm install 24
nvm use 24

# O descarga directa desde nodejs.org
```

### Instalación de pnpm

```bash
npm install -g pnpm@latest
```

---

## 1. Clonar el Repositorio

```bash
git clone https://github.com/D1EG0TS/exproof-system.git
cd exproof-system
```

---

## 2. Instalación de Dependencias

```bash
# Instalar todas las dependencias del monorepo
pnpm install
```

---

## 3. Configuración de Variables de Entorno

```bash
# Copiar el archivo de ejemplo
cp .env.example .env

# Editar el archivo .env con tus valores
nano .env
```

### Archivo `.env` completo:

```env
# Database
DATABASE_URL="postgresql://exproof_admin:exproof_dev_password@localhost:5432/exproof_db"

# JWT - IMPORTANTE: Genera tu propia clave en producción
JWT_SECRET="lPCPUsMS3cpBpoaTO3qkKNRjR/bUUbP8ej0bIhpPBYwGjIcOIalP1/tjgLxPEGGErig+QXvPInF/PQOfcEtC3w=="
JWT_ACCESS_EXPIRES="15m"
JWT_REFRESH_EXPIRES="7d"

# Redis
REDIS_URL="redis://localhost:6379"

# API
API_PORT=3001
NODE_ENV="development"

# URLs
API_URL="http://localhost:3001"
WEB_URL="http://localhost:3000"
FRONTEND_URL="http://localhost:3000"
APP_URL="http://localhost:3000"

# CORS
ALLOWED_ORIGINS="http://localhost:3000,http://localhost:3002"

# Email (Resend) - Opcional en desarrollo
RESEND_API_KEY="re_tu_api_key_aqui"
EMAIL_FROM="ExProof <noreply@exprooftecmx.tech>"

# Log
LOG_LEVEL="info"
```

### Generar JWT Secret (producción):

```bash
openssl rand -hex 64
```

---

## 4. Iniciar Servicios Docker

```bash
# Iniciar PostgreSQL y Redis
docker compose up -d

# Verificar que están corriendo
docker ps
```

**Servicios iniciados:**

- PostgreSQL: `localhost:5432`
- Redis: `localhost:6379`

---

## 5. Configurar Base de Datos

```bash
# Generar Prisma Client
pnpm db:generate

# Ejecutar migraciones
pnpm db:migrate

# (Opcional) Poblar con datos iniciales
pnpm db:seed
```

---

## 6. Iniciar Servicios de Desarrollo

### Opción A: Iniciar todos los servicios

```bash
# Desde la raíz del proyecto
pnpm dev
```

Esto inicia:

- API (Fastify): `http://localhost:3001`
- Web (Next.js): `http://localhost:3000`
- Todos los paquetes en modo watch

### Opción B: Iniciar solo la API

```bash
pnpm dev:api
```

### Opción C: Iniciar solo el Frontend

```bash
pnpm dev:web
```

---

## 7. Verificar que Todo Funciona

### Health Check API

```bash
curl http://localhost:3001/health
```

### Probar Login

```bash
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@exprooftecmx.tech","password":"Admin123!"}'
```

### Acceder al Frontend

Abre en tu navegador: `http://localhost:3000`

---

## 8. Testing

```bash
# Todos los tests
pnpm test

# Solo API
pnpm --filter @exproof/api test

# Solo Web
pnpm --filter @exproof/web test

# Con coverage
pnpm test --coverage
```

---

## 9. Comandos Útiles

### Base de datos

```bash
pnpm db:generate    # Regenerar Prisma Client
pnpm db:migrate     # Nueva migración
pnpm db:push        # Push schema a DB (dev)
pnpm db:studio      # Abrir Prisma Studio
pnpm db:seed        # Ejecutar seed
```

### Docker

```bash
docker compose up -d      # Iniciar
docker compose down       # Detener
docker compose logs -f    # Ver logs
docker compose restart   # Reiniciar
```

### Limpieza

```bash
pnpm clean                # Limpiar build artifacts
```

---

## 10. Estructura del Proyecto

```
exproof-system/
├── apps/
│   ├── api/              # Backend Fastify (puerto 3001)
│   ├── web/              # Frontend Next.js (puerto 3000)
│   └── mobile/           # App móvil Expo (puerto 3002)
├── packages/
│   ├── auth/             # Lógica de autenticación
│   ├── db/               # Prisma client
│   ├── email/            # Servicio de email
│   ├── schemas/          # Schemas Zod
│   ├── types/            # Tipos TypeScript
│   └── ui/               # Componentes UI
├── docker/               # Dockerfiles
├── scripts/              # Scripts de utilidad
└── docs/                 # Documentación
```

---

## 11. Problemas Comunes

### "EADDRINUSE: address already in use"

```bash
# Encontrar proceso usando el puerto
lsof -i :3001

# Matar proceso
kill -9 <PID>

# O usar un puerto diferente en .env
```

### "Cannot find module"

```bash
# Reinstallar dependencias
rm -rf node_modules
pnpm install
```

### Error de conexión a PostgreSQL

```bash
# Verificar que Docker esté corriendo
docker ps

# Ver logs de PostgreSQL
docker logs exproof_postgres

# Verificar credenciales en .env
```

### Error de CORS en navegador

El proyecto ya incluye un middleware en `apps/web/src/middleware.ts` que maneja esto automáticamente.

---

## 12. Notas para Producción

1. **JWT_SECRET**: Genera una nueva clave con `openssl rand -hex 64`
2. **RESEND_API_KEY**: Configura tu dominio verificado en Resend
3. **ALLOWED_ORIGINS**: Cambia por tu dominio de producción
4. **NODE_ENV**: Cambia a "production"
5. **Cookies**: Cambia `sameSite` de "lax" a "strict" en `apps/api/src/app.ts`

---

## 13. Recursos Adicionales

- [Documentación del Proyecto](./docs/README.md)
- [Arquitectura](./docs/ARCHITECTURE.md)
- [Stack Tecnológico](./docs/TECHNICAL_STACK.md)
- [Esquema de Base de Datos](./docs/DATABASE_SCHEMA.md)
- [Sistema de Autenticación](./docs/AUTHENTICATION.md)
- [Configuración CORS](./docs/CORS.md)

---

**Última actualización:** 06-Abril-2026
