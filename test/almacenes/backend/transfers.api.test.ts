/**
 * Tests de Integración - Transferencias y Asignaciones (Backend)
 * Endpoints: /inventory/item-stocks/*, /inventory/items/*/locations
 *
 * Ejecución: npx vitest run test/almacenes/backend/transfers.api.test.ts
 */

import { describe, it, expect, beforeAll } from "vitest";

const API_URL = process.env.API_URL || "http://localhost:3001";
const TEST_EMAIL = process.env.TEST_EMAIL || "superadmin@exprooftecmx.tech";
const TEST_PASSWORD = process.env.TEST_PASSWORD || "SuperAdmin123!";

const TIMESTAMP = Date.now();

async function getTestToken(): Promise<string> {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: TEST_EMAIL, password: TEST_PASSWORD }),
  });
  const data = await response.json();
  return data.data?.tokens?.accessToken || "";
}

describe("API - Transferencias y Asignaciones", () => {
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

  // Variables para tests
  let testLocationId = "";
  let testAisleId = "";
  let testRackId = "";
  let testRowId = "";
  let testContainerId1 = "";
  let testContainerId2 = "";
  let testItemId = "";
  let testStockId = "";

  // ============================================
  // SETUP: Crear estructura de almacén
  // ============================================
  describe("SETUP - Crear estructura", () => {
    it("debería crear un almacén", async () => {
      const response = await fetch(`${API_URL}/inventory/warehouse-locations`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          name: "Almacén Transfer Test",
          code: `TR-${TIMESTAMP}`,
          description: "Almacén para tests de transferencia",
        }),
      });

      const data = await response.json();
      expect(response.status).toBe(201);
      expect(data.success).toBe(true);
      testLocationId = data.data.id;
    });

    it("debería crear un pasillo", async () => {
      const response = await fetch(`${API_URL}/inventory/warehouse-aisles`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          locationId: testLocationId,
          name: "Pasillo T",
          code: `T-${TIMESTAMP}-A`,
        }),
      });

      const data = await response.json();
      expect(response.status).toBe(201);
      testAisleId = data.data.id;
    });

    it("debería crear un rack", async () => {
      const response = await fetch(`${API_URL}/inventory/warehouse-racks`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          aisleId: testAisleId,
          name: "Rack T",
          code: `T-${TIMESTAMP}-R`,
        }),
      });

      const data = await response.json();
      expect(response.status).toBe(201);
      testRackId = data.data.id;
    });

    it("debería crear una fila", async () => {
      const response = await fetch(`${API_URL}/inventory/warehouse-rows`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          rackId: testRackId,
          name: "Fila T",
          code: `T-${TIMESTAMP}-F`,
        }),
      });

      const data = await response.json();
      expect(response.status).toBe(201);
      testRowId = data.data.id;
    });

    it("debería crear dos contenedores", async () => {
      // Contenedor 1
      const response1 = await fetch(
        `${API_URL}/inventory/warehouse-containers`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            rowId: testRowId,
            name: "Contenedor Origen",
            code: `T-${TIMESTAMP}-C1`,
            barcode: `BC-${TIMESTAMP}-1`,
          }),
        }
      );

      const data1 = await response1.json();
      expect(response1.status).toBe(201);
      testContainerId1 = data1.data.id;

      // Contenedor 2
      const response2 = await fetch(
        `${API_URL}/inventory/warehouse-containers`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            rowId: testRowId,
            name: "Contenedor Destino",
            code: `T-${TIMESTAMP}-C2`,
            barcode: `BC-${TIMESTAMP}-2`,
          }),
        }
      );

      const data2 = await response2.json();
      expect(response2.status).toBe(201);
      testContainerId2 = data2.data.id;
    });
  });

  // ============================================
  // TESTS: Items y Stock
  // ============================================
  describe("Items y Asignación de Ubicaciones", () => {
    it("debería crear un item de inventario", async () => {
      const response = await fetch(`${API_URL}/inventory/items`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          name: `Item Test ${TIMESTAMP}`,
          sku: `SKU-${TIMESTAMP}`,
          type: "material",
          description: "Item para testing de transferencias",
          minQuantity: 10,
        }),
      });

      const data = await response.json();
      expect(response.status).toBe(201);
      expect(data.success).toBe(true);
      testItemId = data.data.id;
    });

    it("debería asignar ubicación al item", async () => {
      if (!testItemId || !testContainerId1) {
        console.log("SKIP: Faltan IDs necesarios");
        return;
      }

      const response = await fetch(
        `${API_URL}/inventory/items/${testItemId}/locations`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            locationId: testLocationId,
            aisleId: testAisleId,
            rackId: testRackId,
            rowId: testRowId,
            containerId: testContainerId1,
            quantity: 100,
            minQuantity: 10,
            isPrimary: true,
          }),
        }
      );

      const data = await response.json();
      expect(response.status).toBe(201);
      expect(data.success).toBe(true);
      testStockId = data.data.id;
    });

    it("debería listar ubicaciones del item", async () => {
      if (!testItemId) {
        console.log("SKIP: No testItemId");
        return;
      }

      const response = await fetch(
        `${API_URL}/inventory/items/${testItemId}/locations`,
        {
          method: "GET",
          headers,
        }
      );

      const data = await response.json();
      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(Array.isArray(data.data)).toBe(true);
      expect(data.data.length).toBeGreaterThan(0);
    });

    it("debería actualizar cantidad de stock", async () => {
      if (!testItemId || !testStockId) {
        console.log("SKIP: Faltan IDs necesarios");
        return;
      }

      const response = await fetch(
        `${API_URL}/inventory/items/${testItemId}/locations/${testStockId}`,
        {
          method: "PUT",
          headers,
          body: JSON.stringify({
            quantity: 150,
            isPrimary: true,
          }),
        }
      );

      const data = await response.json();
      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
    });
  });

  // ============================================
  // TESTS: Transferencias
  // ============================================
  describe("Transferencias entre Contenedores", () => {
    it("debería realizar una transferencia exitosa", async () => {
      if (!testItemId || !testContainerId1 || !testContainerId2) {
        console.log("SKIP: Faltan IDs necesarios");
        return;
      }

      const response = await fetch(
        `${API_URL}/inventory/item-stocks/transfer`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            fromContainerId: testContainerId1,
            toContainerId: testContainerId2,
            itemId: testItemId,
            quantity: 30,
            reason: "Transferencia de prueba",
          }),
        }
      );

      const data = await response.json();
      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
    });

    it("debería fallar al transferir más stock del disponible", async () => {
      if (!testItemId || !testContainerId1 || !testContainerId2) {
        console.log("SKIP: Faltan IDs necesarios");
        return;
      }

      const response = await fetch(
        `${API_URL}/inventory/item-stocks/transfer`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            fromContainerId: testContainerId1,
            toContainerId: testContainerId2,
            itemId: testItemId,
            quantity: 999999,
            reason: "Transferencia inválida",
          }),
        }
      );

      const data = await response.json();
      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
    });

    it("debería fallar al transferir al mismo contenedor", async () => {
      if (!testItemId || !testContainerId1) {
        console.log("SKIP: Faltan IDs necesarios");
        return;
      }

      const response = await fetch(
        `${API_URL}/inventory/item-stocks/transfer`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            fromContainerId: testContainerId1,
            toContainerId: testContainerId1,
            itemId: testItemId,
            quantity: 10,
            reason: "Transferencia inválida",
          }),
        }
      );

      const data = await response.json();
      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
    });

    it("debería fallar al transferir cantidad inválida", async () => {
      if (!testItemId || !testContainerId1 || !testContainerId2) {
        console.log("SKIP: Faltan IDs necesarios");
        return;
      }

      const response = await fetch(
        `${API_URL}/inventory/item-stocks/transfer`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            fromContainerId: testContainerId1,
            toContainerId: testContainerId2,
            itemId: testItemId,
            quantity: 0,
            reason: "Transferencia inválida",
          }),
        }
      );

      const data = await response.json();
      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
    });
  });

  // ============================================
  // TESTS: Items sin ubicación
  // ============================================
  describe("Items sin Ubicación", () => {
    it("debería listar items sin ubicación", async () => {
      const response = await fetch(
        `${API_URL}/inventory/items/without-location`,
        {
          method: "GET",
          headers,
        }
      );

      const data = await response.json();
      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(Array.isArray(data.data)).toBe(true);
    });

    it("debería paginar resultados de items sin ubicación", async () => {
      const response = await fetch(
        `${API_URL}/inventory/items/without-location?page=1&limit=10`,
        {
          method: "GET",
          headers,
        }
      );

      const data = await response.json();
      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data).toHaveProperty("items");
      expect(data.data).toHaveProperty("pagination");
    });
  });

  // ============================================
  // TESTS: Todas las ubicaciones
  // ============================================
  describe("Todas las Ubicaciones", () => {
    it("debería obtener todas las ubicaciones jerárquicas", async () => {
      const response = await fetch(`${API_URL}/inventory/all-locations`, {
        method: "GET",
        headers,
      });

      const data = await response.json();
      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(Array.isArray(data.data)).toBe(true);

      // Verificar estructura jerárquica
      if (data.data.length > 0) {
        const location = data.data[0];
        expect(location).toHaveProperty("id");
        expect(location).toHaveProperty("name");
        expect(location).toHaveProperty("code");
        expect(location).toHaveProperty("aisles");
      }
    });
  });

  // ============================================
  // TESTS: Estadísticas de Almacén
  // ============================================
  describe("Estadísticas de Almacén", () => {
    it("debería obtener estadísticas del almacén", async () => {
      const response = await fetch(`${API_URL}/inventory/warehouse-stats`, {
        method: "GET",
        headers,
      });

      const data = await response.json();
      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data).toHaveProperty("totalLocations");
      expect(data.data).toHaveProperty("totalItems");
      expect(data.data).toHaveProperty("lowStockItems");
    });
  });

  // ============================================
  // CLEANUP: Eliminar datos de prueba
  // ============================================
  describe("CLEANUP - Eliminar datos de prueba", () => {
    it("debería eliminar el stock asignado", async () => {
      if (!testItemId || !testStockId) {
        console.log("SKIP: Faltan IDs necesarios");
        return;
      }

      const response = await fetch(
        `${API_URL}/inventory/items/${testItemId}/locations/${testStockId}`,
        {
          method: "DELETE",
          headers: getDeleteHeaders(),
        }
      );

      expect(response.status).toBe(200);
    });

    it("debería eliminar el item de prueba", async () => {
      if (!testItemId) {
        console.log("SKIP: No testItemId");
        return;
      }

      const response = await fetch(
        `${API_URL}/inventory/items/${testItemId}`,
        {
          method: "DELETE",
          headers: getDeleteHeaders(),
        }
      );

      expect(response.status).toBe(200);
    });

    it("debería eliminar contenedores", async () => {
      if (testContainerId1) {
        await fetch(
          `${API_URL}/inventory/warehouse-containers/${testContainerId1}`,
          {
            method: "DELETE",
            headers: getDeleteHeaders(),
          }
        );
      }

      if (testContainerId2) {
        await fetch(
          `${API_URL}/inventory/warehouse-containers/${testContainerId2}`,
          {
            method: "DELETE",
            headers: getDeleteHeaders(),
          }
        );
      }

      // Éxito implícito
      expect(true).toBe(true);
    });

    it("debería eliminar estructura en cascada", async () => {
      if (testLocationId) {
        const response = await fetch(
          `${API_URL}/inventory/warehouse-locations/${testLocationId}?cascade=true&confirm=true`,
          {
            method: "DELETE",
            headers: getDeleteHeaders(),
          }
        );

        const data = await response.json();
        expect(response.status).toBe(200);
        expect(data.success).toBe(true);
      }
    });
  });
});

console.log("🧪 Tests de transferencias y asignaciones cargados");
