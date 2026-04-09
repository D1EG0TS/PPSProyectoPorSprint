import { FastifyInstance } from "fastify";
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

  // Categories
  fastify.get(
    "/categories",
    { preHandler: [authenticateUser, requirePermission("inventory:read")] },
    listInventoryCategoriesHandler,
  );

  // Warehouses
  fastify.get(
    "/warehouses",
    { preHandler: [authenticateUser, requirePermission("inventory:read")] },
    listWarehousesHandler,
  );
}
