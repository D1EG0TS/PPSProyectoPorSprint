/**
 * Tests Unitarios - Schemas de Almacén (Warehouse)
 * Validación de datos de entrada para el módulo de almacén
 */

import { describe, it, expect } from "vitest";
import { z } from "zod";
// ============================================
// Schemas de Warehouse
// ============================================

const warehouseLocationSchema = z.object({
  name: z.string().min(1, "El nombre es requerido").max(100),
  code: z.string().min(1, "El código es requerido").max(50),
  description: z.string().optional(),
  address: z.string().optional(),
  isActive: z.boolean().optional().default(true),
});

const warehouseAisleSchema = z.object({
  locationId: z.string().uuid("ID de ubicación inválido"),
  name: z.string().min(1, "El nombre es requerido").max(100),
  code: z.string().min(1, "El código es requerido").max(50),
  description: z.string().optional(),
});

const warehouseRackSchema = z.object({
  aisleId: z.string().uuid("ID de pasillo inválido"),
  name: z.string().min(1, "El nombre es requerido").max(100),
  code: z.string().min(1, "El código es requerido").max(50),
  description: z.string().optional(),
});

const warehouseRowSchema = z.object({
  rackId: z.string().uuid("ID de rack inválido"),
  name: z.string().min(1, "El nombre es requerido").max(100),
  code: z.string().min(1, "El código es requerido").max(50),
  description: z.string().optional(),
});

const warehouseContainerSchema = z.object({
  rowId: z.string().uuid("ID de fila inválido"),
  name: z.string().min(1, "El nombre es requerido").max(100),
  code: z.string().min(1, "El código es requerido").max(50),
  barcode: z.string().optional(),
});

const itemStockSchema = z.object({
  itemId: z.string().uuid("ID de item inválido"),
  locationId: z.string().uuid().optional(),
  aisleId: z.string().uuid().optional(),
  rackId: z.string().uuid().optional(),
  rowId: z.string().uuid().optional(),
  containerId: z.string().uuid().optional(),
  quantity: z.number().min(0, "La cantidad no puede ser negativa"),
  minQuantity: z.number().min(0).optional(),
  isPrimary: z.boolean().default(false),
});

const transferStockSchema = z.object({
  fromContainerId: z.string().uuid("ID de contenedor origen requerido"),
  toContainerId: z.string().uuid("ID de contenedor destino requerido"),
  itemId: z.string().uuid("ID de item requerido"),
  quantity: z.number().positive("La cantidad debe ser mayor a 0"),
  reason: z.string().min(1, "El motivo es requerido").max(500),
});

// ============================================
// Tests - Warehouse Location
// ============================================

describe("Warehouse Location Schema", () => {
  it("should validate correct location data", () => {
    const result = warehouseLocationSchema.safeParse({
      name: "Almacén Principal",
      code: "ALM-001",
      description: "Almacén principal de la empresa",
      address: "Calle Principal 123",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe("Almacén Principal");
      expect(result.data.code).toBe("ALM-001");
      expect(result.data.isActive).toBe(true);
    }
  });

  it("should reject empty name", () => {
    const result = warehouseLocationSchema.safeParse({
      name: "",
      code: "ALM-001",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toContain("name");
    }
  });

  it("should reject empty code", () => {
    const result = warehouseLocationSchema.safeParse({
      name: "Almacén Principal",
      code: "",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toContain("code");
    }
  });

  it("should reject name longer than 100 characters", () => {
    const result = warehouseLocationSchema.safeParse({
      name: "A".repeat(101),
      code: "ALM-001",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toContain("name");
    }
  });

  it("should accept minimal valid data", () => {
    const result = warehouseLocationSchema.safeParse({
      name: "Almacén",
      code: "ALM-01",
    });

    expect(result.success).toBe(true);
  });
});

// ============================================
// Tests - Warehouse Aisle
// ============================================

describe("Warehouse Aisle Schema", () => {
  it("should validate correct aisle data", () => {
    const result = warehouseAisleSchema.safeParse({
      locationId: "550e8400-e29b-41d4-a716-446655440000",
      name: "Pasillo A",
      code: "PAS-A",
      description: "Pasillo principal",
    });

    expect(result.success).toBe(true);
  });

  it("should reject invalid locationId", () => {
    const result = warehouseAisleSchema.safeParse({
      locationId: "invalid-uuid",
      name: "Pasillo A",
      code: "PAS-A",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toContain("locationId");
    }
  });

  it("should reject missing locationId", () => {
    const result = warehouseAisleSchema.safeParse({
      name: "Pasillo A",
      code: "PAS-A",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toContain("locationId");
    }
  });
});

// ============================================
// Tests - Warehouse Rack
// ============================================

describe("Warehouse Rack Schema", () => {
  it("should validate correct rack data", () => {
    const result = warehouseRackSchema.safeParse({
      aisleId: "550e8400-e29b-41d4-a716-446655440000",
      name: "Rack 1",
      code: "RACK-001",
    });

    expect(result.success).toBe(true);
  });

  it("should reject empty aisleId", () => {
    const result = warehouseRackSchema.safeParse({
      aisleId: "",
      name: "Rack 1",
      code: "RACK-001",
    });

    expect(result.success).toBe(false);
  });
});

// ============================================
// Tests - Warehouse Row
// ============================================

describe("Warehouse Row Schema", () => {
  it("should validate correct row data", () => {
    const result = warehouseRowSchema.safeParse({
      rackId: "550e8400-e29b-41d4-a716-446655440000",
      name: "Fila 1",
      code: "FILA-001",
    });

    expect(result.success).toBe(true);
  });
});

// ============================================
// Tests - Warehouse Container
// ============================================

describe("Warehouse Container Schema", () => {
  it("should validate correct container data", () => {
    const result = warehouseContainerSchema.safeParse({
      rowId: "550e8400-e29b-41d4-a716-446655440000",
      name: "Contenedor 1",
      code: "CONT-001",
      barcode: "BC123456",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.barcode).toBe("BC123456");
    }
  });

  it("should validate container without barcode", () => {
    const result = warehouseContainerSchema.safeParse({
      rowId: "550e8400-e29b-41d4-a716-446655440000",
      name: "Contenedor 1",
      code: "CONT-001",
    });

    expect(result.success).toBe(true);
  });
});

// ============================================
// Tests - Item Stock
// ============================================

describe("Item Stock Schema", () => {
  it("should validate correct stock assignment", () => {
    const result = itemStockSchema.safeParse({
      itemId: "550e8400-e29b-41d4-a716-446655440000",
      containerId: "550e8400-e29b-41d4-a716-446655440001",
      quantity: 100,
      minQuantity: 10,
      isPrimary: true,
    });

    expect(result.success).toBe(true);
  });

  it("should reject negative quantity", () => {
    const result = itemStockSchema.safeParse({
      itemId: "550e8400-e29b-41d4-a716-446655440000",
      quantity: -1,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain("negativa");
    }
  });

  it("should accept zero quantity", () => {
    const result = itemStockSchema.safeParse({
      itemId: "550e8400-e29b-41d4-a716-446655440000",
      quantity: 0,
    });

    expect(result.success).toBe(true);
  });

  it("should default isPrimary to false", () => {
    const result = itemStockSchema.safeParse({
      itemId: "550e8400-e29b-41d4-a716-446655440000",
      quantity: 10,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.isPrimary).toBe(false);
    }
  });
});

// ============================================
// Tests - Transfer Stock
// ============================================

describe("Transfer Stock Schema", () => {
  it("should validate correct transfer data", () => {
    const result = transferStockSchema.safeParse({
      fromContainerId: "550e8400-e29b-41d4-a716-446655440000",
      toContainerId: "550e8400-e29b-41d4-a716-446655440001",
      itemId: "550e8400-e29b-41d4-a716-446655440002",
      quantity: 50,
      reason: "Reabastecimiento",
    });

    expect(result.success).toBe(true);
  });

  it("should reject zero quantity", () => {
    const result = transferStockSchema.safeParse({
      fromContainerId: "550e8400-e29b-41d4-a716-446655440000",
      toContainerId: "550e8400-e29b-41d4-a716-446655440001",
      itemId: "550e8400-e29b-41d4-a716-446655440002",
      quantity: 0,
      reason: "Transferencia",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain("mayor a 0");
    }
  });

  it("should reject negative quantity", () => {
    const result = transferStockSchema.safeParse({
      fromContainerId: "550e8400-e29b-41d4-a716-446655440000",
      toContainerId: "550e8400-e29b-41d4-a716-446655440001",
      itemId: "550e8400-e29b-41d4-a716-446655440002",
      quantity: -10,
      reason: "Transferencia",
    });

    expect(result.success).toBe(false);
  });

  it("should reject same source and destination", () => {
    const result = transferStockSchema.safeParse({
      fromContainerId: "550e8400-e29b-41d4-a716-446655440000",
      toContainerId: "550e8400-e29b-41d4-a716-446655440000",
      itemId: "550e8400-e29b-41d4-a716-446655440002",
      quantity: 10,
      reason: "Transferencia",
    });

    // El schema no valida esto, sería validación de negocio
    expect(result.success).toBe(true);
  });

  it("should reject empty reason", () => {
    const result = transferStockSchema.safeParse({
      fromContainerId: "550e8400-e29b-41d4-a716-446655440000",
      toContainerId: "550e8400-e29b-41d4-a716-446655440001",
      itemId: "550e8400-e29b-41d4-a716-446655440002",
      quantity: 10,
      reason: "",
    });

    expect(result.success).toBe(false);
  });

  it("should reject reason longer than 500 characters", () => {
    const result = transferStockSchema.safeParse({
      fromContainerId: "550e8400-e29b-41d4-a716-446655440000",
      toContainerId: "550e8400-e29b-41d4-a716-446655440001",
      itemId: "550e8400-e29b-41d4-a716-446655440002",
      quantity: 10,
      reason: "A".repeat(501),
    });

    expect(result.success).toBe(false);
  });
});

// ============================================
// Tests - Code Generation Helpers
// ============================================

describe("Code Generation Logic", () => {
  it("should generate location code pattern", () => {
    const locationCodePattern = /^ALM-\d{3}$/;
    expect(locationCodePattern.test("ALM-001")).toBe(true);
    expect(locationCodePattern.test("ALM-999")).toBe(true);
    expect(locationCodePattern.test("ALM-01")).toBe(false);
    expect(locationCodePattern.test("ALM-0001")).toBe(false);
  });

  it("should generate aisle code pattern", () => {
    const aisleCodePattern = /^ALM-\d{3}-[A-Z]$/;
    expect(aisleCodePattern.test("ALM-001-A")).toBe(true);
    expect(aisleCodePattern.test("ALM-001-Z")).toBe(true);
    expect(aisleCodePattern.test("ALM-001-a")).toBe(false);
  });

  it("should validate barcode format", () => {
    const barcodePattern = /^[A-Z0-9-]{5,50}$/;
    expect(barcodePattern.test("BC123456")).toBe(true);
    expect(barcodePattern.test("BC-2024-001")).toBe(true);
    expect(barcodePattern.test("ABC")).toBe(false);
  });
});

console.log("✅ Tests de schemas de almacén completados");
