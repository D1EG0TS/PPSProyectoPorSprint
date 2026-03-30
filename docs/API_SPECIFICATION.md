# Especificación de API REST

## Base URL

```
Producción: https://api.exprooftecmx.tech
Desarrollo: http://localhost:3001
```

---

## Autenticación

La API usa autenticación JWT con access tokens y refresh tokens.

### Headers Requeridos

```
Content-Type: application/json
Authorization: Bearer <access_token>
```

---

## Endpoints de Autenticación

### POST /auth/register

Registrar un nuevo usuario.

**Request**

```json
{
  "email": "usuario@ejemplo.com",
  "password": "Contraseña123!",
  "firstName": "Juan",
  "lastName": "Pérez",
  "roleId": "uuid-del-rol"
}
```

**Response** `201 Created`

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "usuario@ejemplo.com",
      "firstName": "Juan",
      "lastName": "Pérez",
      "role": {
        "id": "uuid",
        "name": "Operador",
        "level": 5
      },
      "createdAt": "2024-01-15T10:30:00Z"
    },
    "tokens": {
      "accessToken": "eyJhbGciOiJIUzI1NiIs...",
      "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
      "expiresIn": 900
    }
  }
}
```

### POST /auth/login

Iniciar sesión.

**Request**

```json
{
  "email": "usuario@ejemplo.com",
  "password": "Contraseña123!"
}
```

**Response** `200 OK`

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "usuario@ejemplo.com",
      "firstName": "Juan",
      "lastName": "Pérez",
      "role": {
        "id": "uuid",
        "name": "Admin",
        "level": 2,
        "permissions": ["employees:read", "employees:create", ...]
      }
    },
    "tokens": {
      "accessToken": "eyJhbGciOiJIUzI1NiIs...",
      "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
      "expiresIn": 900
    }
  }
}
```

### POST /auth/refresh

Refrescar access token.

**Request**

```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Response** `200 OK`

```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "expiresIn": 900
  }
}
```

### POST /auth/logout

Cerrar sesión (invalidar refresh token).

**Request**

```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Response** `200 OK`

```json
{
  "success": true,
  "message": "Sesión cerrada correctamente"
}
```

### GET /auth/me

Obtener usuario autenticado.

**Response** `200 OK`

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "email": "usuario@ejemplo.com",
    "firstName": "Juan",
    "lastName": "Pérez",
    "role": {
      "id": "uuid",
      "name": "Admin",
      "level": 2,
      "permissions": ["employees:read", "employees:create", ...]
    },
    "isActive": true,
    "lastLoginAt": "2024-01-15T10:30:00Z",
    "createdAt": "2024-01-01T08:00:00Z"
  }
}
```

---

## Endpoints de Usuarios

### GET /users

Listar usuarios.

**Query Parameters**

| Parámetro | Tipo | Default | Descripción |
|-----------|------|---------|-------------|
| page | number | 1 | Página |
| limit | number | 20 | Items por página |
| search | string | - | Búsqueda por nombre/email |
| roleId | string | - | Filtrar por rol |
| isActive | boolean | - | Filtrar por estado |

**Response** `200 OK`

```json
{
  "success": true,
  "data": {
    "users": [
      {
        "id": "uuid",
        "email": "usuario@ejemplo.com",
        "firstName": "Juan",
        "lastName": "Pérez",
        "role": { "id": "uuid", "name": "Admin" },
        "isActive": true,
        "lastLoginAt": "2024-01-15T10:30:00Z",
        "createdAt": "2024-01-01T08:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 150,
      "totalPages": 8
    }
  }
}
```

### POST /users

Crear usuario.

**Permiso requerido**: `users:create`

**Request**

```json
{
  "email": "nuevo@ejemplo.com",
  "password": "Contraseña123!",
  "firstName": "María",
  "lastName": "García",
  "roleId": "uuid-del-rol"
}
```

**Response** `201 Created`

### GET /users/:id

Obtener usuario por ID.

**Permiso requerido**: `users:read`

**Response** `200 OK`

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "email": "usuario@ejemplo.com",
    "firstName": "Juan",
    "lastName": "Pérez",
    "role": {
      "id": "uuid",
      "name": "Admin",
      "level": 2,
      "permissions": ["users:read", "employees:create", ...]
    },
    "isActive": true,
    "lastLoginAt": "2024-01-15T10:30:00Z",
    "createdAt": "2024-01-01T08:00:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

### PUT /users/:id

Actualizar usuario.

**Permiso requerido**: `users:update`

**Request**

```json
{
  "firstName": "Juan Carlos",
  "lastName": "Pérez López",
  "roleId": "uuid-nuevo-rol",
  "isActive": true
}
```

**Response** `200 OK`

### DELETE /users/:id

Eliminar usuario (soft delete).

**Permiso requerido**: `users:delete`

**Response** `200 OK`

```json
{
  "success": true,
  "message": "Usuario eliminado correctamente"
}
```

---

## Endpoints de Empleados

### GET /employees

Listar empleados.

**Permiso requerido**: `employees:read`

**Query Parameters**

| Parámetro | Tipo | Default | Descripción |
|-----------|------|---------|-------------|
| page | number | 1 | Página |
| limit | number | 20 | Items por página |
| search | string | - | Búsqueda por nombre/email |
| departmentId | string | - | Filtrar por departamento |
| status | string | - | activo, inactivo, vacaciones |
| sortBy | string | createdAt | Campo de ordenamiento |
| sortOrder | asc/desc | desc | Dirección |

**Response** `200 OK`

```json
{
  "success": true,
  "data": {
    "employees": [
      {
        "id": "uuid",
        "employeeNumber": "EMP-001",
        "firstName": "Juan",
        "lastName": "Pérez",
        "email": "juan.perez@exproof.com",
        "phone": "+52 123 456 7890",
        "department": {
          "id": "uuid",
          "name": "Operaciones"
        },
        "position": {
          "id": "uuid",
          "name": "Técnico"
        },
        "hireDate": "2023-01-15",
        "status": "activo",
        "avatar": "https://...",
        "createdAt": "2023-01-15T08:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 150,
      "totalPages": 8
    }
  }
}
```

### POST /employees

Crear empleado.

**Permiso requerido**: `employees:create`

**Request**

```json
{
  "firstName": "Juan",
  "lastName": "Pérez",
  "email": "juan.perez@exproof.com",
  "phone": "+52 123 456 7890",
  "departmentId": "uuid",
  "positionId": "uuid",
  "hireDate": "2024-01-15",
  "salary": 25000.00,
  "emergencyContact": {
    "name": "María Pérez",
    "phone": "+52 098 765 4321",
    "relationship": "Cónyuge"
  },
  "address": {
    "street": "Av. Principal #123",
    "city": "Monterrey",
    "state": "Nuevo León",
    "zipCode": "64000",
    "country": "México"
  }
}
```

**Response** `201 Created`

### GET /employees/:id

Obtener empleado por ID.

**Permiso requerido**: `employees:read`

**Response** `200 OK`

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "employeeNumber": "EMP-001",
    "firstName": "Juan",
    "lastName": "Pérez",
    "email": "juan.perez@exproof.com",
    "phone": "+52 123 456 7890",
    "department": {
      "id": "uuid",
      "name": "Operaciones"
    },
    "position": {
      "id": "uuid",
      "name": "Técnico Senior"
    },
    "hireDate": "2023-01-15",
    "status": "activo",
    "salary": 25000.00,
    "emergencyContact": {...},
    "address": {...},
    "documents": [...],
    "createdAt": "2023-01-15T08:00:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

### PUT /employees/:id

Actualizar empleado.

**Permiso requerido**: `employees:update`

### DELETE /employees/:id

Eliminar empleado (soft delete).

**Permiso requerido**: `employees:delete`

### GET /employees/:id/history

Historial del empleado (cambios de puesto, departamento, etc).

**Permiso requerido**: `employees:read`

---

## Endpoints de Inventario

### GET /inventory

Listar productos.

**Permiso requerido**: `inventory:read`

**Query Parameters**

| Parámetro | Tipo | Descripción |
|-----------|------|-------------|
| page | number | Página |
| limit | number | Items por página |
| search | string | Búsqueda |
| categoryId | string | Filtrar por categoría |
| warehouseId | string | Filtrar por almacén |
| minStock | number | Stock mínimo |
| maxStock | number | Stock máximo |

### POST /inventory

Crear producto.

**Permiso requerido**: `inventory:create`

**Request**

```json
{
  "sku": "PROD-001",
  "name": "Tornillo M10",
  "description": "Tornillo hexagonal M10x50mm",
  "categoryId": "uuid",
  "unit": "pieza",
  "unitPrice": 15.50,
  "minStock": 100,
  "maxStock": 1000,
  "warehouseId": "uuid"
}
```

### GET /inventory/:id

Obtener producto con stock por almacén.

### PUT /inventory/:id

Actualizar producto.

**Permiso requerido**: `inventory:update`

### DELETE /inventory/:id

Eliminar producto.

**Permiso requerido**: `inventory:delete`

### POST /inventory/:id/adjust

Ajustar stock.

**Permiso requerido**: `inventory:adjust`

**Request**

```json
{
  "warehouseId": "uuid",
  "quantity": -5,
  "reason": "Ajuste por inventario",
  "notes": "Se encontraron 5 unidades dañadas"
}
```

### GET /inventory/:id/movements

Historial de movimientos de stock.

---

## Endpoints de Almacén

### GET /warehouses

Listar almacenes.

**Permiso requerido**: `warehouse:read`

### POST /warehouses

Crear almacén.

**Permiso requerido**: `warehouse:create`

**Request**

```json
{
  "name": "Almacén Principal",
  "code": "ALM-001",
  "address": {
    "street": "Av. Industrial #456",
    "city": "Monterrey",
    "state": "Nuevo León",
    "zipCode": "64010",
    "country": "México"
  },
  "managerId": "uuid-empleado",
  "capacity": 10000,
  "isActive": true
}
```

### GET /warehouses/:id

Obtener almacén con detalle de stock.

### PUT /warehouses/:id

Actualizar almacén.

**Permiso requerido**: `warehouse:update`

### DELETE /warehouses/:id

Eliminar almacén.

**Permiso requerido**: `warehouse:delete`

### POST /warehouses/:id/transfer

Transferencia entre almacenes.

**Permiso requerido**: `warehouse:transfer`

**Request**

```json
{
  "productId": "uuid",
  "fromWarehouseId": "uuid",
  "toWarehouseId": "uuid",
  "quantity": 50,
  "reason": "Reabastecimiento"
}
```

---

## Endpoints de Activos

### GET /assets

Listar activos.

**Permiso requerido**: `assets:read`

**Query Parameters**

| Parámetro | Tipo | Descripción |
|-----------|------|-------------|
| search | string | Búsqueda |
| categoryId | string | Categoría |
| status | string | disponible, en_uso, mantenimiento, dado_de_baja |
| assignedTo | string | Empleado asignado |

### POST /assets

Registrar activo.

**Permiso requerido**: `assets:create`

**Request**

```json
{
  "assetTag": "ACT-001",
  "name": "Taladro Industrial",
  "description": "Taladro de impacto Makita",
  "categoryId": "uuid",
  "serialNumber": "MAK-2024-12345",
  "purchaseDate": "2024-01-15",
  "purchasePrice": 4500.00,
  "warrantyExpiry": "2026-01-15",
  "location": "Almacén Principal",
  "assignedToId": "uuid-empleado",
  "status": "disponible"
}
```

### GET /assets/:id

Obtener activo con historial.

### PUT /assets/:id

Actualizar activo.

**Permiso requerido**: `assets:update`

### DELETE /assets/:id

Dar de baja activo.

**Permiso requerido**: `assets:delete`

### POST /assets/:id/maintenance

Registrar mantenimiento.

**Permiso requerido**: `assets:maintenance`

**Request**

```json
{
  "type": "preventivo",
  "description": "Cambio de brocas y lubricación",
  "performedById": "uuid-empleado",
  "cost": 500.00,
  "nextMaintenanceDate": "2024-07-15",
  "notes": "Equipo en buen estado"
}
```

### GET /assets/:id/history

Historial completo del activo.

### GET /assets/:id/maintenance

Lista de mantenimientos del activo.

---

## Endpoints de Dashboard

### GET /dashboard/stats

Estadísticas generales.

**Permiso requerido**: `reports:view`

**Response** `200 OK`

```json
{
  "success": true,
  "data": {
    "employees": {
      "total": 150,
      "active": 145,
      "inactive": 5,
      "newThisMonth": 3
    },
    "inventory": {
      "totalProducts": 1250,
      "lowStock": 15,
      "outOfStock": 3,
      "totalValue": 2500000.00
    },
    "warehouses": {
      "total": 5,
      "totalCapacity": 50000,
      "usedCapacity": 35000,
      "utilizationRate": 70
    },
    "assets": {
      "total": 450,
      "available": 380,
      "inUse": 50,
      "inMaintenance": 15,
      "retired": 5
    }
  }
}
```

### GET /dashboard/charts

Datos para gráficos.

**Permiso requerido**: `reports:view`

**Query Parameters**

| Parámetro | Tipo | Descripción |
|-----------|------|-------------|
| period | 7d, 30d, 90d, 1y | Período de tiempo |

**Response** `200 OK`

```json
{
  "success": true,
  "data": {
    "employeesByDepartment": [
      { "department": "Operaciones", "count": 50 },
      { "department": "Administración", "count": 25 }
    ],
    "inventoryMovements": [
      { "date": "2024-01-01", "in": 100, "out": 50 },
      { "date": "2024-01-02", "in": 75, "out": 60 }
    ],
    "assetStatus": [
      { "status": "disponible", "count": 380 },
      { "status": "en_uso", "count": 50 }
    ]
  }
}
```

---

## Endpoints de Reportes

### GET /reports/inventory

Reporte de inventario.

**Permiso requerido**: `reports:export`

**Query Parameters**

| Parámetro | Tipo | Descripción |
|-----------|------|-------------|
| format | pdf, excel, csv | Formato de salida |
| categoryId | string | Filtrar por categoría |
| warehouseId | string | Filtrar por almacén |

### GET /reports/employees

Reporte de empleados.

**Permiso requerido**: `reports:export`

### GET /reports/assets

Reporte de activos.

**Permiso requerido**: `reports:export`

---

## Endpoints Públicos (Sin Autenticación)

Estos endpoints son accesibles sin autenticación para el catálogo público de productos y servicios.

### GET /catalog/products

Lista de productos públicos del catálogo.

**Sin autenticación requerida**

**Query Parameters**

| Parámetro | Tipo | Descripción |
|-----------|------|-------------|
| page | number | Página (default: 1) |
| limit | number | Items por página (default: 20) |
| search | string | Búsqueda por nombre |
| category | string | Filtrar por categoría |

**Response** `200 OK`

```json
{
  "success": true,
  "data": {
    "products": [
      {
        "id": "uuid",
        "sku": "PROD-001",
        "name": "Tornillo M10",
        "description": "Tornillo hexagonal M10x50mm",
        "category": {
          "id": "uuid",
          "name": "Ferretería"
        },
        "unit": "pieza",
        "unitPrice": 15.50,
        "imageUrl": "https://..."
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 150,
      "totalPages": 8
    }
  }
}
```

### GET /catalog/categories

Lista de categorías públicas.

**Sin autenticación requerida**

**Response** `200 OK`

```json
{
  "success": true,
  "data": {
    "categories": [
      {
        "id": "uuid",
        "name": "Ferretería",
        "description": "Productos de ferretería general"
      },
      {
        "id": "uuid",
        "name": "EPP",
        "description": "Equipo de Protección Personal"
      }
    ]
  }
}
```

### GET /catalog/services

Lista de servicios públicos.

**Sin autenticación requerida**

**Response** `200 OK`

```json
{
  "success": true,
  "data": {
    "services": [
      {
        "id": "uuid",
        "name": "Servicio de Instalación",
        "description": "Instalación profesional de equipos",
        "price": 500.00,
        "unit": "por servicio"
      }
    ]
  }
}
```

---

## Endpoints de Solicitudes

### GET /requests

Listar solicitudes.

**Permiso requerido**: `requests:read`

**Query Parameters**

| Parámetro | Tipo | Descripción |
|-----------|------|-------------|
| page | number | Página |
| status | string | Filtrar por estado |
| type | string | Filtrar por tipo |

### POST /requests

Crear solicitud.

**Permiso requerido**: `requests:create`

**Request**

```json
{
  "type": "MATERIAL",
  "items": [
    {
      "productId": "uuid",
      "quantity": 10,
      "notes": "Para proyecto X"
    }
  ],
  "reason": "Materiales necesarios para mantenimiento",
  "priority": "NORMAL"
}
```

**Response** `201 Created`

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "type": "MATERIAL",
    "status": "PENDIENTE",
    "priority": "NORMAL",
    "requesterId": "uuid",
    "items": [...],
    "createdAt": "2024-01-15T10:30:00Z"
  }
}
```

### PUT /requests/:id/approve

Aprobar solicitud.

**Permiso requerido**: `requests:approve`

**Request**

```json
{
  "notes": "Aprobado para entrega"
}
```

### PUT /requests/:id/reject

Rechazar solicitud.

**Permiso requerido**: `requests:reject`

**Request**

```json
{
  "reason": "Stock insuficiente"
}
```

### GET /requests/:id

Obtener detalle de solicitud.

**Permiso requerido**: `requests:read`

---

## Códigos de Error

| Código | Descripción |
|--------|-------------|
| 200 | OK |
| 201 | Created |
| 400 | Bad Request - Datos inválidos |
| 401 | Unauthorized - No autenticado |
| 403 | Forbidden - Sin permisos |
| 404 | Not Found - Recurso no existe |
| 409 | Conflict - Conflicto de datos |
| 422 | Unprocessable Entity - Validación fallida |
| 429 | Too Many Requests - Rate limit excedido |
| 500 | Internal Server Error |

### Formato de Errores

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Datos de entrada inválidos",
    "details": [
      {
        "field": "email",
        "message": "Email inválido"
      },
      {
        "field": "password",
        "message": "La contraseña debe tener al menos 8 caracteres"
      }
    ]
  }
}
```

---

## Rate Limiting

| Endpoint | Límite | Ventana |
|----------|--------|---------|
| POST /auth/login | 5 | 15 min |
| POST /auth/register | 3 | 1 hora |
| GET /api/* | 100 | 1 min |
| POST/PUT/DELETE /api/* | 30 | 1 min |

### Headers de Rate Limit

```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1642089600
```

---

## Versionado

La API usa versionado en la URL:

```
https://api.exprooftecmx.tech/v1/auth/login
https://api.exprooftecmx.tech/v1/employees
```

---

## Paginación

Todos los endpoints de lista usan paginación:

```json
{
  "success": true,
  "data": {
    "items": [...],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 150,
      "totalPages": 8,
      "hasNextPage": true,
      "hasPrevPage": false
    }
  }
}
```

Parámetros de query:
- `page`: Número de página (default: 1)
- `limit`: Items por página (default: 20, max: 100)
- `sortBy`: Campo de ordenamiento
- `sortOrder`: `asc` o `desc` (default: `desc`)

---

## Filtros y Búsqueda

### Búsqueda Global

```
GET /employees?search=juan
```

### Filtros Múltiples

```
GET /employees?departmentId=uuid&status=activo&hireDate_gte=2024-01-01
```

### Operadores

| Operador | Descripción | Ejemplo |
|----------|-------------|---------|
| `_eq` | Igual | `status_eq=activo` |
| `_ne` | Diferente | `status_ne=inactivo` |
| `_gt` | Mayor que | `price_gt=100` |
| `_gte` | Mayor o igual | `price_gte=100` |
| `_lt` | Menor que | `stock_lt=10` |
| `_lte` | Menor o igual | `stock_lte=10` |
| `_in` | En lista | `status_in=activo,vacaciones` |
| `_contains` | Contiene | `name_contains=Juan` |
