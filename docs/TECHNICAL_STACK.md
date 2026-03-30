# Stack Tecnológico Detallado

## 1. Overview

Este documento describe en detalle cada tecnología seleccionada para el sistema ExProof, incluyendo versiones, justificación de elección y configuración.

### Stack Summary

| Layer | Technology | Version |
|-------|------------|---------|
| **Runtime** | Node.js | 24.x |
| **Language** | TypeScript | 5.x |
| **Backend** | Fastify | 5.x |
| **Database** | PostgreSQL | 16.x |
| **ORM** | Prisma | 6.x |
| **Frontend** | Next.js | 15.x |
| **Mobile** | Expo | SDK 52 |
| **Container** | Docker | Latest |
| **Proxy** | Nginx | Latest |

---

## 2. Backend: Node.js + Fastify

### 2.1 Node.js 24.x

**¿Por qué Node.js?**

| Factor | Node.js | Alternativas |
|--------|---------|--------------|
| **Unified Language** | TypeScript en todo | Python requiere切换 |
| **Ecosystem** | npm (largest registry) | pip, cargo, etc |
| **Performance** | V8 engine, async I/O | Python (slower) |
| **Team Experience** | ✅ Experiencia previa | - |
| **TypeScript** | Native support | Requires extra config |

**Configuración**

```json
// apps/api/package.json
{
  "engines": {
    "node": ">=24.0.0"
  }
}
```

### 2.2 Fastify 5.x

**¿Por qué Fastify sobre Express?**

| Feature | Fastify | Express |
|---------|---------|---------|
| **Performance** | ~2x faster | Baseline |
| **Schema Validation** | Built-in (JSON Schema) | External (joi) |
| **TypeScript** | First-class support | Types available |
| **Logging** | Pino (ultra fast) | Morgan |
| **Plugin System** | Encapsulation | Middleware |
| **Ecosystem** | Growing rapidly | Very large |

**Benchmarks (req/sec)**

```
Fastify:    ████████████████████████ 50,000+
Express:    ████████████████ 30,000
Koa:        █████████████ 25,000
NestJS:     ██████████ 15,000
```

**Plugins Principales**

```typescript
// apps/api/src/plugins/
plugins/
├── cors.ts         # @fastify/cors
├── jwt.ts         # @fastify/jwt
├── redis.ts       # @fastify/redis
├── rate-limit.ts  # @fastify/rate-limit
├── sensible.ts    # Error handling
└── swagger.ts     # @fastify/swagger
```

**Dependencias Backend**

```json
{
  "dependencies": {
    "fastify": "^5.0.0",
    "@fastify/cors": "^10.0.0",
    "@fastify/jwt": "^9.0.0",
    "@fastify/redis": "^7.0.0",
    "@fastify/rate-limit": "^10.0.0",
    "@fastify/swagger": "^9.0.0",
    "@fastify/swagger-ui": "^4.0.0",
    "@prisma/client": "^6.0.0",
    "zod": "^3.23.0",
    "bcryptjs": "^2.4.3",
    "pino": "^9.0.0"
  },
  "devDependencies": {
    "@types/node": "^22.0.0",
    "prisma": "^6.0.0",
    "tsx": "^4.0.0",
    "typescript": "^5.6.0"
  }
}
```

---

## 3. Base de Datos

### 3.1 PostgreSQL 16.x

**¿Por qué PostgreSQL?**

| Feature | PostgreSQL | MySQL | MongoDB |
|---------|------------|-------|---------|
| **ACID Compliance** | ✅ Full | ✅ Full | ❌ |
| **JSON Support** | ✅ Excellent | ⚠️ Limited | ✅ Native |
| **TypeScript ORM** | ✅ Prisma | ✅ Prisma | ⚠️ Mongoose |
| **Transactions** | ✅ Nested | ✅ | ❌ |
| **Team Experience** | ✅ | ⚠️ | ⚠️ |

**Extensiones a Instalar**

```sql
-- Extensions recomendadas para producción
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";      -- UUIDs
CREATE EXTENSION IF NOT EXISTS "pg_trgm";        -- Búsqueda difusa
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements"; -- Query optimization
```

### 3.2 Prisma 6.x

**¿Por qué Prisma?**

| Feature | Prisma | TypeORM | Sequelize |
|---------|--------|---------|-----------|
| **Type Safety** | ✅ Full | ⚠️ Partial | ⚠️ Partial |
| **Migration** | ✅ Intuitive | ⚠️ Complex | ⚠️ Complex |
| **Performance** | ✅ Excellent | ⚠️ Good | ⚠️ Good |
| **DX** | ✅ Excellent | ⚠️ OK | ⚠️ OK |
| **Raw SQL** | ✅ When needed | ⚠️ Complex | ⚠️ Complex |

**Flujo de Desarrollo con Prisma**

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  schema.prisma│────▶│ prisma generate│────▶│ TypeScript  │
│  (Data Model) │     │  (CLI)        │     │   Types      │
└──────────────┘     └──────────────┘     └──────────────┘
       │                                          │
       ▼                                          ▼
┌──────────────┐                          ┌──────────────┐
│prisma migrate│                          │  Prisma      │
│    dev       │─────────────────────────▶│  Client      │
│  (Creates DB)│                          │  (Queries)   │
└──────────────┘                          └──────────────┘
```

**Ejemplo de Schema**

```prisma
// apps/api/prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id            String    @id @default(uuid())
  email         String    @unique
  password      String
  firstName     String
  lastName      String
  roleId        String
  role          Role      @relation(fields: [roleId], references: [id])
  isActive      Boolean   @default(true)
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  lastLoginAt   DateTime?

  @@index([email])
  @@index([roleId])
}

model Role {
  id          String   @id @default(uuid())
  name        String   @unique
  level       Int      @unique  // 1 = Super Admin, 5 = Operador
  description String?
  permissions Json     // Array de permisos
  users       User[]

  @@index([level])
}
```

---

## 4. Frontend: Next.js 15

### 4.1 Next.js 15 (App Router)

**¿Por qué Next.js?**

| Feature | Next.js | Remix | Astro |
|---------|---------|-------|-------|
| **SSR/SSG** | ✅ Both | ✅ Both | ⚠️ SSG primary |
| **React Server Components** | ✅ Native | ⚠️ Partial | ⚠️ Islands |
| **API Routes** | ✅ Built-in | ❌ | ❌ |
| **Ecosystem** | ✅ Largest | ⚠️ Growing | ⚠️ New |
| **Vercel Deploy** | ✅ Optimized | ✅ Supported | ✅ Supported |

**Nuevas Features en Next.js 15**

```typescript
// Server Components (por defecto en App Router)
async function EmployeesPage() {
  // Fetch directo en servidor
  const employees = await db.employee.findMany();
  
  return <EmployeeList employees={employees} />;
}
```

**Estructura de Rutas**

```
apps/web/src/app/
├── (auth)/
│   ├── login/page.tsx
│   └── register/page.tsx
├── (dashboard)/
│   ├── layout.tsx           # Layout con sidebar
│   ├── page.tsx             # Dashboard principal
│   ├── employees/
│   │   ├── page.tsx          # Lista
│   │   ├── [id]/page.tsx     # Detalle
│   │   └── new/page.tsx      # Crear
│   ├── inventory/
│   ├── warehouse/
│   └── assets/
├── api/                      # API Routes (alternativa a Fastify)
└── layout.tsx                # Root layout
```

### 4.2 Tailwind CSS 4.x

**¿Por qué Tailwind?**

| Feature | Tailwind | CSS Modules | Styled Components |
|---------|----------|-------------|-------------------|
| **Performance** | ✅ Atomic CSS | ✅ | ⚠️ Runtime |
| **Consistency** | ✅ Design tokens | ⚠️ Manual | ⚠️ Manual |
| **Learning Curve** | ⚠️ Classes | ✅ CSS | ⚠️ JS-in-CSS |
| **Dark Mode** | ✅ Native | ⚠️ Manual | ⚠️ Manual |

**Configuración**

```typescript
// apps/web/tailwind.config.ts
import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: [
    "./src/**/*.{js,ts,jsx,tsx}",
    "../../packages/ui/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
```

### 4.3 shadcn/ui

**¿Por qué shadcn/ui?**

- Componentes accesibles y customizables
- No es una librería npm (copias el código)
- Usa Radix UI debajo
- TypeScript nativo
- Animaciones con Framer Motion

**Componentes Principales**

```bash
# Componentes instalados
npx shadcn@latest add button
npx shadcn@latest add input
npx shadcn@latest add card
npx shadcn@latest add table
npx shadcn@latest add dialog
npx shadcn@latest add select
npx shadcn@latest add form
npx shadcn@latest add badge
npx shadcn@latest add avatar
npx shadcn@latest add dropdown-menu
npx shadcn@latest add toast
```

### 4.4 State Management

**Zustand (Global State)**

```typescript
// apps/web/src/stores/auth.store.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (user: User, token: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      login: (user, token) => set({ user, token, isAuthenticated: true }),
      logout: () => set({ user: null, token: null, isAuthenticated: false }),
    }),
    { name: 'auth-storage' }
  )
);
```

**React Query (Server State)**

```typescript
// apps/web/src/hooks/useEmployees.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

export function useEmployees(filters?: EmployeeFilters) {
  return useQuery({
    queryKey: ['employees', filters],
    queryFn: () => api.get('/employees', { params: filters }),
  });
}

export function useCreateEmployee() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: CreateEmployeeDTO) => api.post('/employees', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
    },
  });
}
```

**Dependencias Frontend**

```json
{
  "dependencies": {
    "next": "^15.0.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "@tanstack/react-query": "^5.0.0",
    "zustand": "^5.0.0",
    "react-hook-form": "^7.53.0",
    "@hookform/resolvers": "^3.9.0",
    "zod": "^3.23.0",
    "tailwindcss": "^4.0.0",
    "tailwindcss-animate": "^1.0.0",
    "class-variance-authority": "^0.7.0",
    "clsx": "^2.1.0",
    "tailwind-merge": "^2.5.0",
    "@radix-ui/react-*": "latest",
    "lucide-react": "^0.400.0",
    "recharts": "^2.12.0"
  }
}
```

---

## 5. Mobile: Expo + Tamagui

### 5.1 Expo SDK 52

**¿Por qué Expo?**

| Feature | Expo | React Native CLI |
|---------|------|-----------------|
| **Setup** | ✅ 5 minutos | ⚠️ 30+ minutos |
| **Build** | ✅ Managed | ⚠️ Native setup |
| **Updates** | ✅ Over-the-air | ❌ Requires rebuild |
| **Native Modules** | ⚠️ Prebuild needed | ✅ Direct |
| **App Store** | ✅ EAS Build | ✅ Native |

**Configuración**

```json
// apps/mobile/app.json
{
  "expo": {
    "name": "ExProof",
    "slug": "exproof-app",
    "version": "1.0.0",
    "sdkVersion": "52.0.0",
    "platforms": ["ios", "android"],
    "extra": {
      "eas": {
        "projectId": "your-project-id"
      }
    }
  }
}
```

### 5.2 Tamagui 1.x

**¿Por qué Tamagui?**

| Feature | Tamagui | NativeWind | RN StyleSheet |
|---------|---------|------------|---------------|
| **Cross-platform** | ✅ Web + Native | ⚠️ RN only | ❌ RN only |
| **Performance** | ✅ Optimized | ⚠️ Good | ✅ Good |
| **Server Components** | ✅ Native | ❌ | ❌ |
| **Design System** | ✅ Built-in | ⚠️ Tailwind | ❌ |
| **Sharing** | ✅ Full | ⚠️ Classes only | ❌ |

**Componentes Compartidos**

```
packages/ui/
├── src/
│   ├── components/
│   │   ├── Button.tsx      # Tamagui - funciona en web y mobile
│   │   ├── Input.tsx
│   │   ├── Card.tsx
│   │   └── ...
│   └── index.ts
```

### 5.3 WatermelonDB

**¿Por qué WatermelonDB?**

| Feature | WatermelonDB | AsyncStorage | SQLite |
|---------|--------------|--------------|--------|
| **Offline-first** | ✅ Built-in | ⚠️ Manual | ⚠️ Manual |
| **Sync** | ✅ Native | ❌ | ❌ |
| **Performance** | ✅ Fast | ⚠️ OK | ✅ Fast |
| **React Native** | ✅ First-class | ✅ | ⚠️ Wrapper |
| **Schema** | ✅ Type-safe | ❌ | ⚠️ Manual |

**WatermelonDB Schema**

```typescript
// apps/mobile/src/db/schema.ts
import { appSchema, tableSchema } from '@nozbe/watermelondb';

export const schema = appSchema({
  version: 1,
  tables: [
    tableSchema({
      name: 'employees',
      columns: [
        { name: 'server_id', type: 'string', isIndexed: true },
        { name: 'name', type: 'string' },
        { name: 'email', type: 'string' },
        { name: 'department', type: 'string' },
        { name: 'status', type: 'string' },
        { name: 'synced_at', type: 'number', isOptional: true },
        { name: 'updated_at', type: 'number' },
      ],
    }),
  ],
});
```

### 5.4 Jotai (State Management)

```typescript
// apps/mobile/src/atoms/auth.atom.ts
import { atom } from 'jotai';

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
}

const userAtom = atom<User | null>(null);
const tokenAtom = atom<string | null>(null);
const isAuthenticatedAtom = atom((get) => get(tokenAtom) !== null);

// Derived atoms
const userRoleAtom = atom((get) => get(userAtom)?.role);
```

**Dependencias Mobile**

```json
{
  "dependencies": {
    "expo": "~52.0.0",
    "expo-router": "~4.0.0",
    "tamagui": "^1.100.0",
    "@tamagui/expo-plugin": "^1.100.0",
    "jotai": "^2.10.0",
    "@nozbe/watermelondb": "^0.27.0",
    "expo-secure-store": "~14.0.0",
    "expo-constants": "~17.0.0",
    "react-native-screens": "~4.0.0"
  }
}
```

---

## 6. Infraestructura

### 6.1 Docker

**¿Por qué Docker?**

- Aislamiento de servicios
- Consistencia entre entornos
- Fácil escalado
- Orquestación con Compose

**Dockerfiles por Servicio**

```dockerfile
# apps/api/Dockerfile
FROM node:24-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN corepack enable && corepack prepare pnpm@9 --activate
COPY . .
RUN pnpm install --frozen-lockfile --prod
RUN pnpm --filter api prisma generate

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/apps/api/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/api/prisma ./prisma
EXPOSE 3001
CMD ["node", "dist/index.js"]
```

### 6.2 Nginx

**Configuración de Proxy Reverso**

```nginx
#nginx/conf.d/api.exprooftecmx.tech.conf
server {
    listen 80;
    server_name api.exprooftecmx.tech;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.exprooftecmx.tech;

    # SSL
    ssl_certificate /opt/exproof/ssl/fullchain.pem;
    ssl_certificate_key /opt/exproof/ssl/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256;

    # Proxy
    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Rate limiting
    limit_req zone=api burst=20 nodelay;
}

# Rate limit zones
limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
```

### 6.3 Redis

**¿Por qué Redis?**

| Uso | Beneficio |
|-----|-----------|
| **Refresh Tokens** | Invalidación rápida de sesiones |
| **Session Cache** | Reducción de queries a PostgreSQL |
| **Rate Limiting** | Contadores distribuidos |
| **Pub/Sub** | Notificaciones en tiempo real (futuro) |

**Configuración**

```yaml
# docker-compose.yml
redis:
  image: redis:7-alpine
  command: redis-server --maxmemory 256mb --maxmemory-policy allkeys-lru
  volumes:
    - redis_data:/data
```

---

## 7. Monorepo: Turborepo + pnpm

### 7.1 pnpm Workspaces

```json
// package.json (root)
{
  "name": "exproof-system",
  "private": true,
  "workspaces": [
    "apps/*",
    "packages/*"
  ],
  "scripts": {
    "dev": "turbo dev",
    "build": "turbo build",
    "lint": "turbo lint",
    "test": "turbo test"
  }
}
```

### 7.2 Turborepo

```json
// turbo.json
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": [".next/**", "!.next/cache/**", "dist/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "lint": {},
    "test": {
      "dependsOn": ["build"]
    }
  }
}
```

**Pipeline de Build**

```
┌─────────────────────────────────────────────────────────┐
│                    TURBO PIPELINE                        │
│                                                          │
│  ┌──────────────────────────────────────────────────┐  │
│  │  packages/types ──────► packages/schemas ────────▶│  │
│  │       │                      │                    │  │
│  │       ▼                      ▼                    │  │
│  │  packages/ui ◀──── packages/auth ◀─────────────▶ │  │
│  │       │                      │                    │  │
│  │       ▼                      ▼                    │  │
│  │  ┌──────────┐         ┌──────────┐               │  │
│  │  │  web     │         │   api    │               │  │
│  │  │ (Next.js)│         │ (Fastify)│               │  │
│  │  └──────────┘         └──────────┘               │  │
│  │       │                      │                    │  │
│  │       └──────────┬───────────┘                    │  │
│  │                  ▼                                 │  │
│  │           ┌──────────┐                             │  │
│  │           │  mobile  │                             │  │
│  │           │  (Expo)  │                             │  │
│  │           └──────────┘                             │  │
│  └──────────────────────────────────────────────────┘  │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

---

## 8. Versionado de Dependencias

### 8.1 Semver Strategy

| Tipo | Ejemplo | Cuándo Usar |
|------|---------|-------------|
| **Major** | `^5.0.0` | Breaking changes |
| **Minor** | `~5.1.0` | New features (backwards compatible) |
| **Patch** | `5.1.4` | Bug fixes only |

### 8.2 Dependencias Bloqueadas

```json
{
  "dependencies": {
    "fastify": "^5.0.0",      // Latest 5.x
    "next": "~15.0.0",        // Latest 15.x.y
    "prisma": "6.0.0",         // Exact version
    "typescript": "^5.6.0"     // Latest 5.x
  }
}
```

---

## 9. Herramientas de Desarrollo

### 9.1 ESLint + Prettier

```json
// .eslintrc.js
module.exports = {
  extends: [
    'next/core-web-vitals',
    'turbo',
    'prettier',
  ],
  rules: {
    '@typescript-eslint/no-unused-vars': 'warn',
  },
};
```

```json
// .prettierrc
{
  "semi": true,
  "singleQuote": true,
  "tabWidth": 2,
  "trailingComma": "es5",
  "printWidth": 100
}
```

### 9.2 Husky + lint-staged

```json
// package.json
{
  "husky": {
    "hooks": {
      "pre-commit": "lint-staged"
    }
  },
  "lint-staged": {
    "*.{ts,tsx}": ["eslint --fix", "prettier --write"],
    "*.{json,md}": ["prettier --write"]
  }
}
```

---

## 10. Testing

### 10.1 Stack de Testing

| Layer | Tool | Propósito |
|-------|------|-----------|
| **Unit** | Vitest | Tests rápidos para funciones |
| **Integration** | Vitest + Supertest | Tests de API |
| **E2E** | Playwright | Tests de navegador |
| **Mobile** | Detox | Tests de app nativa |

### 10.2 Configuración

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vitest-tsconfig-paths';

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    coverage: {
      reporter: ['text', 'json', 'html'],
    },
  },
});
```

---

## 11. Dependencias Completas

### 11.1 Root package.json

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
    "db:studio": "pnpm --filter api prisma studio",
    "docker:up": "docker-compose up -d",
    "docker:down": "docker-compose down",
    "docker:logs": "docker-compose logs -f"
  },
  "devDependencies": {
    "@types/node": "^22.0.0",
    "turbo": "^2.0.0",
    "typescript": "^5.6.0",
    "vitest": "^2.0.0"
  }
}
```

---

## 12. Compatibilidad de Versiones

### Tabla de Compatibilidad

| Package | Version | Node | Notes |
|---------|---------|------|-------|
| Node.js | 24.x | - | LTS recommended |
| pnpm | 9.x | 24.x | Corepack enabled |
| TypeScript | 5.6.x | 24.x | Strict mode |
| Fastify | 5.x | 24.x | Latest stable |
| Next.js | 15.x | 24.x | React 19 |
| Prisma | 6.x | 24.x | PostgreSQL 16 |
| Expo | SDK 52 | 24.x | RN 0.76 |
| Docker | Latest | - | Compose v2 |
