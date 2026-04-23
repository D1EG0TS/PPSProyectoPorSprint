import { FastifyRequest, FastifyReply } from "fastify";
import prisma from "@exproof/db";

export async function listInventoryItemsHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const query = request.query as {
    page?: number | string;
    limit?: number | string;
    search?: string;
    type?: string;
    categoryId?: string;
    warehouseId?: string;
    lowStock?: boolean;
  };

  const {
    page = 1,
    limit = 20,
    search,
    type,
    categoryId,
    warehouseId,
    lowStock,
  } = query;

  const pageNumber = Math.max(1, Number(page) || 1);
  const limitNumber = Math.min(100, Math.max(1, Number(limit) || 20));

  const where: Record<string, unknown> = { isActive: true };

  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { sku: { contains: search, mode: "insensitive" } },
      { barcode: { contains: search, mode: "insensitive" } },
    ];
  }

  if (type) where.type = type;
  if (categoryId) where.categoryId = categoryId;

  const [total, items] = await Promise.all([
    prisma.inventoryItem.count({ where }),
    prisma.inventoryItem.findMany({
      where,
      include: {
        category: true,
      },
      skip: (pageNumber - 1) * limitNumber,
      take: limitNumber,
      orderBy: { name: "asc" },
    }),
  ]);

  return reply.send({
    success: true,
    data: {
      items,
      pagination: {
        page: pageNumber,
        limit: limitNumber,
        total,
        totalPages: Math.ceil(total / limitNumber),
      },
    },
  });
}

export async function getInventoryItemHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };

  const item = await prisma.inventoryItem.findUnique({
    where: { id },
    include: {
      category: true,
      movements: {
        take: 20,
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!item) {
    return reply.status(404).send({
      success: false,
      error: { code: "NOT_FOUND", message: "Item no encontrado" },
    });
  }

  return reply.send({ success: true, data: item });
}

export async function createInventoryItemHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const data = request.body as {
    name: string;
    sku: string;
    barcode?: string;
    description?: string;
    categoryId: string;
    subCategoryId?: string;
    type: string;
    unit: string;
    unitEquivalence?: number;
    minStock?: number;
    maxStock?: number;
    purchasePrice?: number;
    salePrice?: number;
    requiresTracking?: boolean;
    trackingType?: "BATCH" | "SERIAL";
    hasExpiration?: boolean;
    defaultShelfLife?: number;
    serialPattern?: string;
  };

  // Validaciones de seguimiento
  if (data.requiresTracking) {
    if (!data.trackingType) {
      return reply.status(400).send({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Debes especificar el tipo de seguimiento (BATCH o SERIAL)",
        },
      });
    }

    if (
      data.trackingType === "BATCH" &&
      data.hasExpiration &&
      (!data.defaultShelfLife || data.defaultShelfLife < 1)
    ) {
      return reply.status(400).send({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message:
            "Debes especificar la vida útil (en días) para lotes con caducidad",
        },
      });
    }
  }

  // Verificar que la categoría existe
  const category = await prisma.inventoryCategory.findUnique({
    where: { id: data.categoryId },
  });
  if (!category) {
    return reply.status(400).send({
      success: false,
      error: {
        code: "INVALID_CATEGORY",
        message: "La categoría seleccionada no existe",
      },
    });
  }

  // Verificar subcategoría si se proporciona
  if (data.subCategoryId) {
    const subCategory = await prisma.inventoryCategory.findUnique({
      where: { id: data.subCategoryId },
    });
    if (!subCategory || subCategory.parentId !== data.categoryId) {
      return reply.status(400).send({
        success: false,
        error: {
          code: "INVALID_SUBCATEGORY",
          message:
            "La subcategoría no existe o no pertenece a la categoría seleccionada",
        },
      });
    }
  }

  // Verificar SKU único
  const existingSku = await prisma.inventoryItem.findUnique({
    where: { sku: data.sku },
  });

  if (existingSku) {
    return reply.status(409).send({
      success: false,
      error: { code: "DUPLICATE_SKU", message: "El SKU ya existe" },
    });
  }

  // Crear el item
  const item = await prisma.inventoryItem.create({
    data: {
      name: data.name,
      sku: data.sku.toUpperCase(),
      barcode: data.barcode,
      description: data.description,
      categoryId: data.categoryId,
      subCategoryId: data.subCategoryId,
      type: data.type,
      unit: data.unit,
      unitEquivalence: data.unitEquivalence,
      minStock: data.minStock ?? 0,
      maxStock: data.maxStock,
      purchasePrice: data.purchasePrice,
      salePrice: data.salePrice,
      requiresTracking: data.requiresTracking ?? false,
      trackingType: data.trackingType,
      hasExpiration: data.hasExpiration ?? false,
      defaultShelfLife: data.defaultShelfLife,
      serialPattern: data.serialPattern,
      currentStock: 0,
      createdBy: request.user?.id,
    },
    include: { category: true, subCategory: true },
  });

  // Registrar en audit log
  await prisma.auditLog.create({
    data: {
      userId: request.user?.id,
      action: "ITEM_CREATED",
      entity: "InventoryItem",
      entityId: item.id,
      changes: {
        name: item.name,
        sku: item.sku,
        categoryId: item.categoryId,
        subCategoryId: item.subCategoryId,
        requiresTracking: item.requiresTracking,
        trackingType: item.trackingType,
      },
      ip: request.ip,
      userAgent: request.headers["user-agent"],
    },
  });

  return reply.status(201).send({ success: true, data: item });
}

export async function updateInventoryItemHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };
  const data = request.body as Partial<{
    name: string;
    barcode: string;
    description: string;
    categoryId: string;
    unit: string;
    unitEquivalence: number;
    minStock: number;
    maxStock: number;
    purchasePrice: number;
    salePrice: number;
    warehouseId: string;
    location: string;
    isActive: boolean;
    requiresTracking: boolean;
  }>;

  const item = await prisma.inventoryItem.update({
    where: { id },
    data: { ...data, updatedBy: request.user?.id },
    include: { category: true },
  });

  const originalItem = await prisma.inventoryItem.findUnique({ where: { id } });
  if (originalItem) {
    await prisma.auditLog.create({
      data: {
        userId: request.user?.id,
        action: "UPDATE",
        entity: "InventoryItem",
        entityId: id,
        changes: {
          before: {
            name: originalItem.name,
            stock: originalItem.currentStock,
          },
          after: {
            name: item.name,
            stock: item.currentStock,
          },
        },
        ip: request.ip,
        userAgent: request.headers["user-agent"],
      },
    });
  }

  return reply.send({ success: true, data: item });
}

export async function deleteInventoryItemHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };

  const item = await prisma.inventoryItem.findUnique({ where: { id } });
  if (!item) {
    return reply.status(404).send({
      success: false,
      error: { code: "NOT_FOUND", message: "Item no encontrado" },
    });
  }

  await prisma.inventoryItem.update({
    where: { id },
    data: {
      isActive: false,
      deletedAt: new Date(),
      deletedBy: request.user?.id,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: request.user?.id,
      action: "DELETE",
      entity: "InventoryItem",
      entityId: id,
      changes: {
        name: item.name,
        sku: item.sku,
        reason: "Eliminación lógica",
      },
      ip: request.ip,
      userAgent: request.headers["user-agent"],
    },
  });

  return reply.send({ success: true, message: "Item eliminado" });
}

export async function restoreInventoryItemHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };

  const item = await prisma.inventoryItem.findUnique({
    where: { id },
    include: { category: true },
  });
  if (!item) {
    return reply.status(404).send({
      success: false,
      error: { code: "NOT_FOUND", message: "Item no encontrado" },
    });
  }

  await prisma.inventoryItem.update({
    where: { id },
    data: {
      isActive: true,
      deletedAt: null,
      deletedBy: null,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: request.user?.id,
      action: "RESTORE",
      entity: "InventoryItem",
      entityId: id,
      changes: { name: item.name, sku: item.sku },
      ip: request.ip,
      userAgent: request.headers["user-agent"],
    },
  });

  return reply.send({ success: true, data: item });
}

export async function listDeletedItemsHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const query = request.query as {
    page?: number;
    limit?: number;
    type?: string;
    search?: string;
  };

  const { page = 1, limit = 20, type, search } = query;

  const where: Record<string, unknown> = {
    isActive: false,
    deletedAt: { not: null },
  };

  if (type) where.type = type;
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { sku: { contains: search, mode: "insensitive" } },
    ];
  }

  const [total, items] = await Promise.all([
    prisma.inventoryItem.count({ where }),
    prisma.inventoryItem.findMany({
      where,
      include: { category: true },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { deletedAt: "desc" },
    }),
  ]);

  return reply.send({
    success: true,
    data: {
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    },
  });
}

export async function createInventoryMovementHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const data = request.body as {
    type: string;
    itemId: string;
    quantity: number;
    fromWarehouseId?: string;
    toWarehouseId?: string;
    reference?: string;
    notes?: string;
    unitPrice?: number;
  };

  const item = await prisma.inventoryItem.findUnique({
    where: { id: data.itemId },
  });

  if (!item) {
    return reply.status(404).send({
      success: false,
      error: { code: "NOT_FOUND", message: "Item no encontrado" },
    });
  }

  if (data.type === "OUT" && item.currentStock < data.quantity) {
    return reply.status(400).send({
      success: false,
      error: { code: "INSUFFICIENT_STOCK", message: "Stock insuficiente" },
    });
  }

  const movement = await prisma.inventoryMovement.create({
    data: {
      ...data,
      totalPrice: data.unitPrice ? data.unitPrice * data.quantity : undefined,
      status: "APPLIED",
      appliedAt: new Date(),
      createdBy: request.user?.id,
    },
    include: { item: true },
  });

  let newStock = item.currentStock;
  if (data.type === "IN") newStock += data.quantity;
  else if (data.type === "OUT") newStock -= data.quantity;

  await prisma.inventoryItem.update({
    where: { id: data.itemId },
    data: { currentStock: newStock },
  });

  return reply.status(201).send({ success: true, data: movement });
}

export async function listInventoryCategoriesHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { type } = request.query as { type?: string };

  const where = type ? { type, isActive: true } : { isActive: true };

  const categories = await prisma.inventoryCategory.findMany({
    where,
    include: { children: true, _count: { select: { items: true } } },
    orderBy: { name: "asc" },
  });

  return reply.send({ success: true, data: categories });
}

export async function listWarehousesHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const warehouses = await prisma.inventoryWarehouse.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
  });

  return reply.send({ success: true, data: warehouses });
}

export async function listInventoryUnitsHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const units = await prisma.inventoryUnit.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
  });

  return reply.send({ success: true, data: units });
}

export async function createInventoryUnitHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const data = request.body as {
    name: string;
    abbreviation: string;
    type: string;
    isDefault?: boolean;
  };

  if (!data.name || !data.abbreviation || !data.type) {
    return reply.status(400).send({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Todos los campos son requeridos",
      },
    });
  }

  const existingUnit = await prisma.inventoryUnit.findUnique({
    where: { abbreviation: data.abbreviation },
  });

  if (existingUnit) {
    return reply.status(400).send({
      success: false,
      error: { code: "DUPLICATE", message: "La abreviatura ya existe" },
    });
  }

  if (data.isDefault) {
    await prisma.inventoryUnit.updateMany({
      where: { isDefault: true },
      data: { isDefault: false },
    });
  }

  const unit = await prisma.inventoryUnit.create({
    data,
  });

  return reply.send({ success: true, data: unit });
}

export async function updateInventoryUnitHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };
  const data = request.body as {
    name?: string;
    type?: string;
    isDefault?: boolean;
    isActive?: boolean;
  };

  const existingUnit = await prisma.inventoryUnit.findUnique({ where: { id } });
  if (!existingUnit) {
    return reply.status(404).send({
      success: false,
      error: { code: "NOT_FOUND", message: "Unidad no encontrada" },
    });
  }

  if (data.isDefault && !existingUnit.isDefault) {
    await prisma.inventoryUnit.updateMany({
      where: { isDefault: true },
      data: { isDefault: false },
    });
  }

  const unit = await prisma.inventoryUnit.update({
    where: { id },
    data,
  });

  return reply.send({ success: true, data: unit });
}

export async function deleteInventoryUnitHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };

  const itemsWithUnit = await prisma.inventoryItem.count({
    where: { unitId: id },
  });

  if (itemsWithUnit > 0) {
    await prisma.inventoryUnit.update({
      where: { id },
      data: { isActive: false },
    });
    return reply.send({
      success: true,
      message: "Unidad desactivada (hay items asociados)",
    });
  }

  await prisma.inventoryUnit.delete({ where: { id } });

  return reply.send({ success: true, message: "Unidad eliminada" });
}

export async function createInventoryCategoryHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const data = request.body as {
    name: string;
    slug: string;
    description?: string;
    type: string;
    parentId?: string;
  };

  if (!data.name || !data.slug || !data.type) {
    return reply.status(400).send({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Nombre, slug y tipo son requeridos",
      },
    });
  }

  const slug = data.slug
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");

  const existing = await prisma.inventoryCategory.findUnique({
    where: { slug },
  });
  if (existing) {
    return reply.status(400).send({
      success: false,
      error: { code: "DUPLICATE", message: "El slug ya existe" },
    });
  }

  if (data.parentId) {
    const parent = await prisma.inventoryCategory.findUnique({
      where: { id: data.parentId },
    });
    if (!parent) {
      return reply.status(400).send({
        success: false,
        error: { code: "NOT_FOUND", message: "Categoría padre no encontrada" },
      });
    }
  }

  const category = await prisma.inventoryCategory.create({
    data: {
      name: data.name,
      slug,
      description: data.description,
      type: data.type,
      parentId: data.parentId || null,
    },
  });

  return reply.send({ success: true, data: category });
}

export async function updateInventoryCategoryHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };
  const data = request.body as {
    name?: string;
    description?: string;
    parentId?: string | null;
    isActive?: boolean;
  };

  const existing = await prisma.inventoryCategory.findUnique({ where: { id } });
  if (!existing) {
    return reply.status(404).send({
      success: false,
      error: { code: "NOT_FOUND", message: "Categoría no encontrada" },
    });
  }

  if (data.parentId !== undefined && data.parentId !== null) {
    const parent = await prisma.inventoryCategory.findUnique({
      where: { id: data.parentId },
    });
    if (!parent) {
      return reply.status(400).send({
        success: false,
        error: { code: "NOT_FOUND", message: "Categoría padre no encontrada" },
      });
    }
    if (data.parentId === id) {
      return reply.status(400).send({
        success: false,
        error: {
          code: "INVALID",
          message: "Una categoría no puede ser padre de sí misma",
        },
      });
    }
  }

  const category = await prisma.inventoryCategory.update({
    where: { id },
    data: {
      name: data.name,
      description: data.description,
      parentId: data.parentId === null ? null : data.parentId,
      isActive: data.isActive,
    },
  });

  return reply.send({ success: true, data: category });
}

export async function deleteInventoryCategoryHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };

  const itemsCount = await prisma.inventoryItem.count({
    where: { categoryId: id },
  });

  const childrenCount = await prisma.inventoryCategory.count({
    where: { parentId: id },
  });

  if (itemsCount > 0 || childrenCount > 0) {
    await prisma.inventoryCategory.update({
      where: { id },
      data: { isActive: false },
    });
    return reply.send({
      success: true,
      message: "Categoría desactivada (tiene items o subcategorías asociadas)",
    });
  }

  await prisma.inventoryCategory.delete({ where: { id } });

  return reply.send({ success: true, message: "Categoría eliminada" });
}

export async function getInventoryStatsHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const allItems = await prisma.inventoryItem.findMany({
    where: { isActive: true },
    select: { currentStock: true, minStock: true },
  });

  const totalItems = allItems.length;
  const outOfStock = allItems.filter((i) => i.currentStock === 0).length;
  const lowStock = allItems.filter(
    (i) => i.currentStock > 0 && i.currentStock <= i.minStock,
  ).length;
  const totalWarehouses = await prisma.inventoryWarehouse.count({
    where: { isActive: true },
  });

  return reply.send({
    success: true,
    data: { totalItems, lowStock, outOfStock, totalWarehouses },
  });
}

export async function getWarehouseStatsHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const allItems = await prisma.inventoryItem.findMany({
    where: { isActive: true },
    select: {
      id: true,
      currentStock: true,
      minStock: true,
      name: true,
      sku: true,
    },
  });

  const totalItems = allItems.length;
  const outOfStock = allItems.filter((i) => i.currentStock === 0).length;
  const lowStock = allItems.filter(
    (i) => i.currentStock > 0 && i.currentStock <= i.minStock,
  ).length;
  const inStock = totalItems - outOfStock;

  const itemsWithLocation = await prisma.itemLocationStock.findMany({
    select: { itemId: true },
  });
  const itemsIdWithLoc = new Set(itemsWithLocation.map((i) => i.itemId));
  const itemsWithoutLocation = allItems.filter(
    (i) => !itemsIdWithLoc.has(i.id),
  ).length;

  const locations = await prisma.warehouseLocation.findMany({
    where: { isActive: true },
    include: {
      aisles: {
        where: { isActive: true },
        include: { racks: { where: { isActive: true } } },
      },
    },
  });
  const totalLocations = locations.length;
  const totalAisles = locations.reduce(
    (acc, l) => acc + (l.aisles?.length || 0),
    0,
  );
  const totalRacks = locations.reduce(
    (acc, l) =>
      acc + l.aisles?.reduce((a, r) => a + (r.racks?.length || 0), 0) || 0,
    0,
  );

  const stocksByLocation = await prisma.itemLocationStock.findMany({
    include: {
      container: {
        include: {
          row: {
            include: {
              rack: { include: { aisle: { include: { location: true } } } },
            },
          },
        },
      },
    },
  });

  const locationStockMap: Record<string, number> = {};
  stocksByLocation.forEach((s) => {
    if (s.container) {
      const locCode = s.container.row.rack.aisle.location.code;
      locationStockMap[locCode] = (locationStockMap[locCode] || 0) + s.quantity;
    }
  });

  const lowStockItems = allItems
    .filter((i) => i.currentStock > 0 && i.currentStock <= i.minStock)
    .slice(0, 10)
    .map((i) => ({
      id: i.id,
      name: i.name,
      sku: i.sku,
      stock: i.currentStock,
      minStock: i.minStock,
    }));

  return reply.send({
    success: true,
    data: {
      totalItems,
      outOfStock,
      lowStock,
      inStock,
      itemsWithoutLocation,
      locationsStats: { totalLocations, totalAisles, totalRacks },
      locationStockMap,
      lowStockItems,
    },
  });
}

export async function listInventoryMovementsHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const query = request.query as {
    page?: number;
    limit?: number;
    type?: string;
    itemId?: string;
    warehouseId?: string;
    startDate?: string;
    endDate?: string;
  };

  const {
    page = 1,
    limit = 20,
    type,
    itemId,
    warehouseId,
    startDate,
    endDate,
  } = query;

  const where: Record<string, unknown> = {};

  if (type) where.type = type;
  if (itemId) where.itemId = itemId;
  if (warehouseId) {
    where.OR = [
      { fromWarehouseId: warehouseId },
      { toWarehouseId: warehouseId },
    ];
  }
  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate)
      (where.createdAt as Record<string, Date>).gte = new Date(startDate);
    if (endDate)
      (where.createdAt as Record<string, Date>).lte = new Date(endDate);
  }

  const [total, movements] = await Promise.all([
    prisma.inventoryMovement.count({ where }),
    prisma.inventoryMovement.findMany({
      where,
      include: {
        item: { select: { id: true, name: true, sku: true, unit: true } },
        fromWarehouse: { select: { id: true, name: true, code: true } },
        toWarehouse: { select: { id: true, name: true, code: true } },
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return reply.send({
    success: true,
    data: {
      movements,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    },
  });
}

import path from "path";
import fs from "fs/promises";

const UPLOAD_DIR = path.join(process.cwd(), "uploads", "inventory");

export async function uploadInventoryFileHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };
  const data = request.body as {
    file?: unknown;
    type?: string;
    documentType?: string;
  };

  const item = await prisma.inventoryItem.findUnique({ where: { id } });
  if (!item) {
    return reply.status(404).send({
      success: false,
      error: { code: "NOT_FOUND", message: "Item no encontrado" },
    });
  }

  const file = data.file as {
    filename: string;
    mimetype: string;
    toBuffer: () => Promise<Buffer>;
  };

  if (!file || !file.filename) {
    return reply.status(400).send({
      success: false,
      error: {
        code: "NO_FILE",
        message: "No se ha proporcionado ningún archivo",
      },
    });
  }

  const allowedImages = ["image/jpeg", "image/png", "image/webp"];
  const allowedDocs = ["application/pdf"];
  const maxImageSize = 5 * 1024 * 1024;
  const maxDocSize = 10 * 1024 * 1024;

  const fileType = data.type || "image";
  const isImage = fileType === "image";
  const allowedTypes = isImage ? allowedImages : allowedDocs;
  const maxSize = isImage ? maxImageSize : maxDocSize;

  if (!allowedTypes.includes(file.mimetype)) {
    return reply.status(400).send({
      success: false,
      error: {
        code: "INVALID_TYPE",
        message: `Tipo de archivo no permitido: ${file.mimetype}`,
      },
    });
  }

  const ext = path.extname(file.filename).toLowerCase();
  const timestamp = Date.now();
  const newFilename = `${id}_${timestamp}${ext}`;
  const itemDir = path.join(UPLOAD_DIR, id);

  await fs.mkdir(itemDir, { recursive: true });

  const buffer = await file.toBuffer();
  if (buffer.length > maxSize) {
    return reply.status(400).send({
      success: false,
      error: {
        code: "FILE_TOO_LARGE",
        message: `El archivo excede el tamaño máximo de ${maxSize / 1024 / 1024}MB`,
      },
    });
  }

  const filePath = path.join(itemDir, newFilename);
  await fs.writeFile(filePath, buffer);

  const fileUrl = `/uploads/inventory/${id}/${newFilename}`;

  if (isImage) {
    const currentImages = (item.images as string[]) || [];
    if (currentImages.length >= 5) {
      await fs.unlink(filePath);
      return reply.status(400).send({
        success: false,
        error: { code: "MAX_IMAGES", message: "Máximo 5 imágenes por item" },
      });
    }

    const newImages = [...currentImages, fileUrl];
    const primaryImage = item.imageUrl || fileUrl;

    await prisma.inventoryItem.update({
      where: { id },
      data: {
        images: newImages,
        imageUrl: primaryImage,
        updatedBy: request.user?.id,
      },
    });

    return reply.send({
      success: true,
      data: { url: fileUrl, images: newImages, imageUrl: primaryImage },
    });
  } else {
    const currentDocs =
      (item.documents as Array<{ type: string; name: string; url: string }>) ||
      [];
    const docType = data.documentType || "other";

    const newDoc = { type: docType, name: file.filename, url: fileUrl };
    const newDocs = [...currentDocs, newDoc];

    await prisma.inventoryItem.update({
      where: { id },
      data: {
        documents: newDocs,
        updatedBy: request.user?.id,
      },
    });

    return reply.send({
      success: true,
      data: { url: fileUrl, documents: newDocs },
    });
  }
}

export async function deleteInventoryFileHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id, filename } = request.params as { id: string; filename: string };

  const item = await prisma.inventoryItem.findUnique({ where: { id } });
  if (!item) {
    return reply.status(404).send({
      success: false,
      error: { code: "NOT_FOUND", message: "Item no encontrado" },
    });
  }

  const filePath = path.join(UPLOAD_DIR, id, filename);

  try {
    await fs.unlink(filePath);
  } catch {
    return reply.status(404).send({
      success: false,
      error: { code: "FILE_NOT_FOUND", message: "Archivo no encontrado" },
    });
  }

  const decodedFilename = decodeURIComponent(filename);
  const currentImages = (item.images as string[]) || [];
  const currentDocs =
    (item.documents as Array<{ type: string; name: string; url: string }>) ||
    [];

  if (decodedFilename.includes("_")) {
    const newImages = currentImages.filter(
      (img) => !img.includes(decodedFilename),
    );
    const newImageUrl = newImages.length > 0 ? newImages[0] : null;

    await prisma.inventoryItem.update({
      where: { id },
      data: {
        images: newImages.length > 0 ? newImages : undefined,
        imageUrl: newImageUrl,
        updatedBy: request.user?.id,
      },
    });

    return reply.send({
      success: true,
      data: { images: newImages, imageUrl: newImageUrl },
    });
  } else {
    const newDocs = currentDocs.filter(
      (doc) => !doc.url.includes(decodedFilename),
    );

    await prisma.inventoryItem.update({
      where: { id },
      data: {
        documents: newDocs.length > 0 ? newDocs : undefined,
        updatedBy: request.user?.id,
      },
    });

    return reply.send({ success: true, data: { documents: newDocs } });
  }
}

export async function setPrimaryImageHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };
  const { imageUrl } = request.body as { imageUrl: string };

  const item = await prisma.inventoryItem.findUnique({ where: { id } });
  if (!item) {
    return reply.status(404).send({
      success: false,
      error: { code: "NOT_FOUND", message: "Item no encontrado" },
    });
  }

  const currentImages = (item.images as string[]) || [];
  if (!currentImages.includes(imageUrl)) {
    return reply.status(400).send({
      success: false,
      error: {
        code: "INVALID_IMAGE",
        message: "La imagen no pertenece a este item",
      },
    });
  }

  await prisma.inventoryItem.update({
    where: { id },
    data: {
      imageUrl: imageUrl,
      updatedBy: request.user?.id,
    },
  });

  return reply.send({ success: true, data: { imageUrl } });
}

import QRCode from "qrcode";
import JsBarcode from "jsbarcode";

export async function getItemQRCodeHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };

  const item = await prisma.inventoryItem.findUnique({
    where: { id },
    include: {
      category: true,
    },
  });

  if (!item) {
    return reply.status(404).send({
      success: false,
      error: { code: "NOT_FOUND", message: "Item no encontrado" },
    });
  }

  const qrData = JSON.stringify({
    sku: item.sku,
    name: item.name,
    category: item.category.name,
    stock: item.currentStock,
    unit: item.unit,
  });

  const qrCodeDataUrl = await QRCode.toDataURL(qrData, {
    width: 200,
    margin: 2,
    color: { dark: "#000000", light: "#ffffff" },
  });

  // Obtener ubicación principal del item
  const primaryLocation = await prisma.itemLocationStock.findFirst({
    where: { itemId: id, isPrimary: true },
    include: {
      container: {
        include: {
          row: {
            include: {
              rack: {
                include: {
                  aisle: { include: { location: true } },
                },
              },
            },
          },
        },
      },
      row: {
        include: {
          rack: {
            include: {
              aisle: { include: { location: true } },
            },
          },
        },
      },
    },
  });

  const locationStr = primaryLocation
    ? primaryLocation.container
      ? `${primaryLocation.container.row.rack.aisle.location.name} > ${primaryLocation.container.row.rack.aisle.name} > ${primaryLocation.container.row.rack.name} > ${primaryLocation.container.row.name} > ${primaryLocation.container.name}`
      : primaryLocation.row
        ? `${primaryLocation.row.rack.aisle.location.name} > ${primaryLocation.row.rack.aisle.name} > ${primaryLocation.row.rack.name} > ${primaryLocation.row.name}`
        : "Sin ubicación"
    : "Sin ubicación";

  return reply.send({
    success: true,
    data: {
      qrCode: qrCodeDataUrl,
      barcode: "",
      info: {
        sku: item.sku,
        name: item.name,
        category: item.category.name,
        location: locationStr,
        stock: item.currentStock,
        unit: item.unit,
        barcode: item.barcode,
      },
    },
  });
}

export async function getItemAuditLogHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };
  const query = request.query as { page?: number; limit?: number };

  const { page = 1, limit = 20 } = query;

  const item = await prisma.inventoryItem.findUnique({ where: { id } });
  if (!item) {
    return reply.status(404).send({
      success: false,
      error: { code: "NOT_FOUND", message: "Item no encontrado" },
    });
  }

  const [total, logs] = await Promise.all([
    prisma.auditLog.count({
      where: { entity: "InventoryItem", entityId: id },
    }),
    prisma.auditLog.findMany({
      where: { entity: "InventoryItem", entityId: id },
      include: { user: true },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return reply.send({
    success: true,
    data: {
      logs,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    },
  });
}

// ============================================================================
// WAREHOUSE - Ubicaciones (Almacén > Pasillo > Rack > Fila > Contenedor)
// ============================================================================

export async function listWarehouseLocationsHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const locations = await prisma.warehouseLocation.findMany({
    where: { isActive: true },
    include: {
      aisles: {
        where: { isActive: true },
        include: {
          racks: {
            where: { isActive: true },
            include: {
              rows: {
                where: { isActive: true },
                include: {
                  containers: {
                    where: { isActive: true },
                  },
                },
              },
            },
          },
        },
      },
    },
    orderBy: { name: "asc" },
  });

  return reply.send({ success: true, data: locations });
}

export async function getWarehouseLocationHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };

  const location = await prisma.warehouseLocation.findUnique({
    where: { id },
    include: {
      aisles: {
        where: { isActive: true },
        include: {
          racks: {
            where: { isActive: true },
            include: {
              rows: {
                where: { isActive: true },
                include: {
                  containers: { where: { isActive: true } },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!location) {
    return reply.status(404).send({
      success: false,
      error: { code: "NOT_FOUND", message: "Almacén no encontrado" },
    });
  }

  return reply.send({ success: true, data: location });
}

export async function createWarehouseLocationHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const data = request.body as {
    name: string;
    code: string;
    address?: string;
    description?: string;
  };

  const existing = await prisma.warehouseLocation.findUnique({
    where: { code: data.code },
  });

  if (existing) {
    return reply.status(400).send({
      success: false,
      error: { code: "DUPLICATE", message: "El código de almacén ya existe" },
    });
  }

  const location = await prisma.warehouseLocation.create({
    data,
  });

  return reply.status(201).send({ success: true, data: location });
}

export async function updateWarehouseLocationHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };
  const data = request.body as {
    name?: string;
    address?: string;
    description?: string;
  };

  const location = await prisma.warehouseLocation.update({
    where: { id },
    data,
  });

  return reply.send({ success: true, data: location });
}

export async function deleteWarehouseLocationHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };
  const query = request.query as Record<string, string>;
  const cascade = query?.cascade;
  const confirm = query?.confirm;

  request.log.info({ id, cascade, confirm, query }, "[DELETE LOCATION]");

  const location = await prisma.warehouseLocation.findUnique({ where: { id } });
  if (!location || !location.isActive) {
    request.log.warn(
      { id },
      "[DELETE LOCATION] Location not found or already deleted",
    );
    return reply.status(404).send({
      success: false,
      error: {
        code: "NOT_FOUND",
        message: "Almacén no encontrado o ya eliminado",
      },
    });
  }

  const allAisles = await prisma.warehouseAisle.findMany({
    where: { locationId: id },
    select: { id: true, isActive: true, name: true, code: true },
  });
  const aisles = allAisles.filter((a) => a.isActive);

  request.log.info(
    { aislesFound: aisles.length, allAisles: allAisles.length },
    "[DELETE LOCATION] Found aisles",
  );

  if (aisles.length > 0) {
    if (cascade === "true" && confirm === "true") {
      await prisma.$transaction([
        ...aisles.map((aisle) =>
          prisma.warehouseAisle.update({
            where: { id: aisle.id },
            data: { isActive: false },
          }),
        ),
      ]);

      await prisma.warehouseLocation.update({
        where: { id },
        data: { isActive: false },
      });

      return reply.send({
        success: true,
        data: {
          message: `Almacén y ${aisles.length} pasillo(s) eliminado(s) en cascada`,
          cascadeDeleted: { aisles: aisles.length },
        },
      });
    }

    return reply.status(400).send({
      success: false,
      error: {
        code: "HAS_CHILDREN",
        message: `No se puede eliminar: tiene ${aisles.length} pasillo(s) activo(s)`,
        details: { aisles },
      },
    });
  }

  await prisma.warehouseLocation.update({
    where: { id },
    data: { isActive: false },
  });

  return reply.send({ success: true, data: { message: "Almacén eliminado" } });
}

// ==== Pasillos (Aisles) ====

export async function listWarehouseAislesHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { locationId } = request.query as { locationId?: string };

  const where = locationId
    ? { locationId, isActive: true }
    : { isActive: true };

  const aisles = await prisma.warehouseAisle.findMany({
    where,
    include: {
      location: true,
      racks: {
        where: { isActive: true },
        include: {
          rows: {
            where: { isActive: true },
            include: {
              containers: { where: { isActive: true } },
            },
          },
        },
      },
    },
    orderBy: { code: "asc" },
  });

  return reply.send({ success: true, data: aisles });
}

export async function createWarehouseAisleHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const data = request.body as {
    locationId: string;
    name: string;
    code: string;
    description?: string;
  };

  const existing = await prisma.warehouseAisle.findUnique({
    where: { code: data.code },
  });

  if (existing) {
    return reply.status(400).send({
      success: false,
      error: { code: "DUPLICATE", message: "El código de pasillo ya existe" },
    });
  }

  const aisle = await prisma.warehouseAisle.create({ data });

  return reply.status(201).send({ success: true, data: aisle });
}

export async function updateWarehouseAisleHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };
  const data = request.body as {
    name?: string;
    description?: string;
  };

  const aisle = await prisma.warehouseAisle.update({
    where: { id },
    data,
  });

  return reply.send({ success: true, data: aisle });
}

export async function deleteWarehouseAisleHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };
  const { cascade, confirm } = request.query as {
    cascade?: string;
    confirm?: string;
  };

  const racks = await prisma.warehouseRack.findMany({
    where: { aisleId: id, isActive: true },
    select: { id: true, name: true, code: true },
  });

  if (racks.length > 0) {
    if (cascade === "true" && confirm === "true") {
      await prisma.$transaction([
        ...racks.map((rack) =>
          prisma.warehouseRack.update({
            where: { id: rack.id },
            data: { isActive: false },
          }),
        ),
      ]);

      await prisma.warehouseAisle.update({
        where: { id },
        data: { isActive: false },
      });

      return reply.send({
        success: true,
        data: {
          message: `Pasillo y ${racks.length} rack(s) eliminado(s) en cascada`,
          cascadeDeleted: { racks: racks.length },
        },
      });
    }

    return reply.status(400).send({
      success: false,
      error: {
        code: "HAS_CHILDREN",
        message: `No se puede eliminar: tiene ${racks.length} rack(s) activo(s)`,
        details: { racks },
      },
    });
  }

  await prisma.warehouseAisle.update({
    where: { id },
    data: { isActive: false },
  });

  return reply.send({ success: true, data: { message: "Pasillo eliminado" } });
}

// ==== Racks ====

export async function listWarehouseRacksHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { aisleId } = request.query as { aisleId?: string };

  const where = aisleId ? { aisleId, isActive: true } : { isActive: true };

  const racks = await prisma.warehouseRack.findMany({
    where,
    include: {
      aisle: { include: { location: true } },
      rows: {
        where: { isActive: true },
        include: {
          containers: { where: { isActive: true } },
        },
      },
    },
    orderBy: { code: "asc" },
  });

  return reply.send({ success: true, data: racks });
}

export async function createWarehouseRackHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const data = request.body as {
    aisleId: string;
    name: string;
    code: string;
    description?: string;
  };

  const existing = await prisma.warehouseRack.findUnique({
    where: { code: data.code },
  });

  if (existing) {
    return reply.status(400).send({
      success: false,
      error: { code: "DUPLICATE", message: "El código de rack ya existe" },
    });
  }

  const rack = await prisma.warehouseRack.create({ data });

  return reply.status(201).send({ success: true, data: rack });
}

export async function updateWarehouseRackHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };
  const data = request.body as {
    name?: string;
    description?: string;
  };

  const rack = await prisma.warehouseRack.update({
    where: { id },
    data,
  });

  return reply.send({ success: true, data: rack });
}

export async function deleteWarehouseRackHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };
  const { cascade, confirm } = request.query as {
    cascade?: string;
    confirm?: string;
  };

  const rows = await prisma.warehouseRow.findMany({
    where: { rackId: id, isActive: true },
    select: { id: true, name: true, code: true },
  });

  if (rows.length > 0) {
    if (cascade === "true" && confirm === "true") {
      await prisma.$transaction([
        ...rows.map((row) =>
          prisma.warehouseRow.update({
            where: { id: row.id },
            data: { isActive: false },
          }),
        ),
      ]);

      await prisma.warehouseRack.update({
        where: { id },
        data: { isActive: false },
      });

      return reply.send({
        success: true,
        data: {
          message: `Rack y ${rows.length} fila(s) eliminada(s) en cascada`,
          cascadeDeleted: { rows: rows.length },
        },
      });
    }

    return reply.status(400).send({
      success: false,
      error: {
        code: "HAS_CHILDREN",
        message: `No se puede eliminar: tiene ${rows.length} fila(s) activa(s)`,
        details: { rows },
      },
    });
  }

  await prisma.warehouseRack.update({
    where: { id },
    data: { isActive: false },
  });

  return reply.send({ success: true, data: { message: "Rack eliminado" } });
}

// ==== Filas (Rows) ====

export async function listWarehouseRowsHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { rackId } = request.query as { rackId?: string };

  const where = rackId ? { rackId, isActive: true } : { isActive: true };

  const rows = await prisma.warehouseRow.findMany({
    where,
    include: {
      rack: { include: { aisle: { include: { location: true } } } },
      containers: { where: { isActive: true } },
    },
    orderBy: { code: "asc" },
  });

  return reply.send({ success: true, data: rows });
}

export async function createWarehouseRowHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const data = request.body as {
    rackId: string;
    name: string;
    code: string;
    description?: string;
  };

  const existing = await prisma.warehouseRow.findUnique({
    where: { code: data.code },
  });

  if (existing) {
    return reply.status(400).send({
      success: false,
      error: { code: "DUPLICATE", message: "El código de fila ya existe" },
    });
  }

  const row = await prisma.warehouseRow.create({ data });

  return reply.status(201).send({ success: true, data: row });
}

export async function updateWarehouseRowHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };
  const data = request.body as {
    name?: string;
    description?: string;
  };

  const row = await prisma.warehouseRow.update({
    where: { id },
    data,
  });

  return reply.send({ success: true, data: row });
}

export async function deleteWarehouseRowHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };
  const { cascade, confirm } = request.query as {
    cascade?: string;
    confirm?: string;
  };

  const containers = await prisma.warehouseContainer.findMany({
    where: { rowId: id, isActive: true },
    select: { id: true, name: true, code: true },
  });

  if (containers.length > 0) {
    if (cascade === "true" && confirm === "true") {
      await prisma.$transaction([
        ...containers.map((container) =>
          prisma.warehouseContainer.update({
            where: { id: container.id },
            data: { isActive: false },
          }),
        ),
      ]);

      await prisma.warehouseRow.update({
        where: { id },
        data: { isActive: false },
      });

      return reply.send({
        success: true,
        data: {
          message: `Fila y ${containers.length} contenedor(es) eliminado(s) en cascada`,
          cascadeDeleted: { containers: containers.length },
        },
      });
    }

    return reply.status(400).send({
      success: false,
      error: {
        code: "HAS_CHILDREN",
        message: `No se puede eliminar: tiene ${containers.length} contenedor(es) activo(s)`,
        details: { containers },
      },
    });
  }

  await prisma.warehouseRow.update({
    where: { id },
    data: { isActive: false },
  });

  return reply.send({ success: true, data: { message: "Fila eliminada" } });
}

// ==== Contenedores ====

export async function listWarehouseContainersHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { rowId } = request.query as { rowId?: string };

  const where = rowId ? { rowId, isActive: true } : { isActive: true };

  const containers = await prisma.warehouseContainer.findMany({
    where,
    include: {
      row: {
        include: {
          rack: { include: { aisle: { include: { location: true } } } },
        },
      },
      stocks: {
        include: { item: true },
      },
    },
    orderBy: { code: "asc" },
  });

  return reply.send({ success: true, data: containers });
}

export async function getWarehouseContainerHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };

  const container = await prisma.warehouseContainer.findUnique({
    where: { id },
    include: {
      row: {
        include: {
          rack: { include: { aisle: { include: { location: true } } } },
        },
      },
      stocks: {
        include: { item: { include: { category: true } } },
      },
    },
  });

  if (!container) {
    return reply.status(404).send({
      success: false,
      error: { code: "NOT_FOUND", message: "Contenedor no encontrado" },
    });
  }

  return reply.send({ success: true, data: container });
}

export async function createWarehouseContainerHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const data = request.body as {
    rowId: string;
    name: string;
    code: string;
    barcode?: string;
    description?: string;
  };

  const existing = await prisma.warehouseContainer.findUnique({
    where: { code: data.code },
  });

  if (existing) {
    return reply.status(400).send({
      success: false,
      error: {
        code: "DUPLICATE",
        message: "El código de contenedor ya existe",
      },
    });
  }

  const container = await prisma.warehouseContainer.create({ data });

  return reply.status(201).send({ success: true, data: container });
}

export async function updateWarehouseContainerHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };
  const data = request.body as {
    name?: string;
    barcode?: string;
    description?: string;
  };

  const container = await prisma.warehouseContainer.update({
    where: { id },
    data,
  });

  return reply.send({ success: true, data: container });
}

export async function deleteWarehouseContainerHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };

  const stocks = await prisma.itemLocationStock.findMany({
    where: { containerId: id },
  });

  const stocksWithQuantity = stocks.filter((s) => s.quantity > 0);

  if (stocksWithQuantity.length > 0) {
    return reply.status(400).send({
      success: false,
      error: {
        code: "HAS_STOCK",
        message: `No se puede eliminar: tiene ${stocksWithQuantity.length} item(s) con stock`,
        details: { stocks: stocksWithQuantity.length },
      },
    });
  }

  await prisma.warehouseContainer.update({
    where: { id },
    data: { isActive: false },
  });

  return reply.send({
    success: true,
    data: { message: "Contenedor eliminado" },
  });
}

// ==== Stock por Ubicación ====

export async function listItemStocksHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { itemId, containerId } = request.query as {
    itemId?: string;
    containerId?: string;
  };

  const where: Record<string, unknown> = {};
  if (itemId) where.itemId = itemId;
  if (containerId) where.containerId = containerId;

  const stocks = await prisma.itemLocationStock.findMany({
    where,
    include: {
      item: { include: { category: true } },
      container: {
        include: {
          row: {
            include: {
              rack: {
                include: {
                  aisle: { include: { location: true } },
                },
              },
            },
          },
        },
      },
    },
  });

  return reply.send({ success: true, data: stocks });
}

export async function addItemStockHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const data = request.body as {
    itemId: string;
    containerId: string;
    quantity: number;
    minQuantity?: number;
  };

  const existing = await prisma.itemLocationStock.findFirst({
    where: { itemId: data.itemId, containerId: data.containerId },
  });

  if (existing) {
    const updated = await prisma.itemLocationStock.update({
      where: { id: existing.id },
      data: {
        quantity: existing.quantity + data.quantity,
        minQuantity: data.minQuantity ?? existing.minQuantity,
      },
    });
    return reply.send({ success: true, data: updated });
  }

  const stock = await prisma.itemLocationStock.create({
    data: {
      itemId: data.itemId,
      containerId: data.containerId,
      quantity: data.quantity,
      minQuantity: data.minQuantity,
      rowId: undefined,
      rackId: undefined,
      aisleId: undefined,
      locationId: undefined,
    },
  });

  return reply.status(201).send({ success: true, data: stock });
}

export async function updateItemStockHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };
  const data = request.body as {
    quantity?: number;
    minQuantity?: number;
  };

  const stock = await prisma.itemLocationStock.update({
    where: { id },
    data,
  });

  return reply.send({ success: true, data: stock });
}

export async function deleteItemStockHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };

  await prisma.itemLocationStock.delete({ where: { id } });

  return reply.send({ success: true, data: { message: "Stock eliminado" } });
}

export async function transferItemStockHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const data = request.body as {
    itemId: string;
    fromContainerId: string;
    toContainerId: string;
    quantity: number;
  };

  const fromStock = await prisma.itemLocationStock.findFirst({
    where: { itemId: data.itemId, containerId: data.fromContainerId },
  });

  if (!fromStock || fromStock.quantity < data.quantity) {
    return reply.status(400).send({
      success: false,
      error: { code: "INSUFFICIENT", message: "Stock insuficiente en origen" },
    });
  }

  const result = await prisma.$transaction(async (tx) => {
    const updatedFrom = await tx.itemLocationStock.update({
      where: { id: fromStock.id },
      data: { quantity: fromStock.quantity - data.quantity },
    });

    const toStock = await tx.itemLocationStock.findFirst({
      where: { itemId: data.itemId, containerId: data.toContainerId },
    });

    if (toStock) {
      await tx.itemLocationStock.update({
        where: { id: toStock.id },
        data: { quantity: toStock.quantity + data.quantity },
      });
    } else {
      await tx.itemLocationStock.create({
        data: {
          itemId: data.itemId,
          containerId: data.toContainerId,
          quantity: data.quantity,
        },
      });
    }

    return updatedFrom;
  });

  return reply.send({ success: true, data: result });
}

export async function getItemLocationsHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };

  const stocks = await prisma.itemLocationStock.findMany({
    where: { itemId: id },
    include: {
      container: {
        include: {
          row: {
            include: {
              rack: {
                include: {
                  aisle: { include: { location: true } },
                },
              },
            },
          },
        },
      },
      location: true,
      aisle: { include: { location: true } },
      rack: { include: { aisle: { include: { location: true } } } },
      row: {
        include: {
          rack: { include: { aisle: { include: { location: true } } } },
        },
      },
    },
  });

  return reply.send({ success: true, data: stocks });
}

// Asignar ubicación a un item (solo en edición, no en creación)
export async function assignItemLocationHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };
  const data = request.body as {
    locationId?: string;
    aisleId?: string;
    rackId?: string;
    rowId?: string;
    containerId?: string;
    isPrimary?: boolean;
    quantity?: number;
    minQuantity?: number;
  };

  // Validar que al menos una ubicación esté especificada
  if (
    !data.locationId &&
    !data.aisleId &&
    !data.rackId &&
    !data.rowId &&
    !data.containerId
  ) {
    return reply.status(400).send({
      success: false,
      error: {
        code: "INVALID",
        message: "Debe especificar al menos una ubicación",
      },
    });
  }

  // Verificar que el item existe
  const item = await prisma.inventoryItem.findUnique({ where: { id } });
  if (!item) {
    return reply.status(404).send({
      success: false,
      error: { code: "NOT_FOUND", message: "Item no encontrado" },
    });
  }

  // Si es Primary, quitar Primary de otras ubicaciones del mismo item
  if (data.isPrimary) {
    await prisma.itemLocationStock.updateMany({
      where: { itemId: id, isPrimary: true },
      data: { isPrimary: false },
    });
  }

  // Crear o actualizar ubicación
  const whereClause: Record<string, string> = { itemId: id };
  if (data.containerId) whereClause.containerId = data.containerId;
  else if (data.rowId) whereClause.rowId = data.rowId;
  else if (data.rackId) whereClause.rackId = data.rackId;
  else if (data.aisleId) whereClause.aisleId = data.aisleId;
  else if (data.locationId) whereClause.locationId = data.locationId;

  const existing = await prisma.itemLocationStock.findFirst({
    where: whereClause,
  });

  if (existing) {
    const updated = await prisma.itemLocationStock.update({
      where: { id: existing.id },
      data: {
        isPrimary: data.isPrimary ?? existing.isPrimary,
        quantity: data.quantity ?? existing.quantity,
        minQuantity: data.minQuantity ?? existing.minQuantity,
      },
    });
    return reply.send({ success: true, data: updated });
  }

  const location = await prisma.itemLocationStock.create({
    data: {
      itemId: id,
      locationId: data.locationId,
      aisleId: data.aisleId,
      rackId: data.rackId,
      rowId: data.rowId,
      containerId: data.containerId,
      isPrimary: data.isPrimary ?? false,
      quantity: data.quantity ?? 0,
      minQuantity: data.minQuantity,
    },
  });

  return reply.status(201).send({ success: true, data: location });
}

// Eliminar ubicación de un item
export async function removeItemLocationHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id, stockId } = request.params as { id: string; stockId: string };

  const stock = await prisma.itemLocationStock.findFirst({
    where: { id: stockId, itemId: id },
  });

  if (!stock) {
    return reply.status(404).send({
      success: false,
      error: { code: "NOT_FOUND", message: "Ubicación no encontrada" },
    });
  }

  await prisma.itemLocationStock.delete({ where: { id: stockId } });

  return reply.send({
    success: true,
    data: { message: "Ubicación eliminada" },
  });
}

// Actualizar ubicación (cantidad, marcar como primary)
export async function updateItemLocationHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id, stockId } = request.params as { id: string; stockId: string };
  const data = request.body as {
    isPrimary?: boolean;
    quantity?: number;
    minQuantity?: number;
  };

  const stock = await prisma.itemLocationStock.findFirst({
    where: { id: stockId, itemId: id },
  });

  if (!stock) {
    return reply.status(404).send({
      success: false,
      error: { code: "NOT_FOUND", message: "Ubicación no encontrada" },
    });
  }

  // Si va a ser Primary, quitar Primary de otras ubicaciones
  if (data.isPrimary && !stock.isPrimary) {
    await prisma.itemLocationStock.updateMany({
      where: { itemId: id, isPrimary: true },
      data: { isPrimary: false },
    });
  }

  const updated = await prisma.itemLocationStock.update({
    where: { id: stockId },
    data,
  });

  return reply.send({ success: true, data: updated });
}

// Obtener todas las ubicaciones disponibles (para selector)
export async function getAllLocationsHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const locations = await prisma.warehouseLocation.findMany({
    where: { isActive: true },
    include: {
      aisles: {
        where: { isActive: true },
        include: {
          racks: {
            where: { isActive: true },
            include: {
              rows: {
                where: { isActive: true },
                include: {
                  containers: { where: { isActive: true } },
                },
              },
            },
          },
        },
      },
    },
    orderBy: { name: "asc" },
  });

  return reply.send({ success: true, data: locations });
}

// Asignación múltiple de ubicación
export async function batchAssignLocationHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const data = request.body as {
    itemIds: string[];
    aisleId?: string;
    rackId?: string;
    rowId?: string;
    containerId?: string;
    quantity?: number;
    isPrimary?: boolean;
  };

  if (!data.itemIds || data.itemIds.length === 0) {
    return reply.status(400).send({
      success: false,
      error: { code: "INVALID", message: "Debe especificar al menos un item" },
    });
  }

  if (!data.aisleId && !data.rackId && !data.rowId && !data.containerId) {
    return reply.status(400).send({
      success: false,
      error: {
        code: "INVALID",
        message: "Debe especificar al menos una ubicación",
      },
    });
  }

  const results = await Promise.all(
    data.itemIds.map(async (itemId) => {
      try {
        const item = await prisma.inventoryItem.findUnique({
          where: { id: itemId },
        });
        if (!item) {
          return { itemId, success: false, error: "Item no encontrado" };
        }

        await prisma.itemLocationStock.create({
          data: {
            itemId,
            aisleId: data.aisleId,
            rackId: data.rackId,
            rowId: data.rowId,
            containerId: data.containerId,
            quantity: data.quantity ?? item.currentStock,
            isPrimary: data.isPrimary ?? false,
          },
        });

        return { itemId, success: true };
      } catch (e: any) {
        return { itemId, success: false, error: e.message };
      }
    }),
  );

  const successful = results.filter((r) => r.success).length;
  const failed = results.filter((r) => !r.success).length;

  return reply.send({
    success: true,
    data: {
      total: results.length,
      successful,
      failed,
      results,
    },
  });
}

// Items sin ubicación asignada
export async function getItemsWithoutLocationHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const query = request.query as {
    page?: number;
    limit?: number;
    search?: string;
    type?: string;
  };

  const { page = 1, limit = 20, search, type } = query;

  const itemsWithLocation = await prisma.itemLocationStock.findMany({
    select: { itemId: true },
    where: {
      OR: [
        { locationId: { not: null } },
        { aisleId: { not: null } },
        { rackId: { not: null } },
        { rowId: { not: null } },
        { containerId: { not: null } },
      ],
    },
  });

  const itemIdsWithLocation = new Set(itemsWithLocation.map((i) => i.itemId));

  const where: Record<string, unknown> = {
    isActive: true,
    id: { notIn: Array.from(itemIdsWithLocation) },
  };

  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { sku: { contains: search, mode: "insensitive" } },
      { barcode: { contains: search, mode: "insensitive" } },
    ];
  }

  if (type) where.type = type;

  const [total, items] = await Promise.all([
    prisma.inventoryItem.count({ where }),
    prisma.inventoryItem.findMany({
      where,
      include: { category: true },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { name: "asc" },
    }),
  ]);

  return reply.send({
    success: true,
    data: {
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    },
  });
}
