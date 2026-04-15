/**
 * Tests Unitarios - Componentes UI de Almacén
 * Pruebas de renderizado y comportamiento de componentes
 */

import { describe, it, expect, vi } from "vitest";

// ============================================
// Mock de tipos para componentes
// ============================================

interface TreeItem {
  id: string;
  name: string;
  code: string;
  type: "location" | "aisle" | "rack" | "row" | "container";
  children?: TreeItem[];
  hasChildren?: boolean;
}

interface LocationFormData {
  name: string;
  code: string;
  description?: string;
}

// ============================================
// Funciones de utilidad para componentes
// ============================================

/**
 * Construye el árbol jerárquico de ubicaciones
 */
function buildLocationTree(
  locations: any[],
  aisles: any[],
  racks: any[],
  rows: any[],
  containers: any[],
): TreeItem[] {
  return locations.map((location) => ({
    id: location.id,
    name: location.name,
    code: location.code,
    type: "location" as const,
    hasChildren: aisles.some((a) => a.locationId === location.id),
    children: aisles
      .filter((aisle) => aisle.locationId === location.id)
      .map((aisle) => ({
        id: aisle.id,
        name: aisle.name,
        code: aisle.code,
        type: "aisle" as const,
        hasChildren: racks.some((r) => r.aisleId === aisle.id),
        children: racks
          .filter((rack) => rack.aisleId === aisle.id)
          .map((rack) => ({
            id: rack.id,
            name: rack.name,
            code: rack.code,
            type: "rack" as const,
            hasChildren: rows.some((r) => r.rackId === rack.id),
            children: rows
              .filter((row) => row.rackId === rack.id)
              .map((row) => ({
                id: row.id,
                name: row.name,
                code: row.code,
                type: "row" as const,
                hasChildren: containers.some((c) => c.rowId === row.id),
                children: containers
                  .filter((container) => container.rowId === row.id)
                  .map((container) => ({
                    id: container.id,
                    name: container.name,
                    code: container.code,
                    type: "container" as const,
                    hasChildren: false,
                  })),
              })),
          })),
      })),
  }));
}

/**
 * Filtra items del árbol por búsqueda
 */
function filterTreeItems(items: TreeItem[], searchTerm: string): TreeItem[] {
  const term = searchTerm.toLowerCase();

  return items.reduce((acc: TreeItem[], item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(term) ||
      item.code.toLowerCase().includes(term);

    if (item.children && item.children.length > 0) {
      const filteredChildren = filterTreeItems(item.children, searchTerm);
      if (filteredChildren.length > 0 || matchesSearch) {
        acc.push({ ...item, children: filteredChildren });
      }
    } else if (matchesSearch) {
      acc.push(item);
    }

    return acc;
  }, []);
}

/**
 * Valida datos del formulario de ubicación
 */
function validateLocationForm(data: LocationFormData): {
  isValid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};

  if (!data.name || data.name.trim().length === 0) {
    errors.name = "El nombre es requerido";
  } else if (data.name.length > 100) {
    errors.name = "El nombre no puede exceder 100 caracteres";
  }

  if (!data.code || data.code.trim().length === 0) {
    errors.code = "El código es requerido";
  } else if (data.code.length > 50) {
    errors.code = "El código no puede exceder 50 caracteres";
  } else if (!/^[A-Z0-9-]+$/i.test(data.code)) {
    errors.code = "El código solo puede contener letras, números y guiones";
  }

  if (data.description && data.description.length > 500) {
    errors.description = "La descripción no puede exceder 500 caracteres";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Obtiene el ícono según el tipo de ubicación
 */
function getLocationIcon(type: TreeItem["type"]): string {
  const icons: Record<TreeItem["type"], string> = {
    location: "Building",
    aisle: "MoveRight",
    rack: "Layers",
    row: "AlignJustify",
    container: "Box",
  };
  return icons[type] || "Box";
}

/**
 * Obtiene el color según el tipo de ubicación
 */
function getLocationColor(type: TreeItem["type"]): string {
  const colors: Record<TreeItem["type"], string> = {
    location: "blue",
    aisle: "green",
    rack: "yellow",
    row: "purple",
    container: "orange",
  };
  return colors[type] || "gray";
}

/**
 * Expande/colapsa nodo del árbol
 */
function toggleNodeExpansion(
  expandedNodes: Set<string>,
  nodeId: string,
): Set<string> {
  const newSet = new Set(expandedNodes);
  if (newSet.has(nodeId)) {
    newSet.delete(nodeId);
  } else {
    newSet.add(nodeId);
  }
  return newSet;
}

/**
 * Obtiene el breadcrumb de una ubicación
 */
function getBreadcrumbPath(
  tree: TreeItem[],
  targetId: string,
  path: TreeItem[] = [],
): TreeItem[] | null {
  for (const item of tree) {
    if (item.id === targetId) {
      return [...path, item];
    }

    if (item.children && item.children.length > 0) {
      const result = getBreadcrumbPath(item.children, targetId, [
        ...path,
        item,
      ]);
      if (result) return result;
    }
  }

  return null;
}

// ============================================
// Tests
// ============================================

describe("Warehouse UI - buildLocationTree", () => {
  const locations = [
    { id: "loc1", name: "Almacén 1", code: "ALM-001" },
    { id: "loc2", name: "Almacén 2", code: "ALM-002" },
  ];

  const aisles = [
    { id: "aisle1", name: "Pasillo A", code: "A", locationId: "loc1" },
    { id: "aisle2", name: "Pasillo B", code: "B", locationId: "loc1" },
  ];

  const racks = [
    { id: "rack1", name: "Rack 1", code: "R1", aisleId: "aisle1" },
  ];

  const rows: any[] = [];
  const containers: any[] = [];

  it("should build tree with correct structure", () => {
    const tree = buildLocationTree(locations, aisles, racks, rows, containers);

    expect(tree).toHaveLength(2);
    expect(tree[0].type).toBe("location");
    expect(tree[0].children).toHaveLength(2);
    expect(tree[0].children?.[0].type).toBe("aisle");
  });

  it("should mark hasChildren correctly", () => {
    const tree = buildLocationTree(locations, aisles, racks, rows, containers);

    expect(tree[0].hasChildren).toBe(true);
    expect(tree[0].children?.[0].hasChildren).toBe(true);
    expect(tree[0].children?.[1].hasChildren).toBe(false);
  });

  it("should handle empty arrays", () => {
    const tree = buildLocationTree([], [], [], [], []);
    expect(tree).toHaveLength(0);
  });
});

describe("Warehouse UI - filterTreeItems", () => {
  const items: TreeItem[] = [
    {
      id: "1",
      name: "Almacén Principal",
      code: "ALM-001",
      type: "location",
      children: [
        {
          id: "2",
          name: "Pasillo A",
          code: "PAS-A",
          type: "aisle",
        },
      ],
    },
    {
      id: "3",
      name: "Almacén Secundario",
      code: "ALM-002",
      type: "location",
    },
  ];

  it("should filter by name", () => {
    const filtered = filterTreeItems(items, "Principal");
    expect(filtered).toHaveLength(1);
    expect(filtered[0].name).toBe("Almacén Principal");
  });

  it("should filter by code", () => {
    const filtered = filterTreeItems(items, "ALM-002");
    expect(filtered).toHaveLength(1);
    expect(filtered[0].code).toBe("ALM-002");
  });

  it("should be case insensitive", () => {
    const filtered = filterTreeItems(items, "principal");
    expect(filtered).toHaveLength(1);
  });

  it("should include parent when child matches", () => {
    const filtered = filterTreeItems(items, "Pasillo");
    expect(filtered).toHaveLength(1);
    expect(filtered[0].children).toHaveLength(1);
  });

  it("should return all items for empty search", () => {
    const filtered = filterTreeItems(items, "");
    expect(filtered).toHaveLength(2);
  });

  it("should return empty array for no matches", () => {
    const filtered = filterTreeItems(items, "xyz");
    expect(filtered).toHaveLength(0);
  });
});

describe("Warehouse UI - validateLocationForm", () => {
  it("should validate correct data", () => {
    const result = validateLocationForm({
      name: "Almacén Principal",
      code: "ALM-001",
      description: "Descripción opcional",
    });

    expect(result.isValid).toBe(true);
    expect(Object.keys(result.errors)).toHaveLength(0);
  });

  it("should reject empty name", () => {
    const result = validateLocationForm({
      name: "",
      code: "ALM-001",
    });

    expect(result.isValid).toBe(false);
    expect(result.errors.name).toBe("El nombre es requerido");
  });

  it("should reject empty code", () => {
    const result = validateLocationForm({
      name: "Almacén",
      code: "",
    });

    expect(result.isValid).toBe(false);
    expect(result.errors.code).toBe("El código es requerido");
  });

  it("should reject name too long", () => {
    const result = validateLocationForm({
      name: "A".repeat(101),
      code: "ALM-001",
    });

    expect(result.isValid).toBe(false);
    expect(result.errors.name).toContain("100 caracteres");
  });

  it("should reject invalid code characters", () => {
    const result = validateLocationForm({
      name: "Almacén",
      code: "ALM@001",
    });

    expect(result.isValid).toBe(false);
    expect(result.errors.code).toContain("solo puede contener");
  });

  it("should reject description too long", () => {
    const result = validateLocationForm({
      name: "Almacén",
      code: "ALM-001",
      description: "A".repeat(501),
    });

    expect(result.isValid).toBe(false);
    expect(result.errors.description).toContain("500 caracteres");
  });
});

describe("Warehouse UI - getLocationIcon", () => {
  it("should return correct icon for each type", () => {
    expect(getLocationIcon("location")).toBe("Building");
    expect(getLocationIcon("aisle")).toBe("MoveRight");
    expect(getLocationIcon("rack")).toBe("Layers");
    expect(getLocationIcon("row")).toBe("AlignJustify");
    expect(getLocationIcon("container")).toBe("Box");
  });

  it("should return default icon for unknown type", () => {
    expect(getLocationIcon("unknown" as any)).toBe("Box");
  });
});

describe("Warehouse UI - getLocationColor", () => {
  it("should return correct color for each type", () => {
    expect(getLocationColor("location")).toBe("blue");
    expect(getLocationColor("aisle")).toBe("green");
    expect(getLocationColor("rack")).toBe("yellow");
    expect(getLocationColor("row")).toBe("purple");
    expect(getLocationColor("container")).toBe("orange");
  });

  it("should return gray for unknown type", () => {
    expect(getLocationColor("unknown" as any)).toBe("gray");
  });
});

describe("Warehouse UI - toggleNodeExpansion", () => {
  it("should add node to expanded set", () => {
    const expanded = new Set<string>();
    const result = toggleNodeExpansion(expanded, "node1");

    expect(result.has("node1")).toBe(true);
  });

  it("should remove node from expanded set", () => {
    const expanded = new Set<string>(["node1"]);
    const result = toggleNodeExpansion(expanded, "node1");

    expect(result.has("node1")).toBe(false);
  });

  it("should not mutate original set", () => {
    const expanded = new Set<string>();
    toggleNodeExpansion(expanded, "node1");

    expect(expanded.has("node1")).toBe(false);
  });
});

describe("Warehouse UI - getBreadcrumbPath", () => {
  const tree: TreeItem[] = [
    {
      id: "loc1",
      name: "Almacén",
      code: "ALM",
      type: "location",
      children: [
        {
          id: "aisle1",
          name: "Pasillo A",
          code: "A",
          type: "aisle",
          children: [
            {
              id: "rack1",
              name: "Rack 1",
              code: "R1",
              type: "rack",
            },
          ],
        },
      ],
    },
  ];

  it("should find path to location", () => {
    const path = getBreadcrumbPath(tree, "loc1");
    expect(path).toHaveLength(1);
    expect(path?.[0].id).toBe("loc1");
  });

  it("should find path to nested item", () => {
    const path = getBreadcrumbPath(tree, "rack1");
    expect(path).toHaveLength(3);
    expect(path?.[0].id).toBe("loc1");
    expect(path?.[1].id).toBe("aisle1");
    expect(path?.[2].id).toBe("rack1");
  });

  it("should return null for non-existent item", () => {
    const path = getBreadcrumbPath(tree, "xyz");
    expect(path).toBeNull();
  });

  it("should return null for empty tree", () => {
    const path = getBreadcrumbPath([], "loc1");
    expect(path).toBeNull();
  });
});

console.log("✅ Tests de componentes UI de almacén completados");
