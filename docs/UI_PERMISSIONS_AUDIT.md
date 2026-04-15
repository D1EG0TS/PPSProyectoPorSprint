# Verificación de Permisos UI - ExProof System

## 📊 Resumen de Roles y Permisos

| Rol             | Nivel | Permisos Esperados                                         |
| --------------- | ----- | ---------------------------------------------------------- |
| **Super Admin** | 1     | Todos los permisos                                         |
| **Admin**       | 2     | Todos excepto system settings                              |
| **Moderator**   | 3     | inventory:_ (excepto delete), warehouse:_ (excepto delete) |
| **Operative**   | 4     | inventory:read, warehouse:read                             |
| **Auditor**     | 6     | audit:read                                                 |

---

## ❌ PROBLEMAS ENCONTRADOS

### 1. Menú de Navegación (sidebar)

**Archivo:** `apps/web/src/config/menu.ts`

| Item                        | requiredLevel | Problema                              |
| --------------------------- | ------------- | ------------------------------------- |
| Configuración de Inventario | 2             | Moderador (3) NO puede ver            |
| Gestión de Roles            | 1             | Solo Super Admin puede ver (correcto) |
| Usuarios (raíz)             | 2             | Moderador (3) NO puede ver            |

**Código problemático:**

```typescript
{
  id: "inventory-config",
  label: "Configuración",
  requiredPermissions: ["inventory:create"],
  requiredLevel: 2,  // ← MODERADOR (3) EXCLUIDO
}
```

### 2. Página: Inventario de Materiales

**Archivo:** `apps/web/src/app/(dashboard)/inventory/materials/page.tsx`

| Botón/Acción           | Condición Actual     | Problema               |
| ---------------------- | -------------------- | ---------------------- |
| Botón "Configuración"  | `userRoleLevel <= 2` | Moderador NO puede ver |
| Botón "Nuevo Material" | `userRoleLevel <= 2` | Moderador NO puede ver |

**Código problemático:**

```typescript
const userRoleLevel = user?.role?.level ?? 999;
// ...
{userRoleLevel <= 2 && (
  <div className="flex gap-2">
    <Button onClick={() => router.push("/inventory/materiales/configuracion")}>
      Configuración
    </Button>
    <Button onClick={() => router.push("/inventory/materials/new")}>
      Nuevo Material
    </Button>
  </div>
)}
```

**Corrección sugerida:**

```typescript
const canCreateInventory = (user?.permissions || []).includes("inventory:create");
const canManageConfig = (user?.permissions || []).includes("inventory:update");

// Para Configuración:
{canManageConfig && (
  <Button ...>Configuración</Button>
)}

// Para Nuevo Material:
{canCreateInventory && (
  <Button ...>Nuevo Material</Button>
)}
```

### 3. Página: Movimientos de Inventario

**Archivo:** `apps/web/src/app/(dashboard)/inventory/movements/page.tsx`

| Problema       | Línea | Descripción                                              |
| -------------- | ----- | -------------------------------------------------------- |
| Carga de datos | 88    | `userLevel <= 2` - Moderador no carga datos              |
| Botón "Nuevo"  | 331   | `canCreate && userLevel <= 2` - Moderador no puede crear |

**Código problemático:**

```typescript
useEffect(() => {
  if (accessToken && canViewInventory && userLevel <= 2) {
    // ← EXCLUYE ROL 3
    loadData();
  }
}, [activeTab, page, search, accessToken]);
```

**Corrección sugerida:**

```typescript
useEffect(() => {
  if (accessToken && canViewInventory && userLevel <= 3) {
    // ← INCLUIR ROL 3
    loadData();
  }
}, [activeTab, page, search, accessToken]);
```

### 4. Página: Dashboard de Almacén

**Archivo:** `apps/web/src/app/(dashboard)/warehouse/page.tsx`

| Problema       | Línea | Descripción                                     |
| -------------- | ----- | ----------------------------------------------- |
| Carga de datos | 47    | `userLevel <= 2` - Moderador no ve estadísticas |

**Código problemático:**

```typescript
useEffect(() => {
  if (accessToken && canView && userLevel <= 2) {
    // ← EXCLUYE ROL 3
    loadData();
  }
}, [accessToken, canView, userLevel]);
```

### 5. Página: Ubicaciones de Almacén

**Archivo:** `apps/web/src/app/(dashboard)/warehouse/locations/page.tsx`

| Botón/Acción  | Condición Actual | Problema                             |
| ------------- | ---------------- | ------------------------------------ |
| Botón "Nuevo" | `userLevel <= 2` | Moderador NO puede crear ubicaciones |

**Nota:** El Moderador debería poder crear/editar ubicaciones según sus permisos `warehouse:create` y `warehouse:update`.

### 6. Página: Asignación de Ubicaciones

**Archivo:** `apps/web/src/app/(dashboard)/warehouse/assign/page.tsx`

| Problema       | Línea | Descripción                                   |
| -------------- | ----- | --------------------------------------------- |
| Carga de datos | 121   | `userLevel <= 2` - Moderador no puede asignar |

### 7. Página: Reportes de Almacén

**Archivo:** `apps/web/src/app/(dashboard)/warehouse/reports/page.tsx`

| Problema       | Línea | Descripción                                 |
| -------------- | ----- | ------------------------------------------- |
| Carga de datos | 68    | `userLevel <= 2` - Moderador no ve reportes |

### 8. Página: Etiquetas de Almacén

**Archivo:** `apps/web/src/app/(dashboard)/warehouse/labels/page.tsx`

| Problema       | Línea | Descripción                                             |
| -------------- | ----- | ------------------------------------------------------- |
| Carga de datos | 54    | `userLevel <= 2` - Moderador no puede generar etiquetas |

### 9. Página: Transferencias

**Archivo:** `apps/web/src/app/(dashboard)/warehouse/transfers/page.tsx`

| Problema    | Línea | Descripción                                   |
| ----------- | ----- | --------------------------------------------- |
| Redirección | 89    | `userRoleLevel > 2` - Moderador es redirigido |

**Nota:** Esta validación es correcta en parte, pero debería verificar el permiso `warehouse:transfer` en lugar de solo el nivel.

---

## ✅ VALIDACIONES CORRECTAS

Las siguientes páginas implementan correctamente la validación por permisos:

### Página: Configuración de Materiales

**Archivo:** `apps/web/src/app/(dashboard)/inventory/materiales/configuracion/page.tsx`

```typescript
const canManage = userRoleLevel <= 2; // ← Correcto, solo Admin y Super Admin
```

Esta página es para configuración avanzada (categorías y unidades), por lo que `requiredLevel: 2` es apropiado.

### Página: Permisos de Usuario

**Archivo:** `apps/web/src/app/(dashboard)/users/permissions/[id]/page.tsx`

```typescript
const canManagePermissions = userRoleLevel <= 2; // ← Correcto
```

La gestión de permisos debe ser solo para Admin y Super Admin.

---

## 🔧 CORRECCIONES REQUERIDAS

### Prioridad ALTA

1. **inventory/materials/page.tsx**
   - Cambiar `userRoleLevel <= 2` por verificación de permisos
   - Moderador debe poder crear materiales (`inventory:create`)

2. **inventory/movements/page.tsx**
   - Cambiar `userLevel <= 2` por `userLevel <= 3` o verificar permisos
   - Moderador debe ver y crear movimientos

3. **warehouse/page.tsx**
   - Cambiar `userLevel <= 2` por `userLevel <= 3`
   - Moderador debe ver dashboard de almacén

4. **warehouse/locations/page.tsx**
   - Cambiar `userLevel <= 2` por verificación de permisos
   - Moderador debe gestionar ubicaciones

### Prioridad MEDIA

5. **warehouse/assign/page.tsx**
   - Cambiar validación para incluir rol 3

6. **warehouse/reports/page.tsx**
   - Cambiar validación para incluir rol 3

7. **warehouse/labels/page.tsx**
   - Cambiar validación para incluir rol 3

### Prioridad BAJA

8. **menu.ts**
   - Revisar si Configuración de Inventario debe ser accesible para Moderador
   - Si no, mantener `requiredLevel: 2`

---

## 📋 MAPEO DE PERMISOS POR ROL

### Super Admin (1) - Todos los permisos

```typescript
[
  "auth:login",
  "auth:logout",
  "auth:refresh",
  "users:read",
  "users:create",
  "users:update",
  "users:delete",
  "employees:read",
  "employees:create",
  "employees:update",
  "employees:delete",
  "employees:export",
  "inventory:read",
  "inventory:create",
  "inventory:update",
  "inventory:delete",
  "inventory:adjust",
  "inventory:public",
  "warehouse:read",
  "warehouse:create",
  "warehouse:update",
  "warehouse:delete",
  "warehouse:transfer",
  "assets:read",
  "assets:create",
  "assets:update",
  "assets:delete",
  "assets:maintenance",
  "assets:assign",
  "fleet:read",
  "fleet:create",
  "fleet:update",
  "fleet:delete",
  "fleet:maintenance",
  "requests:create",
  "requests:read",
  "requests:approve",
  "requests:reject",
  "reports:view",
  "reports:export",
  "reports:create",
  "settings:read",
  "settings:update",
  "settings:system",
  "audit:read",
];
```

### Admin (2) - Todos excepto system

```typescript
[
  // ... igual que Super Admin excepto:
  // "settings:system" - Solo Super Admin
];
```

### Moderator (3) - Gestión operativa

```typescript
[
  "auth:login",
  "auth:logout",
  "auth:refresh",
  "inventory:read",
  "inventory:create",
  "inventory:update",
  "inventory:adjust",
  "inventory:public",
  "warehouse:read",
  "warehouse:create",
  "warehouse:update",
  "warehouse:assign",
  "warehouse:transfer",
  "requests:create",
  "requests:read",
  "reports:view",
  "reports:export",
  "settings:read",
];
```

### Operative (4) - Solo lectura y solicitudes

```typescript
[
  "auth:login",
  "auth:logout",
  "auth:refresh",
  "inventory:read",
  "inventory:public",
  "warehouse:read",
  "requests:create",
  "requests:read",
  "settings:read",
];
```

### Auditor (6) - Solo lectura

```typescript
[
  "auth:login",
  "auth:logout",
  "auth:refresh",
  "audit:read",
  "inventory:read",
  "warehouse:read",
  "reports:view",
  "reports:export",
];
```

---

## 🧪 TESTS RECOMENDADOS

Crear tests para verificar visibilidad de botones por rol:

```typescript
// Ejemplo de test
describe("Materials Page - Button Visibility", () => {
  it("should show 'Nuevo Material' for Super Admin (level 1)", () => {
    // Test code
  });

  it("should show 'Nuevo Material' for Admin (level 2)", () => {
    // Test code
  });

  it("should show 'Nuevo Material' for Moderator (level 3) with inventory:create", () => {
    // Test code - ESTO FALLARÁ ACTUALMENTE
  });

  it("should NOT show 'Nuevo Material' for Operative (level 4)", () => {
    // Test code
  });
});
```

---

## 📌 RESUMEN EJECUTIVO

**Problema principal:** El código usa `userLevel <= 2` en múltiples lugares, excluyendo al **Moderador (rol 3)** de funciones que debería poder realizar según sus permisos.

**Impacto:**

- Moderador no puede crear materiales
- Moderador no puede gestionar ubicaciones de almacén
- Moderador no puede ver movimientos ni reportes

**Solución:** Reemplazar validaciones basadas en nivel (`<= 2`) por validaciones basadas en permisos específicos, o extender a `<= 3` donde sea apropiado.
