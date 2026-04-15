# Progreso de Implementación - feature-almacenes

## Objetivo

Desarrollar el módulo de almacén para administrar y gestionar ubicación de materiales, EPP y herramientas.

## Estructura Jerárquica de Ubicaciones

- Almacén → Pasillo → Rack → Fila → Contenedor
- GPS interno: coordenadas X, Y, Z por nivel
- Código de barras: solo en Contenedor
- Stock manual por contenedor
- Tipos de items: Materiales, Herramientas, EPP, Equipo de Medición, Activos IT

## Accesos por Rol

- Roles 1, 2, 3 tienen acceso completo al módulo Almacén
- Permisos: warehouse:read, warehouse:create, warehouse:update, warehouse:transfer

---

## Historial de Commits

| Fecha      | Commit                                 | Descripción                                                |
| ---------- | -------------------------------------- | ---------------------------------------------------------- |
| 2026-04-10 | -                                      | Inicio de branch desde feature-inventario                  |
| 2026-04-10 | feat: add warehouse location models    | Modelos Prisma para jerarquía de ubicaciones               |
| 2026-04-10 | feat: add warehouse CRUD API           | Controladores y rutas API                                  |
| 2026-04-10 | feat: add warehouse API functions      | Funciones frontend en api.ts                               |
| 2026-04-10 | feat: add warehouse locations page     | Página CRUD con árbol jerárquico                           |
| 2026-04-10 | feat: add warehouse transfers page     | Página de transferencias entre contenedores                |
| 2026-04-11 | feat: add location assignment to items | Sistema de asignación de ubicaciones a items de inventario |
| 2026-04-15 | fix: middleware DELETE Content-Type    | Fix error 400 en DELETE requests                           |

---

## Fix - 15-Abril-2026 - Error 400 en DELETE

### Problema

Error `"Body cannot be empty when content-type is set to 'application/json'"` al intentar eliminar ubicaciones de almacén.

### Causa

1. Middleware de Next.js enviaba `Content-Type: application/json` en requests DELETE sin body
2. Fastify 5 rechaza requests DELETE con Content-Type pero sin body

### Solución

**1. Middleware (`apps/web/src/middleware.ts`):**

```typescript
// Para DELETE sin body, no enviar Content-Type (evita error 400 en Fastify)
const requestContentType =
  request.method === "DELETE" && !body ? undefined : contentType;
```

**2. Rutas API (`apps/api/src/modules/inventory/routes.ts`):**

```typescript
schema: {
  body: z.object({}).optional(),
},
```

**3. Frontend (`warehouse/locations/page.tsx`):**

- Mensajes de error descriptivos
- Diálogo de confirmación para eliminación con hijos y con stock

---

## Fix - 15-Abril-2026 - Permisos específicos de Warehouse

### Problema

Las rutas de warehouse usaban permisos `inventory:*` en lugar de permisos `warehouse:*`.

### Solución

Cambiados todos los permisos en `apps/api/src/modules/inventory/routes.ts`:

- `warehouse-locations`: `warehouse:read/create/update/delete`
- `warehouse-aisles`: `warehouse:read/create/update/delete`
- `warehouse-racks`: `warehouse:read/create/update/delete`
- `warehouse-rows`: `warehouse:read/create/update/delete`
- `warehouse-containers`: `warehouse:read/create/update/delete`
- `item-stocks/transfer`: `warehouse:transfer`

### Permisos por Rol (actualizados)

| Rol                 | warehouse:read | warehouse:create | warehouse:update | warehouse:delete | warehouse:transfer |
| ------------------- | :------------: | :--------------: | :--------------: | :--------------: | :----------------: |
| Super Administrador |       ✅       |        ✅        |        ✅        |        ✅        |         ✅         |
| Administrador       |       ✅       |        ✅        |        ✅        |        ✅        |         ✅         |
| Moderador           |       ✅       |        ✅        |        ✅        |        ❌        |         ✅         |
| Personal Operativo  |       ✅       |        ❌        |        ❌        |        ❌        |         ❌         |
| Auditor             |       ✅       |        ❌        |        ❌        |        ❌        |         ❌         |

---

## Feature - Cambio de Rol de Usuario (15-Abril-2026)

### Descripción

Permite cambiar el rol de un usuario desde la página de permisos.

### Ubicación

`/users/permissions/{userId}`

### Archivos Modificados

| Archivo                                        | Cambio                          |
| ---------------------------------------------- | ------------------------------- |
| `apps/web/.../users/permissions/[id]/page.tsx` | Selector de rol + botón cambiar |
| `apps/api/.../users/controller.ts`             | Agregado `roleId` en response   |

### Validaciones

- Solo roles 1 y 2 pueden cambiar roles
- No se puede asignar rol de nivel superior

---

## Fix - 15-Abril-2026 (Tarde) - Schema de DELETE en Fastify 5

### Problema

Error 400: `"body/ Invalid input: expected object, received null"`

### Solución

Cambiado schema de body a response en 5 rutas DELETE:

```typescript
schema: {
  response: {
    200: z.any(),
  },
},
```

### Estado de Servicios - 15-Abril-2026 (Final)

| Servicio   | Estado     | Puerto | URL                   |
| ---------- | ---------- | ------ | --------------------- |
| PostgreSQL | ✅ Running | 5432   | localhost:5432        |
| Redis      | ✅ Running | 6379   | localhost:6379        |
| API        | ✅ Running | 3001   | http://localhost:3001 |
| Web        | ✅ Running | 3000   | http://localhost:3000 |

### Modelos Prisma

- `WarehouseLocation` (Almacén)
- `WarehouseAisle` (Pasillo)
- `WarehouseRack` (Rack)
- `WarehouseRow` (Fila)
- `WarehouseContainer` (Contenedor con código único)
- `ItemLocationStock` (Stock por ubicación)

### API Backend

- CRUD Locations, Aisles, Racks, Rows, Containers
- Transferencias entre contenedores
- Funcionalidad completa

### Frontend

- `/warehouse/locations` - CRUD ubicaciones con árbol
- `/warehouse/transfers` - Transferencias entre contenedores

---

## Implementación - Fase 2: Asignación de Ubicaciones a Items ✅

### Cambios en el Modelo de Datos

1. **Eliminado de InventoryItem:**
   - `warehouseId` (campo antiguo sin uso)
   - `location` (campo antiguo sin uso)

2. **Agregado en ItemLocationStock:**
   - `isPrimary: Boolean` - para identificar ubicación principal

### Nuevos Endpoints API

| Método | Endpoint                                  | Descripción                               |
| ------ | ----------------------------------------- | ----------------------------------------- |
| GET    | `/inventory/all-locations`                | Obtener todas las ubicaciones disponibles |
| GET    | `/inventory/items/:id/locations`          | Listar ubicaciones de un item             |
| POST   | `/inventory/items/:id/locations`          | Asignar ubicación a item                  |
| PUT    | `/inventory/items/:id/locations/:stockId` | Actualizar ubicación (marcar principal)   |
| DELETE | `/inventory/items/:id/locations/:stockId` | Eliminar ubicación                        |

### Funciones Frontend (api.ts)

- `getAllLocations(token)` - Obtener todas las ubicaciones
- `getItemLocations(itemId, token)` - Listar ubicaciones del item
- `assignItemLocation(itemId, data, token)` - Asignar ubicación
- `updateItemLocation(itemId, stockId, data, token)` - Actualizar ubicación
- `removeItemLocation(itemId, stockId, token)` - Eliminar ubicación

### Componente LocationSelector

- Componente reutilizable en `/components/ui/location-selector.tsx`
- Muestra lista de ubicaciones del item
- Permite agregar nuevas ubicaciones (Almacén/Pasillo/Rack/Fila/Contenedor)
- Opción de marcar ubicación como "principal"
- Botón para eliminar ubicaciones

### Páginas Modificadas (integrado LocationSelector)

- `/inventory/materials/[id]/page.tsx`
- `/inventory/tools/[id]/page.tsx`
- `/inventory/epp/[id]/page.tsx`
- `/inventory/it/[id]/page.tsx`
- `/inventory/measurement/[id]/page.tsx`

---

## Reglas de Negocio Implementadas

1. **Stock se maneja por movimientos**: Las ubicaciones se asignan solo en edición, NO en creación de items. El stock se modifica mediante movimientos (entradas, salidas, transferencias, ajustes).

2. **Ubicaciones múltiples**: Un item puede estar en múltiples ubicaciones (contenedores/filas/racks/pasillos/almacenes).

3. **Ubicación principal**: Se puede marcar una ubicación como "principal" (`isPrimary: true`). Solo una ubicación puede ser principal por item.

4. **Flexible**: No todos los items están en un contenedor - pueden estar solo en una fila de rack, o simplemente tener una ubicación asignada.

---

## Archivos Creados/Modificados

### Prisma

- `apps/api/prisma/schema.prisma` - Modelos warehouse + isPrimary

### API Backend

- `apps/api/src/modules/inventory/controller.ts` - Nuevos handlers
- `apps/api/src/modules/inventory/routes.ts` - Nuevas rutas

### Frontend

- `apps/web/src/lib/api.ts` - Funciones API
- `apps/web/src/components/ui/location-selector.tsx` (nuevo)
- `apps/web/src/app/(dashboard)/warehouse/locations/page.tsx` (nuevo)
- `apps/web/src/app/(dashboard)/warehouse/transfers/page.tsx` (nuevo)
- Páginas de edición de inventory (modificadas):

---

## Feature - Diálogo Personalizado de Confirmación (15-Abril-2026)

### Descripción

Reemplazado `confirm()` nativo por diálogo personalizado para confirmar eliminación.

### Cambios en `warehouse/locations/page.tsx`

| Cambio              | Descripción                                             |
| ------------------- | ------------------------------------------------------- |
| Import              | `ConfirmationDialog`                                    |
| Estado              | `confirmDlg`                                            |
| handleDelete        | Abre diálogo en lugar de `confirm()`                    |
| handleConfirmDelete | Nueva función para ejecutar eliminación                 |
| JSX                 | Componente `<ConfirmationDialog>` con variant: "danger" |

### Estado de Servicios - 15-Abril-2026 (Final)

| Servicio   | Estado     | Puerto | URL                   |
| ---------- | ---------- | ------ | --------------------- |
| PostgreSQL | ✅ Running | 5432   | localhost:5432        |
| Redis      | ✅ Running | 6379   | localhost:6379        |
| API        | ✅ Running | 3001   | http://localhost:3001 |
| Web        | ✅ Running | 3000   | http://localhost:3000 |

---

## Implementación - Fase 3: Dashboard y Estadísticas (15-Abril-2026)

### Endpoint

| Método | Endpoint               | Descripción              |
| ------ | --------------------- | --------------------- |
| GET    | `/warehouse-stats`     | Estadísticas completas |

### Dashboard (`/warehouse`)

- Tarjetas: almacenes/pasillos/racks, items sin ubicación, items con stock, alertas bajo
- Tabla items con stock bajo (top 10)
- Stock por almacén
- Navegación rápida

### Archivos Modificados

- `controller.ts` - getWarehouseStatsHandler
- `routes.ts` - /warehouse-stats  
- `api.ts` - getWarehouseStats()
- `warehouse/page.tsx` - Dashboard completo

---

## Implementación - Fase 4: Vista Completa (/warehouse/assign)

### Tabs Completos

| Tab           | Descripción                      |
| -------------- | ------------------------------ |
| Sin asignar   | Lista + búsqueda + asignar      |
| Por ubicación | Árbol: Almacén → Pasillo → Rack |
| Por item     | Tabla + eliminar              |

### Funcionalidades

- Dropdowns encadenados (Pasillo→Rack→Fila→Contenedor)
- Eliminar con confirmación
- Búsqueda + paginación

---

## Estado Final - feature-almacenes

| Página                   | Estado |
| ------------------------ | ------ |
| /warehouse              | ✅     |
| /warehouse/locations     | ✅     |
| /warehouse/assign      | ✅     |
| /warehouse/transfers   | ✅     |
| /inventory/movements  | ✅     |

### Pendiente (Futuro)

- [ ] Reportes por ubicación
- [ ] Códigos QR contenedor
- [ ] Exportar Excel/PDF

---

## Implementación - Fase 5: Reportes y Asignación Masiva (15-Abril-2026)

### Reportes por Ubicación (`/warehouse/reports`)

1. **Resumen por ubicación:**
   - Total ubicaciones, items, unidades
   - Desplegable con detalle de items

2. **Exportar CSV:**
   - Botón para descargar reporte completo
   - Incluye: código ubicación, SKU, nombre, cantidad, unidad, principal

3. **Búsqueda:**
   - Filter por código o nombre de item

### Endpoint

| Método | Endpoint               | Descripción          |
| ------ | --------------------- | --------------------- |
| GET    | `/warehouse-stats`   | Estadísticas         |
| GET    | `/item-stocks`       | Stock por ubicación  |

### Archivos

- `warehouse/reports/page.tsx` - Nueva página de reportes

---

## Asignación Masiva

### Endpoint API

| Método | Endpoint         | Descripción                   |
| ------ | ---------------- | ----------------------------- |
| POST   | `/items/batch-assign` | Asignar a múltiples items   |

### Payload

```json
{
  "itemIds": ["id1", "id2", ...],
  "aisleId": "...",
  "rackId": "...",
  "quantity": 100
}
```

### Respuesta

```json
{
  "success": true,
  "data": {
    "total": 10,
    "successful": 9,
    "failed": 1,
    "results": [...]
  }
}
```

### Funcionalidades Preparadas

- API lista para asignación múltiple
- Frontend: estado `selectedItems` agregado
- Permiso requerido: `warehouse:assign`

---

## Funcionalidades Completadas (Total)

| Funcionalidad         | Estado |
| ---------------------| ------ |
| Dashboard            | ✅     |
| CRUD Ubicaciones    | ✅     |
| Asignar items       | ✅     |
| Transferencias     | ✅     |
| Movimientos tabs   | ✅     |
| Reportes CSV        | ✅     |
| Asignación Masiva   | ✅     |

---

## Implementación - Fase 6: Etiquetas e Impresión (15-Abril-2026)

### Página de Etiquetas (`/warehouse/labels`)

1. **Selección de contenedores:**
   - Checkbox para seleccionar uno o varios
   - Botones "Todos" / "Ninguno"
   - Búsqueda por código, nombre o barcode

2. **Vista previa:**
   - Código del contenedor
   - Nombre
   - Ruta completa (Almacén > Pasillo > Rack > Fila > Contenedor)
   - Barcode

3. **Impresión:**
   - Abre ventana de impresión del navegador
   - 4 etiquetas por fila (200x120px)
   - Código, nombre, ubicación y barcode

### Archivos

- `warehouse/labels/page.tsx` - Nueva página

### Menú

| Ruta              | Etiqueta       |
| ----------------- | ------------ |
| /warehouse/labels | Etiquetas   |

---

## Estado Final Completo - feature-almacenes (15-Abril-2026)

### Todas las Funcionalidades

| Módulo                | Ruta                    | Descripción                 | Estado |
| --------------------- | ---------------------- | --------------------------- | ------ |
| Dashboard            | /warehouse            | Estadísticas + alertas      | ✅     |
| Ubicaciones          | /warehouse/locations   | CRUD completo              | ✅     |
| Asignar              | /warehouse/assign     | Asignar a items            | ✅     |
| Transferencias       | /warehouse/transfers  | Entre contenedores         | ✅     |
| Movimientos         | /inventory/movements | Entradas/Salidas/Ajustes    | ✅     |
| Reportes            | /warehouse/reports     | Por ubicación + CSV       | ✅     |
| Etiquetas           | /warehouse/labels    | Imprimir etiquetas        | ✅     |

### Endpoints API

- `/inventory/warehouse-stats` - Dashboard stats
- `/inventory/all-locations` - Jerarquía completa
- `/inventory/items/:id/locations` - Ubicaciones de item
- `/inventory/items/without-location` - Items sin lugar
- `/inventory/items/batch-assign` - Asignación masiva
- `/inventory/item-stocks` - Stock por ubicación
- `/inventory/item-stocks/transfer` - Transferencia

### Permisos

| Permiso              | Descripción              |
| -------------------- | ------------------------ |
| warehouse:read      | Ver módulo               |
| warehouse:create    | Crear ubicaciones        |
| warehouse:update    | Editar ubicaciones       |
| warehouse:delete    | Eliminar ubicaciones    |
| warehouse:assign    | Asignar items            |
| warehouse:transfer | Transferencias           |

### DOCUMENTACIÓN COMPLETA

- `docs/PROGRESS_ALMACENES.md` - Este documento
- `PROGRESS.md` - Resumen del proyecto
