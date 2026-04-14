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

---

## Implementación - Fase 1: Módulo de Almacén ✅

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

## Próximos Pasos

1. Ejecutar `npx prisma db push` para actualizar la base de datos
2. Probar funcionalidades en navegador
3. Verificar que el QR code muestre la ubicación principal correctamente
