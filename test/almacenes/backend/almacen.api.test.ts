/**
 * Tests de Integración - Módulo Almacén (Backend)
 * Endpoints: /inventory/warehouse-*
 *
 * Ejecución: npx vitest run test/almacenes/backend/almacen.api.test.ts
 */

import { describe, it, expect, beforeAll } from "vitest";

const API_URL = process.env.API_URL || "http://localhost:3001";
const TEST_EMAIL = process.env.TEST_EMAIL || "superadmin@exprooftecmx.tech";
const TEST_PASSWORD = process.env.TEST_PASSWORD || "SuperAdmin123!";

const TIMESTAMP = Date.now();
const TEST_CODE = `ALT-${TIMESTAMP}`;

function getUniqueCode(prefix: string): string {
  return `${prefix}-${TIMESTAMP}`;
}

async function getTestToken(): Promise<string> {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: TEST_EMAIL, password: TEST_PASSWORD }),
  });
  const data = await response.json();
  return data.data?.tokens?.accessToken || "";
}

interface WarehouseLocation {
  id: string;
  name: string;
  code: string;
}

interface WarehouseAisle {
  id: string;
  locationId: string;
  name: string;
  code: string;
}

interface WarehouseRack {
  id: string;
  aisleId: string;
  name: string;
  code: string;
}

interface WarehouseRow {
  id: string;
  rackId: string;
  name: string;
  code: string;
}

interface WarehouseContainer {
  id: string;
  rowId: string;
  name: string;
  code: string;
  barcode?: string;
}

describe("API - Módulo Almacén (Backend)", () => {
  let headers = {
    "Content-Type": "application/json",
    Authorization: "",
  };

  function getHeaders(): Record<string, string> {
    return { ...headers };
  }

  function getDeleteHeaders(): Record<string, string> {
    const h = getHeaders();
    delete h["Content-Type"];
    return h;
  }

  beforeAll(async () => {
    headers.Authorization = `Bearer ${await getTestToken()}`;
  });

  // Variables para tests encadenados
  let testLocationId = "";
  let testAisleId = "";
  let testRackId = "";
  let testRowId = "";
  let testContainerId = "";

  // ============================================
  // TEST 1: Crear Almacén (Location)
  // ============================================
  describe("POST /inventory/warehouse-locations", () => {
    it("debería crear un almacén exitosamente", async () => {
      const response = await fetch(`${API_URL}/inventory/warehouse-locations`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          name: "Almacén Test",
          code: TEST_CODE,
          description: "Almacén de pruebas unitarias",
        }),
      });

      const data = await response.json();
      console.log("CREATE LOCATION:", response.status, data);

      expect(response.status).toBe(201);
      expect(data.success).toBe(true);
      expect(data.data).toHaveProperty("id");

      testLocationId = (data as { data: { id: string } }).data.id;
    });

    it("debería fallar con código duplicado", async () => {
      const response = await fetch(`${API_URL}/inventory/warehouse-locations`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          name: "Almacén Duplicado",
          code: "1", // Código existente del primer almacén
        }),
      });

      const data = await response.json();
      console.log("DUPLICATE LOCATION:", response.status, data);

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
    });
  });

  // ============================================
  // TEST 2: Listar Almacenes
  // ============================================
  describe("GET /inventory/warehouse-locations", () => {
    it("debería listar todos los almacenes", async () => {
      const response = await fetch(`${API_URL}/inventory/warehouse-locations`, {
        method: "GET",
        headers,
      });

      const data = await response.json();
      console.log("LIST LOCATIONS:", response.status, data);

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(Array.isArray(data.data)).toBe(true);
    });
  });

  // ============================================
  // TEST 3: Actualizar Almacén
  // ============================================
  describe("PUT /inventory/warehouse-locations/:id", () => {
    it("debería actualizar un almacén", async () => {
      if (!testLocationId) {
        console.log("SKIP: No testLocationId available");
        return;
      }

      const response = await fetch(
        `${API_URL}/inventory/warehouse-locations/${testLocationId}`,
        {
          method: "PUT",
          headers,
          body: JSON.stringify({
            name: "Almacén Test Actualizado",
            description: "Descripción actualizada",
          }),
        },
      );

      const data = await response.json();
      console.log("UPDATE LOCATION:", response.status, data);

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
    });
  });

  // ============================================
  // TEST 4: Crear Pasillo (Aisle)
  // ============================================
  describe("POST /inventory/warehouse-aisles", () => {
    it("debería crear un pasillo exitosamente", async () => {
      if (!testLocationId) {
        console.log("SKIP: No testLocationId available");
        return;
      }

      const response = await fetch(`${API_URL}/inventory/warehouse-aisles`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          locationId: testLocationId,
          name: "Pasillo A",
          code: getUniqueCode("A"),
          description: "Pasillo de pruebas",
        }),
      });

      const data = await response.json();
      console.log("CREATE AISLE:", response.status, data);

      expect(response.status).toBe(201);
      expect(data.success).toBe(true);

      testAisleId = data.data.id;
    });
  });

  // ============================================
  // TEST 5: Listar Pasillos
  // ============================================
  describe("GET /inventory/warehouse-aisles", () => {
    it("debería listar todos los pasillos", async () => {
      const response = await fetch(
        `${API_URL}/inventory/warehouse-aisles?locationId=${testLocationId}`,
        {
          method: "GET",
          headers,
        },
      );

      const data = await response.json();
      console.log("LIST AISLES:", response.status, data);

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
    });
  });

  // ============================================
  // TEST 6: Crear Rack
  // ============================================
  describe("POST /inventory/warehouse-racks", () => {
    it("debería crear un rack exitosamente", async () => {
      if (!testAisleId) {
        console.log("SKIP: No testAisleId available");
        return;
      }

      const response = await fetch(`${API_URL}/inventory/warehouse-racks`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          aisleId: testAisleId,
          name: "Rack 1",
          code: getUniqueCode("R"),
          description: "Rack de pruebas",
        }),
      });

      const data = await response.json();
      console.log("CREATE RACK:", response.status, data);

      expect(response.status).toBe(201);
      expect(data.success).toBe(true);

      testRackId = data.data.id;
    });
  });

  // ============================================
  // TEST 7: Crear Fila (Row)
  // ============================================
  describe("POST /inventory/warehouse-rows", () => {
    it("debería crear una fila exitosamente", async () => {
      if (!testRackId) {
        console.log("SKIP: No testRackId available");
        return;
      }

      const response = await fetch(`${API_URL}/inventory/warehouse-rows`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          rackId: testRackId,
          name: "Fila 1",
          code: getUniqueCode("F"),
          description: "Fila de pruebas",
        }),
      });

      const data = await response.json();
      console.log("CREATE ROW:", response.status, data);

      expect(response.status).toBe(201);
      expect(data.success).toBe(true);

      testRowId = data.data.id;
    });
  });

  // ============================================
  // TEST 8: Crear Contenedor
  // ============================================
  describe("POST /inventory/warehouse-containers", () => {
    it("debería crear un contenedor exitosamente", async () => {
      if (!testRowId) {
        console.log("SKIP: No testRowId available");
        return;
      }

      const response = await fetch(
        `${API_URL}/inventory/warehouse-containers`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            rowId: testRowId,
            name: "Contenedor 1",
            code: getUniqueCode("C"),
            barcode: `BC-${TIMESTAMP}`,
          }),
        },
      );

      const data = await response.json();
      console.log("CREATE CONTAINER:", response.status, data);

      expect(response.status).toBe(201);
      expect(data.success).toBe(true);

      testContainerId = data.data.id;
    });
  });

  // ============================================
  // TEST 9: Obtener Contenedor
  // ============================================
  describe("GET /inventory/warehouse-containers/:id", () => {
    it("debería obtener un contenedor por ID", async () => {
      if (!testContainerId) {
        console.log("SKIP: No testContainerId available");
        return;
      }

      const response = await fetch(
        `${API_URL}/inventory/warehouse-containers/${testContainerId}`,
        {
          method: "GET",
          headers,
        },
      );

      const data = await response.json();
      console.log("GET CONTAINER:", response.status, data);

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
    });
  });

  // ============================================
  // TEST 10: Actualizar Contenedor
  // ============================================
  describe("PUT /inventory/warehouse-containers/:id", () => {
    it("debería actualizar un contenedor", async () => {
      if (!testContainerId) {
        console.log("SKIP: No testContainerId available");
        return;
      }

      const response = await fetch(
        `${API_URL}/inventory/warehouse-containers/${testContainerId}`,
        {
          method: "PUT",
          headers,
          body: JSON.stringify({
            name: "Contenedor 1 Actualizado",
            barcode: "BC-NEW-123",
          }),
        },
      );

      const data = await response.json();
      console.log("UPDATE CONTAINER:", response.status, data);

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
    });
  });

  // ============================================
  // TEST 11: Eliminar Contenedor
  // ============================================
  describe("DELETE /inventory/warehouse-containers/:id", () => {
    it("debería eliminar un contenedor", async () => {
      if (!testContainerId) {
        console.log("SKIP: No testContainerId available");
        return;
      }

      const response = await fetch(
        `${API_URL}/inventory/warehouse-containers/${testContainerId}`,
        {
          method: "DELETE",
          headers: getDeleteHeaders(),
        },
      );

      const data = await response.json();
      console.log("DELETE CONTAINER:", response.status, data);

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
    });
  });

  // ============================================
  // TEST 12: Eliminar Fila
  // ============================================
  describe("DELETE /inventory/warehouse-rows/:id", () => {
    it("debería eliminar una fila", async () => {
      if (!testRowId) {
        console.log("SKIP: No testRowId available");
        return;
      }

      const response = await fetch(
        `${API_URL}/inventory/warehouse-rows/${testRowId}`,
        {
          method: "DELETE",
          headers: getDeleteHeaders(),
        },
      );

      const data = await response.json();
      console.log("DELETE ROW:", response.status, data);

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
    });
  });

  // ============================================
  // TEST 13: Eliminar Rack
  // ============================================
  describe("DELETE /inventory/warehouse-racks/:id", () => {
    it("debería eliminar un rack", async () => {
      if (!testRackId) {
        console.log("SKIP: No testRackId available");
        return;
      }

      const response = await fetch(
        `${API_URL}/inventory/warehouse-racks/${testRackId}`,
        {
          method: "DELETE",
          headers: getDeleteHeaders(),
        },
      );

      const data = await response.json();
      console.log("DELETE RACK:", response.status, data);

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
    });
  });

  // ============================================
  // TEST 14: Eliminar Pasillo
  // ============================================
  describe("DELETE /inventory/warehouse-aisles/:id", () => {
    it("debería eliminar un pasillo", async () => {
      if (!testAisleId) {
        console.log("SKIP: No testAisleId available");
        return;
      }

      const response = await fetch(
        `${API_URL}/inventory/warehouse-aisles/${testAisleId}`,
        {
          method: "DELETE",
          headers: getDeleteHeaders(),
        },
      );

      const data = await response.json();
      console.log("DELETE AISLE:", response.status, data);

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
    });
  });

  // ============================================
  // TEST 15: Eliminar Almacén
  // ============================================
  describe("DELETE /inventory/warehouse-locations/:id", () => {
    it("debería eliminar un almacén", async () => {
      if (!testLocationId) {
        console.log("SKIP: No testLocationId available");
        return;
      }

      const response = await fetch(
        `${API_URL}/inventory/warehouse-locations/${testLocationId}`,
        {
          method: "DELETE",
          headers: getDeleteHeaders(),
        },
      );

      const data = await response.json();
      console.log("DELETE LOCATION:", response.status, data);

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
    });
  });

  // ============================================
  // TEST 16: Obtener todas las ubicaciones
  // ============================================
  describe("GET /inventory/all-locations", () => {
    it("debería obtener todas las ubicaciones para selector", async () => {
      const response = await fetch(`${API_URL}/inventory/all-locations`, {
        method: "GET",
        headers,
      });

      const data = await response.json();
      console.log("ALL LOCATIONS:", response.status, data);

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
    });
  });

  // ============================================
  // TEST 17: Validación - Error al eliminar con hijos
  // ============================================
  describe("DELETE con hijos - Validación", () => {
    let testLocationWithChildren = "";
    let testAisleWithRacks = "";

    beforeAll(async () => {
      const locationResp = await fetch(
        `${API_URL}/inventory/warehouse-locations`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            name: "Warehouse With Children",
            code: getUniqueCode("WC"),
            description: "Test location with children",
          }),
        },
      );
      const locData = await locationResp.json();
      testLocationWithChildren = locData.data.id;

      const aisleResp = await fetch(`${API_URL}/inventory/warehouse-aisles`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          locationId: testLocationWithChildren,
          name: "Aisle With Rack",
          code: getUniqueCode("AWR"),
        }),
      });
      const aisleData = await aisleResp.json();
      testAisleWithRacks = aisleData.data.id;

      const rackResp = await fetch(`${API_URL}/inventory/warehouse-racks`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          aisleId: testAisleWithRacks,
          name: "Rack 1",
          code: getUniqueCode("R1"),
        }),
      });
      await rackResp.json();
    });

    it("debería fallar al eliminar location con pasillos activos", async () => {
      const response = await fetch(
        `${API_URL}/inventory/warehouse-locations/${testLocationWithChildren}`,
        {
          method: "DELETE",
          headers: getDeleteHeaders(),
        },
      );

      const data = await response.json();
      console.log("DELETE WITH CHILDREN:", response.status, data);

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.error.code).toBe("HAS_CHILDREN");
    });

    it("debería fallar al eliminar pasillo con racks activos", async () => {
      const response = await fetch(
        `${API_URL}/inventory/warehouse-aisles/${testAisleWithRacks}`,
        {
          method: "DELETE",
          headers: getDeleteHeaders(),
        },
      );

      const data = await response.json();
      console.log("DELETE AISLE WITH RACKS:", response.status, data);

      expect(response.status).toBe(400);
      expect(data.error.code).toBe("HAS_CHILDREN");
    });
  });

  // ============================================
  // TEST 18: Eliminación en cascada
  // ============================================
  describe("DELETE en cascada", () => {
    let cascadeLocationId = "";
    let cascadeAisleId = "";
    let cascadeRackId = "";
    let cascadeRowId = "";
    let cascadeContainerId = "";

    it("debería crear estructura para cascade test", async () => {
      const locResp = await fetch(`${API_URL}/inventory/warehouse-locations`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          name: "Cascade Test",
          code: getUniqueCode("CT"),
        }),
      });
      const locData = await locResp.json();
      cascadeLocationId = locData.data.id;

      const aisleResp = await fetch(`${API_URL}/inventory/warehouse-aisles`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          locationId: cascadeLocationId,
          name: "Cascade Aisle",
          code: getUniqueCode("CA"),
        }),
      });
      const aisleData = await aisleResp.json();
      cascadeAisleId = aisleData.data.id;

      const rackResp = await fetch(`${API_URL}/inventory/warehouse-racks`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          aisleId: cascadeAisleId,
          name: "Cascade Rack",
          code: getUniqueCode("CR"),
        }),
      });
      const rackData = await rackResp.json();
      cascadeRackId = rackData.data.id;

      const rowResp = await fetch(`${API_URL}/inventory/warehouse-rows`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          rackId: cascadeRackId,
          name: "Cascade Row",
          code: getUniqueCode("CROW"),
        }),
      });
      const rowData = await rowResp.json();
      cascadeRowId = rowData.data.id;

      const containerResp = await fetch(
        `${API_URL}/inventory/warehouse-containers`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            rowId: cascadeRowId,
            name: "Cascade Container",
            code: getUniqueCode("CC"),
          }),
        },
      );
      const containerData = await containerResp.json();
      cascadeContainerId = containerData.data.id;

      console.log("Created cascade structure:", {
        locationId: cascadeLocationId,
        aisleId: cascadeAisleId,
        rackId: cascadeRackId,
        rowId: cascadeRowId,
        containerId: cascadeContainerId,
      });
    });

    it("debería eliminar container sin hijos directamente", async () => {
      const response = await fetch(
        `${API_URL}/inventory/warehouse-containers/${cascadeContainerId}`,
        {
          method: "DELETE",
          headers: getDeleteHeaders(),
        },
      );

      const data = await response.json();
      console.log("DELETE CONTAINER:", response.status, data);

      expect(response.status).toBe(200);
    });

    it("debería eliminar row sin hijos directamente", async () => {
      const response = await fetch(
        `${API_URL}/inventory/warehouse-rows/${cascadeRowId}`,
        {
          method: "DELETE",
          headers: getDeleteHeaders(),
        },
      );

      const data = await response.json();
      console.log("DELETE ROW:", response.status, data);

      expect(response.status).toBe(200);
    });

    it("debería eliminar rack sin hijos con cascade", async () => {
      const response = await fetch(
        `${API_URL}/inventory/warehouse-racks/${cascadeRackId}?cascade=true&confirm=true`,
        {
          method: "DELETE",
          headers: getDeleteHeaders(),
        },
      );

      const data = await response.json();
      console.log("DELETE RACK CASCADE:", response.status, data);

      expect(response.status).toBe(200);
    });

    it("debería eliminar location con pasillos en cascada", async () => {
      const response = await fetch(
        `${API_URL}/inventory/warehouse-locations/${cascadeLocationId}?cascade=true&confirm=true`,
        {
          method: "DELETE",
          headers: getDeleteHeaders(),
        },
      );

      const data = await response.json();
      console.log("CASCADE DELETE:", response.status, data);

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data.message).toContain("cascada");
    });
  });
});

console.log("🧪 Tests de integración ejecutados. Verificar salida上方.");
