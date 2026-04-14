# Estrategia de Testing - ExProof System

## Overview

Este documento describe la estrategia de testing implementada para el proyecto ExProof System. La estrategia sigue los principios de **Testing Pyramid** con énfasis en tests unitarios y de integración.

## Estructura de Tests

```
exproof-system/
├── apps/
│   ├── api/
│   │   └── src/__tests__/
│   │       ├── modules/          # Tests de módulos (unitarios)
│   │       │   ├── auth.test.ts
│   │       │   ├── inventory.test.ts
│   │       │   └── users.test.ts
│   │       ├── integration/       # Tests de integración
│   │       │   └── api.test.ts
│   │       └── utils/            # Tests de utilidades
│   │           └── utils.test.ts
│   └── web/
│       └── src/__tests__/
│           ├── components/       # Tests de componentes
│           │   └── components.test.tsx
│           ├── hooks/           # Tests de hooks
│           ├── stores/          # Tests de stores
│           └── setup.ts         # Configuración de test
```

## Tipos de Tests

### 1. Tests Unitarios

**Propósito:** Validar funciones y componentes de manera aislada.

**Archivos:**

- `auth.test.ts` - Schemas y tokens JWT
- `inventory.test.ts` - Schemas de inventario
- `users.test.ts` - Schemas de usuarios y roles
- `utils.test.ts` - Utilidades de passwords, cookies, TOTP

**Tecnologías:**

- Vitest
- Zod (validación de schemas)

**Ejecución:**

```bash
pnpm --filter @exproof/api test
```

### 2. Tests de Integración

**Propósito:** Validar la interacción entre componentes y endpoints.

**Archivos:**

- `api.test.ts` - Endpoints de la API

**Cobertura:**

- Health check
- Autenticación (login, logout, refresh)
- Gestión de inventario
- Middleware de autenticación
- Manejo de errores

**Ejecución:**

```bash
pnpm --filter @exproof/api test
```

### 3. Tests de Componentes (Web)

**Propósito:** Validar componentes de React y lógica del frontend.

**Archivos:**

- `components.test.tsx` - Componentes UI, stores, routing

**Tecnologías:**

- Vitest
- React Testing Library
- JSDOM

**Ejecución:**

```bash
pnpm --filter @exproof/web test
```

## Cobertura de Tests

### Módulos con Tests

| Módulo                           | Tipo        | Estado |
| -------------------------------- | ----------- | ------ |
| Auth (JWT, Passwords)            | Unitario    | ✅     |
| Inventory (Schemas, Controllers) | Unitario    | ✅     |
| Users & Roles                    | Unitario    | ✅     |
| Utilities                        | Unitario    | ✅     |
| API Endpoints                    | Integración | ✅     |
| Web Components                   | Componente  | ✅     |

### Schemas Cubiertos

- Login, Register, Register Request, Register Verify
- Password Reset, Email Verification, 2FA
- Inventory Item, Movement, Category, Warehouse, Adjustment
- User CRUD, Role CRUD, Permissions
- Query parameters (pagination, filters)

## Configuración

### API (vitest.config.ts)

```typescript
{
  test: {
    globals: true,
    environment: "node",
    include: ["src/**/*.test.ts"],
  }
}
```

### Web (vitest.config.ts)

```typescript
{
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/__tests__/setup.ts"],
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
  }
}
```

## Ejecutar Tests

```bash
# Todos los tests
pnpm test

# Solo API
pnpm --filter @exproof/api test

# Solo Web
pnpm --filter @exproof/web test

# Con coverage
pnpm test --coverage

# Watch mode
pnpm --filter @exproof/api test:watch
```

## Mejores Prácticas

1. **Nomenclatura:** `nombre.test.ts` o `nombre.test.tsx`
2. **Estructura:** Use `describe` para agrupar tests relacionados
3. **Documentación:** Cada archivo incluye header con descripción del módulo
4. **Aislamiento:** Use mocks para dependencias externas (Prisma, Redis)
5. **Coverage:** Mantenga coverage > 70% en módulos críticos

## Métricas Objetivo

- **Unit Tests:** > 50 tests
- **Integration Tests:** > 20 tests
- **Coverage:** > 70% en módulos de negocio
- **Execution Time:** < 30 segundos

## Próximos Pasos

1. Agregar tests de controllers con mocks de Prisma
2. Agregar tests E2E con Playwright
3. Configurar CI/CD para ejecutar tests automáticamente
4. Agregar tests de rendimiento con k6
