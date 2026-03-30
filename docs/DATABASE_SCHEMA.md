# Esquema de Base de Datos

## 1. Overview

El esquema de base de datos está diseñado con PostgreSQL y gestionado con Prisma. Utiliza UUIDs como identificadores y timestamps automáticos.

---

## 2. Modelo Entidad-Relación Simplificado

```
┌──────────────────────────────────────────────────────────────────────┐
│                         CORE ENTITIES                                │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌─────────┐         ┌─────────┐         ┌─────────┐                │
│  │   User  │────────▶│   Role  │◀────────│  User   │                │
│  │ (Auth)  │         │ (RBAC)  │         │(Employee│                │
│  └─────────┘         └─────────┘         │ Profile)│                │
│       │                                     │       │                │
│       │              ┌─────────────────────┼───────┘                │
│       │              │                     │                        │
│       ▼              ▼                     ▼                        │
│  ┌─────────┐    ┌─────────────┐    ┌─────────────┐                │
│  │ Session │    │ Department  │    │  Position   │                │
│  │(Tokens) │    └─────────────┘    └─────────────┘                │
│  └─────────┘                                                    │
│                                                                      │
├──────────────────────────────────────────────────────────────────────┤
│                      BUSINESS ENTITIES                              │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐           │
│  │ Inventory  │◀───│  Category    │    │  Warehouse   │           │
│  │ (Product)  │    └─────────────┘    └─────────────┘           │
│  └──────┬──────┘                            │                    │
│         │                                   │                    │
│         ▼                                   ▼                    │
│  ┌─────────────┐                    ┌─────────────┐             │
│  │StockMovement│                    │   Stock     │             │
│  └─────────────┘                    │  (by Ware.) │             │
│                                      └─────────────┘             │
│                                                                      │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐           │
│  │   Asset     │───▶│AssetCategory │    │ Maintenance │           │
│  └─────────────┘    └─────────────┘    └─────────────┘           │
│                                                                      │
├──────────────────────────────────────────────────────────────────────┤
│                       SYSTEM ENTITIES                               │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌─────────────┐    ┌─────────────┐                               │
│  │ AuditLog    │    │ AuditLog    │                               │
│  │ (Activity)  │    │ (Changes)   │                               │
│  └─────────────┘    └─────────────┘                               │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 3. Schema Prisma Completo

### 3.1 Autenticación y Usuarios

```prisma
// apps/api/prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ============================================================================
// AUTH & USERS
// ============================================================================

model User {
  id            String    @id @default(uuid())
  email         String    @unique
  password      String
  firstName     String
  lastName      String
  roleId        String
  isActive      Boolean   @default(true)
  lastLoginAt   DateTime?
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  deletedAt     DateTime?

  role          Role      @relation(fields: [roleId], references: [id])
  sessions      Session[]
  auditLogs     AuditLog[]

  @@index([email])
  @@index([roleId])
  @@index([isActive])
}

model Role {
  id          String   @id @default(uuid())
  name        String   @unique
  level       Int      @unique  // 1 = Super Admin, 5 = Operador
  description String?
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  permissions RolePermission[]
  users       User[]
}

model Permission {
  id          String   @id @default(uuid())
  module      String   // auth, users, employees, inventory, etc.
  action      String   // read, create, update, delete, etc.
  description String?
  
  createdAt   DateTime @default(now())

  roles       RolePermission[]

  @@unique([module, action])
  @@index([module])
}

model RolePermission {
  roleId       String
  permissionId String

  role       Role       @relation(fields: [roleId], references: [id], onDelete: Cascade)
  permission Permission @relation(fields: [permissionId], references: [id], onDelete: Cascade)

  @@id([roleId, permissionId])
}

model Session {
  id           String   @id @default(uuid())
  userId       String
  refreshToken String   @unique
  userAgent    String?
  ip           String?
  expiresAt    DateTime
  createdAt    DateTime @default(now())
  revokedAt   DateTime?

  user         User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([refreshToken])
  @@index([expiresAt])
}
```

### 3.2 Empleados y Recursos Humanos

```prisma
// ============================================================================
// EMPLOYEES & HR
// ============================================================================

model Employee {
  id              String    @id @default(uuid())
  employeeNumber  String    @unique  // EMP-001, EMP-002, etc.
  
  // Personal Info
  firstName       String
  lastName        String
  email           String    @unique
  phone           String?
  avatar          String?
  
  // Employment Info
  departmentId    String?
  positionId      String?
  hireDate        DateTime
  terminationDate DateTime?
  status          EmployeeStatus @default(ACTIVO)
  salary          Decimal?
  
  // Emergency Contact
  emergencyContactName        String?
  emergencyContactPhone       String?
  emergencyContactRelationship String?
  
  // Address (JSON for flexibility)
  address         Json?
  
  // Metadata
  userId          String?   @unique  // Link to auth user
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  deletedAt       DateTime?

  user            User?     @relation(fields: [userId], references: [id])
  department      Department? @relation(fields: [departmentId], references: [id])
  position        Position? @relation(fields: [positionId], references: [id])
  documents       EmployeeDocument[]
  assetAssignments AssetAssignment[]
  history         EmployeeHistory[]
  maintenancePerformed Maintenance[]

  @@index([employeeNumber])
  @@index([departmentId])
  @@index([positionId])
  @@index([status])
  @@index([hireDate])
}

enum EmployeeStatus {
  ACTIVO
  INACTIVO
  VACACIONES
  LICENCIA
  BAJA
}

model Department {
  id          String   @id @default(uuid())
  name        String   @unique
  code        String   @unique
  description String?
  managerId   String?
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  employees   Employee[]
  manager     Employee?  @relation("DepartmentManager", fields: [managerId], references: [id])
  managedDepts Employee[] @relation("DepartmentManager")
}

model Position {
  id          String   @id @default(uuid())
  name        String
  code        String   @unique
  description String?
  departmentId String?
  level       Int      @default(1)  // Nivel jerárquico
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  department  Department? @relation(fields: [departmentId], references: [id])
  employees   Employee[]

  @@unique([name, departmentId])
}

model EmployeeDocument {
  id          String   @id @default(uuid())
  employeeId  String
  type        DocumentType
  title       String
  fileUrl     String
  expiryDate  DateTime?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  employee    Employee @relation(fields: [employeeId], references: [id], onDelete: Cascade)

  @@index([employeeId])
}

enum DocumentType {
  CONTRATO
  IDENTIFICACION
  COMPROBANTE_DOMICILIO
  CURP
  RFC
  INFONAVIT
  CURP
  ACTA_NACIMIENTO
  CEDULA_PROFESIONAL
  OTRO
}

model EmployeeHistory {
  id          String   @id @default(uuid())
  employeeId  String
  type        HistoryType
  field       String   // Campo modificado
  oldValue    String?
  newValue    String?
  reason      String?
  performedBy String
  createdAt   DateTime @default(now())

  employee    Employee @relation(fields: [employeeId], references: [id], onDelete: Cascade)

  @@index([employeeId])
}

enum HistoryType {
  CONTRATACION
  CAMBIO_DEPARTAMENTO
  CAMBIO_PUESTO
  CAMBIO_SALARIO
  VACACIONES
  INCAPACIDAD
  CAMBIO_ESTATUS
  TERMINACION
}
```

### 3.3 Inventario y Productos

```prisma
// ============================================================================
// INVENTORY
// ============================================================================

model Product {
  id          String   @id @default(uuid())
  sku         String   @unique
  barcode     String?  @unique
  
  name        String
  description String?
  
  categoryId  String
  unit        String   @default("pieza")  // pieza, kg, lt, m, etc.
  unitPrice   Decimal  @db.Decimal(12, 2)
  
  minStock    Int      @default(0)
  maxStock    Int?
  isActive    Boolean  @default(true)
  
  imageUrl    String?
  
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  deletedAt   DateTime?

  category    Category @relation(fields: [categoryId], references: [id])
  stock       Stock[]
  movements   StockMovement[]

  @@index([sku])
  @@index([barcode])
  @@index([categoryId])
}

model Category {
  id          String   @id @default(uuid())
  name        String
  code        String   @unique
  parentId    String?
  description String?
  imageUrl    String?
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  parent      Category?  @relation("CategoryHierarchy", fields: [parentId], references: [id])
  children    Category[] @relation("CategoryHierarchy")
  products    Product[]

  @@index([parentId])
}

model Warehouse {
  id          String   @id @default(uuid())
  name        String
  code        String   @unique
  
  address     Json?
  managerId   String?
  
  capacity    Int?     // Capacidad total en unidades
  isActive    Boolean  @default(true)
  
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  deletedAt   DateTime?

  stock       Stock[]
  transfersFrom Transfer[] @relation("TransferFrom")
  transfersTo   Transfer[] @relation("TransferTo")

  @@index([code])
}

model Stock {
  id          String   @id @default(uuid())
  
  productId   String
  warehouseId String
  
  quantity    Int      @default(0)
  reservedQty Int      @default(0)  // Reservado para órdenes
  
  updatedAt   DateTime @updatedAt
  
  product     Product   @relation(fields: [productId], references: [id])
  warehouse   Warehouse @relation(fields: [warehouseId], references: [id])

  @@unique([productId, warehouseId])
  @@index([productId])
  @@index([warehouseId])
}

model StockMovement {
  id            String   @id @default(uuid())
  
  productId     String
  warehouseId   String?
  quantity      Int      // Positivo = entrada, Negativo = salida
  type          MovementType
  
  reason        String?
  notes         String?
  
  referenceId   String?  // ID de referencia (purchase order, etc.)
  referenceType String?  // Tipo de referencia
  
  performedBy   String
  
  createdAt     DateTime @default(now())

  product       Product @relation(fields: [productId], references: [id])
  warehouse     Warehouse? @relation(fields: [warehouseId], references: [id])

  @@index([productId])
  @@index([warehouseId])
  @@index([createdAt])
}

enum MovementType {
  ENTRADA
  SALIDA
  AJUSTE
  TRANSFERENCIA
  RESERVA
  DESPACHO
}

model Transfer {
  id              String   @id @default(uuid())
  
  productId       String
  fromWarehouseId String
  toWarehouseId   String
  
  quantity        Int
  reason          String?
  notes           String?
  
  status          TransferStatus @default(PENDIENTE)
  
  createdBy       String
  createdAt       DateTime @default(now())
  completedAt     DateTime?

  product         Product   @relation(fields: [productId], references: [id])
  fromWarehouse   Warehouse @relation("TransferFrom", fields: [fromWarehouseId], references: [id])
  toWarehouse     Warehouse @relation("TransferTo", fields: [toWarehouseId], references: [id])

  @@index([fromWarehouseId])
  @@index([toWarehouseId])
  @@index([status])
}

enum TransferStatus {
  PENDIENTE
  EN_TRANSITO
  COMPLETADO
  CANCELADO
}
```

### 3.4 Activos y Mantenimiento

```prisma
// ============================================================================
// ASSETS
// ============================================================================

model Asset {
  id              String   @id @default(uuid())
  assetTag        String   @unique  // ACT-001
  
  name            String
  description     String?
  
  categoryId      String
  
  serialNumber    String?  @unique
  model           String?
  brand           String?
  
  purchaseDate    DateTime?
  purchasePrice   Decimal? @db.Decimal(12, 2)
  warrantyExpiry  DateTime?
  
  location        String?
  status          AssetStatus @default(DISPONIBLE)
  
  imageUrl        String?
  
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  deletedAt       DateTime?

  category        AssetCategory @relation(fields: [categoryId], references: [id])
  assignments     AssetAssignment[]
  maintenance     Maintenance[]

  @@index([assetTag])
  @@index([serialNumber])
  @@index([categoryId])
  @@index([status])
}

enum AssetStatus {
  DISPONIBLE
  EN_USO
  MANTENIMIENTO
  FUERA_DE_SERVICIO
  DADO_DE_BAJA
}

model AssetCategory {
  id          String   @id @default(uuid())
  name        String   @unique
  description String?
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  assets      Asset[]
}

model AssetAssignment {
  id          String   @id @default(uuid())
  
  assetId     String
  employeeId  String?
  warehouseId String?
  
  assignedDate DateTime @default(now())
  returnedDate DateTime?
  
  notes       String?
  assignedBy  String

  asset       Asset     @relation(fields: [assetId], references: [id], onDelete: Cascade)
  employee    Employee? @relation(fields: [employeeId], references: [id])
  warehouse   Warehouse? @relation(fields: [warehouseId], references: [id])

  @@index([assetId])
  @@index([employeeId])
}

model Maintenance {
  id                String   @id @default(uuid())
  
  assetId           String
  type              MaintenanceType
  
  description       String
  cost              Decimal? @db.Decimal(12, 2)
  
  performedById     String?
  performedDate     DateTime?
  
  nextMaintenanceDate DateTime?
  
  status            MaintenanceStatus @default(PENDIENTE)
  notes             String?
  
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt

  asset             Asset     @relation(fields: [assetId], references: [id], onDelete: Cascade)
  performedBy       Employee? @relation(fields: [performedById], references: [id])

  @@index([assetId])
  @@index([type])
  @@index([status])
}

enum MaintenanceType {
  PREVENTIVO
  CORRECTIVO
  PREDICTIVO
}

enum MaintenanceStatus {
  PENDIENTE
  EN_PROCESO
  COMPLETADO
  CANCELADO
}
```

### 3.5 Auditoría

```prisma
// ============================================================================
// AUDIT LOG
// ============================================================================

model AuditLog {
  id          String   @id @default(uuid())
  
  userId      String?
  action      String   // CREATE, READ, UPDATE, DELETE
  entity      String   // Table name
  entityId    String?  // Record ID
  
  changes     Json?    // { field: { old: x, new: y } }
  
  ip          String?
  userAgent   String?
  
  createdAt   DateTime @default(now())

  user        User?    @relation(fields: [userId], references: [id])

  @@index([userId])
  @@index([entity, entityId])
  @@index([action])
  @@index([createdAt])
}
```

---

## 4. Índices Optimizados

```sql
-- Índices adicionales para rendimiento
CREATE INDEX idx_employee_search ON "Employee" USING gin(to_tsvector('spanish', "firstName" || ' ' || "lastName" || ' ' || "email"));
CREATE INDEX idx_product_search ON "Product" USING gin(to_tsvector('spanish', "name" || ' ' || "sku"));
CREATE INDEX idx_asset_search ON "Asset" USING gin(to_tsvector('spanish', "name" || ' ' || "assetTag" || ' ' || "serialNumber"));

-- Índices para reportes
CREATE INDEX idx_stock_movement_date ON "StockMovement"("createdAt") WHERE "createdAt" > NOW() - INTERVAL '90 days';
CREATE INDEX idx_audit_log_recent ON "AuditLog"("createdAt") WHERE "createdAt" > NOW() - INTERVAL '30 days';
```

---

## 5. Triggers y Funciones

```sql
-- Trigger para actualizar timestamps
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW."updatedAt" = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Aplicar a todas las tablas con updatedAt
CREATE TRIGGER update_user_updated_at BEFORE UPDATE ON "User" FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_employee_updated_at BEFORE UPDATE ON "Employee" FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_product_updated_at BEFORE UPDATE ON "Product" FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_warehouse_updated_at BEFORE UPDATE ON "Warehouse" FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_asset_updated_at BEFORE UPDATE ON "Asset" FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Trigger para generar employee numbers
CREATE OR REPLACE FUNCTION generate_employee_number()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW."employeeNumber" IS NULL THEN
    NEW."employeeNumber" = 'EMP-' || LPAD(nextval('employee_number_seq')::TEXT, 6, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE SEQUENCE employee_number_seq START 1;
CREATE TRIGGER employee_number_trigger BEFORE INSERT ON "Employee" FOR EACH ROW EXECUTE FUNCTION generate_employee_number();

-- Trigger para generar asset tags
CREATE OR REPLACE FUNCTION generate_asset_tag()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW."assetTag" IS NULL THEN
    NEW."assetTag" = 'ACT-' || LPAD(nextval('asset_tag_seq')::TEXT, 6, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE SEQUENCE asset_tag_seq START 1;
CREATE TRIGGER asset_tag_trigger BEFORE INSERT ON "Asset" FOR EACH ROW EXECUTE FUNCTION generate_asset_tag();
```

---

## 6. Migración Inicial

```bash
# Generar migración inicial
pnpm --filter api prisma migrate dev --name init

# Aplicar en producción
pnpm --filter api prisma migrate deploy
```

---

## 7. Seed de Datos

```bash
# Ejecutar seed
pnpm --filter api prisma db seed
```

Ver archivo `apps/api/prisma/seed.ts` para datos iniciales de roles y permisos.
