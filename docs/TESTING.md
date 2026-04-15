# Tests de ExProof System

## Resumen de Tests

### Tests Existentes

| Módulo        | Tipo        | Archivo                                            | Tests  |
| ------------- | ----------- | -------------------------------------------------- | ------ |
| Auth          | Schema      | `apps/api/src/__tests__/auth-schemas.test.ts`      | 22     |
| Auth Store    | Unit        | `apps/web/src/__tests__/auth-store.test.ts`        | 14     |
| UI Components | Unit        | `apps/web/src/__tests__/ui-components.test.tsx`    | 18     |
| **Warehouse** | **Schema**  | `apps/api/src/__tests__/warehouse-schemas.test.ts` | **26** |
| **Warehouse** | **RBAC**    | `apps/api/src/__tests__/warehouse-rbac.test.ts`    | **27** |
| **Warehouse** | **Utils**   | `apps/web/src/__tests__/warehouse-utils.test.ts`   | **29** |
| **Warehouse** | **UI**      | `apps/web/src/__tests__/warehouse-ui.test.ts`      | **26** |
| Warehouse     | Integration | `test/almacenes/backend/almacen.api.test.ts`       | 24     |
| Warehouse     | Integration | `test/almacenes/backend/transfers.api.test.ts`     | 27     |

### Total de Tests

- **API**: 75 tests pasando ✅
- **Web**: 87 tests pasando ✅
- **Integración**: 51 tests (requieren servidor) ⏸️
- **Total**: 213 tests

---

## Nuevos Tests Creados

### 1. Tests de Schemas de Warehouse (`warehouse-schemas.test.ts`)

Tests de validación Zod para:

- Warehouse Location Schema (5 tests)
- Warehouse Aisle Schema (3 tests)
- Warehouse Rack Schema (2 tests)
- Warehouse Row Schema (1 test)
- Warehouse Container Schema (2 tests)
- Item Stock Schema (5 tests)
- Transfer Stock Schema (7 tests)
- Code Generation Logic (1 test)

**Total: 26 tests**

### 2. Tests de RBAC de Warehouse (`warehouse-rbac.test.ts`)

Tests de permisos para:

- hasPermission (3 tests)
- hasAllPermissions (3 tests)
- hasAnyPermission (2 tests)
- getMissingPermissions (3 tests)
- canPerformOperation (2 tests)
- canManageUser (5 tests)
- checkFeatureAccess (6 tests)
- Role Levels (3 tests)

**Total: 27 tests**

### 3. Tests de Utilidades de Warehouse (`warehouse-utils.test.ts`)

Tests de funciones auxiliares:

- getLocationPath (3 tests)
- getFullCode (2 tests)
- countTotalChildren (2 tests)
- isCodeUnique (3 tests)
- generateSuggestedCode (3 tests)
- findContainerByBarcode (3 tests)
- formatQuantity (3 tests)
- isLowStock (5 tests)
- calculateOccupancyPercentage (5 tests)

**Total: 29 tests**

### 4. Tests de UI de Warehouse (`warehouse-ui.test.ts`)

Tests de componentes y funciones de UI:

- buildLocationTree (3 tests)
- filterTreeItems (6 tests)
- validateLocationForm (6 tests)
- getLocationIcon (2 tests)
- getLocationColor (2 tests)
- toggleNodeExpansion (3 tests)
- getBreadcrumbPath (4 tests)

**Total: 26 tests**

### 5. Tests de Integración de Transferencias (`transfers.api.test.ts`)

Tests de integración para:

- SETUP: Crear estructura (5 tests)
- Items y Asignación de Ubicaciones (4 tests)
- Transferencias entre Contenedores (4 tests)
- Items sin Ubicación (2 tests)
- Todas las Ubicaciones (1 test)
- Estadísticas de Almacén (1 test)
- CLEANUP: Eliminar datos de prueba (4 tests)

**Total: 27 tests**

---

## Comandos para Ejecutar Tests

```bash
# Ejecutar todos los tests
pnpm test

# Tests específicos de API
cd apps/api && pnpm test

# Tests específicos de Web
cd apps/web && pnpm test

# Tests de integración (requiere servidor)
npx vitest run test/almacenes/backend/almacen.api.test.ts
npx vitest run test/almacenes/backend/transfers.api.test.ts

# Tests con cobertura
npx vitest run --coverage
```

---

## Cobertura de Tests por Módulo

| Módulo        | Schemas | RBAC  | Utils | UI    | Integration | Total   |
| ------------- | ------- | ----- | ----- | ----- | ----------- | ------- |
| Auth          | ✅ 22   | -     | -     | -     | -           | 22      |
| Warehouse     | ✅ 26   | ✅ 27 | ✅ 29 | ✅ 26 | ✅ 51       | **159** |
| UI Components | -       | -     | -     | ✅ 18 | -           | 18      |

---

## Tests Recomendados para el Futuro

1. **Tests de Movimientos de Inventario**
   - Entradas, salidas, ajustes
   - Cálculo de stock
   - Alertas de stock mínimo

2. **Tests de Reportes**
   - Generación de CSV
   - Estadísticas
   - Exportación de datos

3. **Tests de Búsqueda y Filtros**
   - Búsqueda por código
   - Filtros por ubicación
   - Paginación

4. **Tests de Notificaciones**
   - Toast notifications
   - Alertas de error
   - Confirmaciones

5. **Tests de Performance**
   - Carga de grandes volúmenes
   - Optimización de queries
   - Cache
