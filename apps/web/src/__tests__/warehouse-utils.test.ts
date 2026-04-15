/**
 * Tests Unitarios - Utilidades de Almacén (Frontend)
 * Funciones auxiliares para el módulo de almacén
 */

import { describe, it, expect } from "vitest";

// ============================================
// Tipos de datos
// ============================================

interface WarehouseLocation {
  id: string;
  name: string;
  code: string;
  aisles?: WarehouseAisle[];
}

interface WarehouseAisle {
  id: string;
  name: string;
  code: string;
  locationId: string;
  racks?: WarehouseRack[];
}

interface WarehouseRack {
  id: string;
  name: string;
  code: string;
  aisleId: string;
  rows?: WarehouseRow[];
}

interface WarehouseRow {
  id: string;
  name: string;
  code: string;
  rackId: string;
  containers?: WarehouseContainer[];
}

interface WarehouseContainer {
  id: string;
  name: string;
  code: string;
  rowId: string;
  barcode?: string;
}

// ============================================
// Funciones de utilidad
// ============================================

/**
 * Genera el path completo de una ubicación
 */
function getLocationPath(
  location: WarehouseLocation,
  aisle?: WarehouseAisle,
  rack?: WarehouseRack,
  row?: WarehouseRow,
  container?: WarehouseContainer,
): string {
  const parts = [location.name];
  if (aisle) parts.push(aisle.name);
  if (rack) parts.push(rack.name);
  if (row) parts.push(row.name);
  if (container) parts.push(container.name);
  return parts.join(" > ");
}

/**
 * Genera el código completo de una ubicación
 */
function getFullCode(
  location: WarehouseLocation,
  aisle?: WarehouseAisle,
  rack?: WarehouseRack,
  row?: WarehouseRow,
  container?: WarehouseContainer,
): string {
  const parts = [location.code];
  if (aisle) parts.push(aisle.code);
  if (rack) parts.push(rack.code);
  if (row) parts.push(row.code);
  if (container) parts.push(container.code);
  return parts.join("-");
}

/**
 * Cuenta el total de items en una ubicación jerárquica
 */
function countTotalChildren(location: WarehouseLocation): {
  aisles: number;
  racks: number;
  rows: number;
  containers: number;
} {
  let aisles = 0;
  let racks = 0;
  let rows = 0;
  let containers = 0;

  if (location.aisles) {
    aisles = location.aisles.length;
    for (const aisle of location.aisles) {
      if (aisle.racks) {
        racks += aisle.racks.length;
        for (const rack of aisle.racks) {
          if (rack.rows) {
            rows += rack.rows.length;
            for (const row of rack.rows) {
              if (row.containers) {
                containers += row.containers.length;
              }
            }
          }
        }
      }
    }
  }

  return { aisles, racks, rows, containers };
}

/**
 * Valida si un código de ubicación es único
 */
function isCodeUnique(
  code: string,
  existingCodes: string[],
  excludeCode?: string,
): boolean {
  const codesToCheck = excludeCode
    ? existingCodes.filter((c) => c !== excludeCode)
    : existingCodes;
  return !codesToCheck.includes(code);
}

/**
 * Genera un código sugerido para una nueva ubicación
 */
function generateSuggestedCode(
  prefix: string,
  existingCodes: string[],
): string {
  let counter = 1;
  let suggestedCode = `${prefix}-${String(counter).padStart(3, "0")}`;

  while (existingCodes.includes(suggestedCode)) {
    counter++;
    suggestedCode = `${prefix}-${String(counter).padStart(3, "0")}`;
  }

  return suggestedCode;
}

/**
 * Busca contenedores por código de barras
 */
function findContainerByBarcode(
  locations: WarehouseLocation[],
  barcode: string,
): WarehouseContainer | null {
  for (const location of locations) {
    if (location.aisles) {
      for (const aisle of location.aisles) {
        if (aisle.racks) {
          for (const rack of aisle.racks) {
            if (rack.rows) {
              for (const row of rack.rows) {
                if (row.containers) {
                  const container = row.containers.find(
                    (c) => c.barcode === barcode,
                  );
                  if (container) return container;
                }
              }
            }
          }
        }
      }
    }
  }
  return null;
}

/**
 * Formatea cantidad con unidad
 */
function formatQuantity(quantity: number, unit?: string): string {
  if (unit) {
    return `${quantity} ${unit}`;
  }
  return String(quantity);
}

/**
 * Verifica si el stock está por debajo del mínimo
 */
function isLowStock(quantity: number, minQuantity?: number): boolean {
  if (!minQuantity || minQuantity <= 0) return false;
  return quantity <= minQuantity;
}

/**
 * Calcula el porcentaje de ocupación
 */
function calculateOccupancyPercentage(current: number, max: number): number {
  if (max <= 0) return 0;
  return Math.min(100, Math.round((current / max) * 100));
}

// ============================================
// Tests
// ============================================

describe("Warehouse Utils - getLocationPath", () => {
  const location: WarehouseLocation = {
    id: "1",
    name: "Almacén Principal",
    code: "ALM-001",
  };

  const aisle: WarehouseAisle = {
    id: "2",
    name: "Pasillo A",
    code: "PAS-A",
    locationId: "1",
  };

  const rack: WarehouseRack = {
    id: "3",
    name: "Rack 1",
    code: "RACK-001",
    aisleId: "2",
  };

  const row: WarehouseRow = {
    id: "4",
    name: "Fila 1",
    code: "FILA-001",
    rackId: "3",
  };

  const container: WarehouseContainer = {
    id: "5",
    name: "Contenedor 1",
    code: "CONT-001",
    rowId: "4",
  };

  it("should generate path for location only", () => {
    const path = getLocationPath(location);
    expect(path).toBe("Almacén Principal");
  });

  it("should generate path for location and aisle", () => {
    const path = getLocationPath(location, aisle);
    expect(path).toBe("Almacén Principal > Pasillo A");
  });

  it("should generate full path", () => {
    const path = getLocationPath(location, aisle, rack, row, container);
    expect(path).toBe(
      "Almacén Principal > Pasillo A > Rack 1 > Fila 1 > Contenedor 1",
    );
  });
});

describe("Warehouse Utils - getFullCode", () => {
  const location: WarehouseLocation = {
    id: "1",
    name: "Almacén Principal",
    code: "ALM-001",
  };

  const aisle: WarehouseAisle = {
    id: "2",
    name: "Pasillo A",
    code: "A",
    locationId: "1",
  };

  const rack: WarehouseRack = {
    id: "3",
    name: "Rack 1",
    code: "R1",
    aisleId: "2",
  };

  it("should generate code for location only", () => {
    const code = getFullCode(location);
    expect(code).toBe("ALM-001");
  });

  it("should generate hierarchical code", () => {
    const code = getFullCode(location, aisle, rack);
    expect(code).toBe("ALM-001-A-R1");
  });
});

describe("Warehouse Utils - countTotalChildren", () => {
  it("should count children correctly", () => {
    const location: WarehouseLocation = {
      id: "1",
      name: "Almacén",
      code: "ALM-001",
      aisles: [
        {
          id: "a1",
          name: "Pasillo A",
          code: "A",
          locationId: "1",
          racks: [
            {
              id: "r1",
              name: "Rack 1",
              code: "R1",
              aisleId: "a1",
              rows: [
                {
                  id: "row1",
                  name: "Fila 1",
                  code: "F1",
                  rackId: "r1",
                  containers: [
                    { id: "c1", name: "C1", code: "C1", rowId: "row1" },
                    { id: "c2", name: "C2", code: "C2", rowId: "row1" },
                  ],
                },
              ],
            },
          ],
        },
      ],
    };

    const counts = countTotalChildren(location);
    expect(counts.aisles).toBe(1);
    expect(counts.racks).toBe(1);
    expect(counts.rows).toBe(1);
    expect(counts.containers).toBe(2);
  });

  it("should return zero for empty location", () => {
    const location: WarehouseLocation = {
      id: "1",
      name: "Almacén",
      code: "ALM-001",
    };

    const counts = countTotalChildren(location);
    expect(counts.aisles).toBe(0);
    expect(counts.racks).toBe(0);
    expect(counts.rows).toBe(0);
    expect(counts.containers).toBe(0);
  });
});

describe("Warehouse Utils - isCodeUnique", () => {
  const existingCodes = ["ALM-001", "ALM-002", "ALM-003"];

  it("should return true for unique code", () => {
    expect(isCodeUnique("ALM-004", existingCodes)).toBe(true);
  });

  it("should return false for duplicate code", () => {
    expect(isCodeUnique("ALM-001", existingCodes)).toBe(false);
  });

  it("should exclude code when checking", () => {
    expect(isCodeUnique("ALM-001", existingCodes, "ALM-001")).toBe(true);
  });
});

describe("Warehouse Utils - generateSuggestedCode", () => {
  it("should generate first code when empty", () => {
    const code = generateSuggestedCode("ALM", []);
    expect(code).toBe("ALM-001");
  });

  it("should generate next code in sequence", () => {
    const code = generateSuggestedCode("ALM", ["ALM-001", "ALM-002"]);
    expect(code).toBe("ALM-003");
  });

  it("should fill gaps in sequence", () => {
    const code = generateSuggestedCode("ALM", ["ALM-001", "ALM-003"]);
    expect(code).toBe("ALM-002");
  });
});

describe("Warehouse Utils - findContainerByBarcode", () => {
  const locations: WarehouseLocation[] = [
    {
      id: "1",
      name: "Almacén",
      code: "ALM-001",
      aisles: [
        {
          id: "a1",
          name: "Pasillo A",
          code: "A",
          locationId: "1",
          racks: [
            {
              id: "r1",
              name: "Rack 1",
              code: "R1",
              aisleId: "a1",
              rows: [
                {
                  id: "row1",
                  name: "Fila 1",
                  code: "F1",
                  rackId: "r1",
                  containers: [
                    {
                      id: "c1",
                      name: "C1",
                      code: "C1",
                      rowId: "row1",
                      barcode: "BC123",
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ];

  it("should find container by barcode", () => {
    const container = findContainerByBarcode(locations, "BC123");
    expect(container).not.toBeNull();
    expect(container?.id).toBe("c1");
  });

  it("should return null for non-existent barcode", () => {
    const container = findContainerByBarcode(locations, "BC999");
    expect(container).toBeNull();
  });

  it("should return null for empty locations", () => {
    const container = findContainerByBarcode([], "BC123");
    expect(container).toBeNull();
  });
});

describe("Warehouse Utils - formatQuantity", () => {
  it("should format with unit", () => {
    expect(formatQuantity(100, "pzas")).toBe("100 pzas");
  });

  it("should format without unit", () => {
    expect(formatQuantity(100)).toBe("100");
  });

  it("should handle zero", () => {
    expect(formatQuantity(0, "pzas")).toBe("0 pzas");
  });
});

describe("Warehouse Utils - isLowStock", () => {
  it("should return true when quantity is at min", () => {
    expect(isLowStock(10, 10)).toBe(true);
  });

  it("should return true when quantity is below min", () => {
    expect(isLowStock(5, 10)).toBe(true);
  });

  it("should return false when quantity is above min", () => {
    expect(isLowStock(15, 10)).toBe(false);
  });

  it("should return false when no minQuantity", () => {
    expect(isLowStock(5)).toBe(false);
  });

  it("should return false when minQuantity is zero", () => {
    expect(isLowStock(5, 0)).toBe(false);
  });
});

describe("Warehouse Utils - calculateOccupancyPercentage", () => {
  it("should calculate 50% occupancy", () => {
    expect(calculateOccupancyPercentage(50, 100)).toBe(50);
  });

  it("should calculate 100% occupancy", () => {
    expect(calculateOccupancyPercentage(100, 100)).toBe(100);
  });

  it("should cap at 100%", () => {
    expect(calculateOccupancyPercentage(150, 100)).toBe(100);
  });

  it("should return 0 for empty", () => {
    expect(calculateOccupancyPercentage(0, 100)).toBe(0);
  });

  it("should return 0 for invalid max", () => {
    expect(calculateOccupancyPercentage(50, 0)).toBe(0);
  });
});

console.log("✅ Tests de utilidades de almacén completados");
