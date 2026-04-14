import { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  listInventoryItemsHandler,
  getInventoryItemHandler,
  createInventoryItemHandler,
  updateInventoryItemHandler,
  deleteInventoryItemHandler,
  createInventoryMovementHandler,
  listInventoryMovementsHandler,
  listInventoryCategoriesHandler,
  listWarehousesHandler,
  getInventoryStatsHandler,
  uploadInventoryFileHandler,
  deleteInventoryFileHandler,
  setPrimaryImageHandler,
  getItemQRCodeHandler,
  restoreInventoryItemHandler,
  listDeletedItemsHandler,
  getItemAuditLogHandler,
  listInventoryUnitsHandler,
  createInventoryUnitHandler,
  updateInventoryUnitHandler,
  deleteInventoryUnitHandler,
  createInventoryCategoryHandler,
  updateInventoryCategoryHandler,
  deleteInventoryCategoryHandler,
  listWarehouseLocationsHandler,
  getWarehouseLocationHandler,
  createWarehouseLocationHandler,
  updateWarehouseLocationHandler,
  deleteWarehouseLocationHandler,
  listWarehouseAislesHandler,
  createWarehouseAisleHandler,
  updateWarehouseAisleHandler,
  deleteWarehouseAisleHandler,
  listWarehouseRacksHandler,
  createWarehouseRackHandler,
  updateWarehouseRackHandler,
  deleteWarehouseRackHandler,
  listWarehouseRowsHandler,
  createWarehouseRowHandler,
  updateWarehouseRowHandler,
  deleteWarehouseRowHandler,
  listWarehouseContainersHandler,
  getWarehouseContainerHandler,
  createWarehouseContainerHandler,
  updateWarehouseContainerHandler,
  deleteWarehouseContainerHandler,
  listItemStocksHandler,
  addItemStockHandler,
  updateItemStockHandler,
  deleteItemStockHandler,
  transferItemStockHandler,
  getItemLocationsHandler,
  assignItemLocationHandler,
  removeItemLocationHandler,
  updateItemLocationHandler,
  getAllLocationsHandler,
} from "./controller";
import { authenticateUser, requirePermission } from "../../plugins/auth";

export async function inventoryRoutes(fastify: FastifyInstance) {
  // Stats
  fastify.get(
    "/stats",
    { preHandler: [authenticateUser, requirePermission("inventory:read")] },
    getInventoryStatsHandler,
  );

  // File Upload
  fastify.post(
    "/items/:id/upload",
    { preHandler: [authenticateUser, requirePermission("inventory:update")] },
    uploadInventoryFileHandler,
  );

  fastify.delete(
    "/items/:id/files/:filename",
    { preHandler: [authenticateUser, requirePermission("inventory:update")] },
    deleteInventoryFileHandler,
  );

  fastify.put(
    "/items/:id/primary-image",
    { preHandler: [authenticateUser, requirePermission("inventory:update")] },
    setPrimaryImageHandler,
  );

  fastify.get(
    "/items/:id/qr",
    { preHandler: [authenticateUser, requirePermission("inventory:read")] },
    getItemQRCodeHandler,
  );

  fastify.get(
    "/items/:id/audit-log",
    { preHandler: [authenticateUser, requirePermission("inventory:read")] },
    getItemAuditLogHandler,
  );

  // Deleted items
  fastify.get(
    "/items-deleted",
    { preHandler: [authenticateUser, requirePermission("inventory:read")] },
    listDeletedItemsHandler,
  );

  fastify.post(
    "/items/:id/restore",
    { preHandler: [authenticateUser, requirePermission("inventory:delete")] },
    restoreInventoryItemHandler,
  );

  // Movements
  fastify.get(
    "/movements",
    { preHandler: [authenticateUser, requirePermission("inventory:read")] },
    listInventoryMovementsHandler,
  );

  fastify.post(
    "/movements",
    { preHandler: [authenticateUser, requirePermission("inventory:create")] },
    createInventoryMovementHandler,
  );

  // Categories (List, Create, Update, Delete)
  fastify.get(
    "/categories",
    { preHandler: [authenticateUser, requirePermission("inventory:read")] },
    listInventoryCategoriesHandler,
  );

  fastify.post(
    "/categories",
    { preHandler: [authenticateUser, requirePermission("inventory:create")] },
    createInventoryCategoryHandler,
  );

  fastify.put(
    "/categories/:id",
    { preHandler: [authenticateUser, requirePermission("inventory:update")] },
    updateInventoryCategoryHandler,
  );

  fastify.delete(
    "/categories/:id",
    { preHandler: [authenticateUser, requirePermission("inventory:delete")] },
    deleteInventoryCategoryHandler,
  );

  // Units (List, Create, Update, Delete)
  fastify.get(
    "/units",
    { preHandler: [authenticateUser, requirePermission("inventory:read")] },
    listInventoryUnitsHandler,
  );

  fastify.post(
    "/units",
    { preHandler: [authenticateUser, requirePermission("inventory:create")] },
    createInventoryUnitHandler,
  );

  fastify.put(
    "/units/:id",
    { preHandler: [authenticateUser, requirePermission("inventory:update")] },
    updateInventoryUnitHandler,
  );

  fastify.delete(
    "/units/:id",
    { preHandler: [authenticateUser, requirePermission("inventory:delete")] },
    deleteInventoryUnitHandler,
  );

  // Warehouses
  fastify.get(
    "/warehouses",
    { preHandler: [authenticateUser, requirePermission("inventory:read")] },
    listWarehousesHandler,
  );

  // Warehouse Locations (Almacén)
  fastify.get(
    "/warehouse-locations",
    { preHandler: [authenticateUser, requirePermission("inventory:read")] },
    listWarehouseLocationsHandler,
  );

  fastify.get(
    "/warehouse-locations/:id",
    { preHandler: [authenticateUser, requirePermission("inventory:read")] },
    getWarehouseLocationHandler,
  );

  fastify.post(
    "/warehouse-locations",
    { preHandler: [authenticateUser, requirePermission("inventory:create")] },
    createWarehouseLocationHandler,
  );

  fastify.put(
    "/warehouse-locations/:id",
    { preHandler: [authenticateUser, requirePermission("inventory:update")] },
    updateWarehouseLocationHandler,
  );

  fastify.delete(
    "/warehouse-locations/:id",
    {
      preHandler: [authenticateUser, requirePermission("inventory:delete")],
    },
    deleteWarehouseLocationHandler,
  );

  // Warehouse Aisles (Pasillos)
  fastify.get(
    "/warehouse-aisles",
    { preHandler: [authenticateUser, requirePermission("inventory:read")] },
    listWarehouseAislesHandler,
  );

  fastify.post(
    "/warehouse-aisles",
    { preHandler: [authenticateUser, requirePermission("inventory:create")] },
    createWarehouseAisleHandler,
  );

  fastify.put(
    "/warehouse-aisles/:id",
    { preHandler: [authenticateUser, requirePermission("inventory:update")] },
    updateWarehouseAisleHandler,
  );

  fastify.delete(
    "/warehouse-aisles/:id",
    {
      preHandler: [authenticateUser, requirePermission("inventory:delete")],
      schema: false,
    },
    deleteWarehouseAisleHandler,
  );

  // Warehouse Racks
  fastify.get(
    "/warehouse-racks",
    { preHandler: [authenticateUser, requirePermission("inventory:read")] },
    listWarehouseRacksHandler,
  );

  fastify.post(
    "/warehouse-racks",
    { preHandler: [authenticateUser, requirePermission("inventory:create")] },
    createWarehouseRackHandler,
  );

  fastify.put(
    "/warehouse-racks/:id",
    { preHandler: [authenticateUser, requirePermission("inventory:update")] },
    updateWarehouseRackHandler,
  );

  fastify.delete(
    "/warehouse-racks/:id",
    {
      preHandler: [authenticateUser, requirePermission("inventory:delete")],
      schema: false,
    },
    deleteWarehouseRackHandler,
  );

  // Warehouse Rows (Filas)
  fastify.get(
    "/warehouse-rows",
    { preHandler: [authenticateUser, requirePermission("inventory:read")] },
    listWarehouseRowsHandler,
  );

  fastify.post(
    "/warehouse-rows",
    { preHandler: [authenticateUser, requirePermission("inventory:create")] },
    createWarehouseRowHandler,
  );

  fastify.put(
    "/warehouse-rows/:id",
    { preHandler: [authenticateUser, requirePermission("inventory:update")] },
    updateWarehouseRowHandler,
  );

  fastify.delete(
    "/warehouse-rows/:id",
    {
      preHandler: [authenticateUser, requirePermission("inventory:delete")],
      schema: false,
    },
    deleteWarehouseRowHandler,
  );

  // Warehouse Containers (Contenedores)
  fastify.get(
    "/warehouse-containers",
    { preHandler: [authenticateUser, requirePermission("inventory:read")] },
    listWarehouseContainersHandler,
  );

  fastify.get(
    "/warehouse-containers/:id",
    { preHandler: [authenticateUser, requirePermission("inventory:read")] },
    getWarehouseContainerHandler,
  );

  fastify.post(
    "/warehouse-containers",
    { preHandler: [authenticateUser, requirePermission("inventory:create")] },
    createWarehouseContainerHandler,
  );

  fastify.put(
    "/warehouse-containers/:id",
    { preHandler: [authenticateUser, requirePermission("inventory:update")] },
    updateWarehouseContainerHandler,
  );

  fastify.delete(
    "/warehouse-containers/:id",
    {
      preHandler: [authenticateUser, requirePermission("inventory:delete")],
      schema: false,
    },
    deleteWarehouseContainerHandler,
  );

  // Item Location Stocks (Stock por ubicación)
  fastify.get(
    "/item-stocks",
    { preHandler: [authenticateUser, requirePermission("inventory:read")] },
    listItemStocksHandler,
  );

  fastify.post(
    "/item-stocks",
    { preHandler: [authenticateUser, requirePermission("inventory:create")] },
    addItemStockHandler,
  );

  fastify.put(
    "/item-stocks/:id",
    { preHandler: [authenticateUser, requirePermission("inventory:update")] },
    updateItemStockHandler,
  );

  fastify.delete(
    "/item-stocks/:id",
    { preHandler: [authenticateUser, requirePermission("inventory:delete")] },
    deleteItemStockHandler,
  );

  fastify.post(
    "/item-stocks/transfer",
    { preHandler: [authenticateUser, requirePermission("inventory:create")] },
    transferItemStockHandler,
  );

  fastify.get(
    "/items/:id/locations",
    { preHandler: [authenticateUser, requirePermission("inventory:read")] },
    getItemLocationsHandler,
  );

  // Item Locations - Asignar/actualizar/eliminar ubicaciones de un item (solo edición)
  fastify.post(
    "/items/:id/locations",
    { preHandler: [authenticateUser, requirePermission("inventory:update")] },
    assignItemLocationHandler,
  );

  fastify.put(
    "/items/:id/locations/:stockId",
    { preHandler: [authenticateUser, requirePermission("inventory:update")] },
    updateItemLocationHandler,
  );

  fastify.delete(
    "/items/:id/locations/:stockId",
    { preHandler: [authenticateUser, requirePermission("inventory:delete")] },
    removeItemLocationHandler,
  );

  // Todas las ubicaciones disponibles (para selector)
  fastify.get(
    "/all-locations",
    { preHandler: [authenticateUser, requirePermission("inventory:read")] },
    getAllLocationsHandler,
  );
}
