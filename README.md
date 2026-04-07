# exproof-system

Sistema de gestión empresarial para Tecnología Electromecánica y Exproof

## Servicios

| Servicio   | Puerto | Tecnología  |
| ---------- | ------ | ----------- |
| Web        | 3000   | Next.js 15  |
| API        | 3001   | Fastify     |
| PostgreSQL | 5432   | Postgres 16 |
| Redis      | 6379   | Redis 7     |

## Inicio Rápido

### Requisitos

- Node.js >= 24.0.0
- pnpm >= 9.0.0
- Docker y Docker Compose

### Instalación de Node.js 24

```bash
# Instalar nvm (si no está instalado)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash

# Cerrar y reabrir terminal, luego:
nvm install 24
nvm use 24
```

### Iniciar servicios con PM2

```bash
# Instalar dependencias
pnpm install

# Iniciar todos los servicios
pm2 start ecosystem.config.js

# Guardar estado para reinicio automático
pm2 save

# Ver estado
pm2 status

# Ver logs
pm2 logs
```

### Inicio manual (desarrollo)

```bash
# Iniciar servicios Docker
docker compose up -d

# Iniciar API y Web
pnpm dev
```

## Configuración de PM2

El archivo `ecosystem.config.js` administra los siguientes servicios:

- **exproof-postgres**: Contenedor Docker de PostgreSQL
- **exproof-redis**: Contenedor Docker de Redis
- **exproof-api**: Servidor API Fastify
- **exproof-web**: Aplicación Next.js

PM2 está configurado para:

- Reiniciar automáticamente servicios que fallen (max 10 restart)
- Iniciar automáticamente tras reiniciar el sistema (systemd)
- Mantener los servicios activos constantemente

## Comandos útiles

```bash
# Reiniciar todos los servicios
pm2 restart all

# Detener todos los servicios
pm2 stop all

# Eliminar todos los servicios
pm2 delete all

# Monitorear en tiempo real
pm2 monit
```

## Variables de entorno

Crear archivo `.env` en la raíz del proyecto:

```env
DATABASE_URL=postgresql://exproof_admin:tu_password@localhost:5432/exproof_db
REDIS_URL=redis://localhost:6379
JWT_SECRET=tu_jwt_secret
RESEND_API_KEY=tu_api_key_de_resend
EMAIL_FROM=ExProof <noreply@tu-dominio.com>
APP_URL=http://localhost:3000
```

## Registro de usuarios

El sistema permite registro de usuarios con correo empresarial. El mensaje de error y texto de ayuda en la página de registro está configurado para mostrar "Solo se permite el registro con correo empresarial" en lugar de mencionar un dominio específico.

## Estructura del proyecto

```
exproof-system/
├── apps/
│   ├── api/          # Servidor Fastify
│   └── web/          # Aplicación Next.js
├── packages/
│   ├── auth/         # Autenticación
│   ├── db/           # Prisma/Database
│   ├── email/       # Emails (Resend)
│   ├── schemas/     # Schemas Zod
│   ├── types/       # Tipos TypeScript
│   └── ui/          # Componentes UI
├── docker/           # Dockerfiles
├── scripts/          # Scripts auxiliares
└── ecosystem.config.js # Configuración PM2
```

## Tech Stack

- **Frontend**: Next.js 15, React 19, TailwindCSS
- **Backend**: Fastify, Prisma
- **Database**: PostgreSQL
- **Cache**: Redis
- **Monorepo**: pnpm workspaces, turbo
- **PM2**: Process Manager
