import { FastifyRequest, FastifyReply } from "fastify";
import prisma from "@exproof/db";

export async function listInventoryItemsHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const query = request.query as {
    page?: number;
    limit?: number;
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
  if (warehouseId) where.warehouseId = warehouseId;

  const [total, items] = await Promise.all([
    prisma.inventoryItem.count({ where }),
    prisma.inventoryItem.findMany({
      where,
      include: {
        category: true,
        warehouse: true,
      },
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

export async function getInventoryItemHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };

  const item = await prisma.inventoryItem.findUnique({
    where: { id },
    include: {
      category: true,
      warehouse: true,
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
    type: string;
    unit: string;
    unitEquivalence?: number;
    minStock?: number;
    maxStock?: number;
    purchasePrice?: number;
    salePrice?: number;
    warehouseId?: string;
    location?: string;
    requiresTracking?: boolean;
  };

  const existingSku = await prisma.inventoryItem.findUnique({
    where: { sku: data.sku },
  });

  if (existingSku) {
    return reply.status(409).send({
      success: false,
      error: { code: "DUPLICATE_SKU", message: "El SKU ya existe" },
    });
  }

  const item = await prisma.inventoryItem.create({
    data: {
      ...data,
      currentStock: 0,
      createdBy: request.user?.id,
    },
    include: { category: true, warehouse: true },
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
    include: { category: true, warehouse: true },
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
            warehouse: originalItem.warehouseId,
            location: originalItem.location,
          },
          after: {
            name: item.name,
            stock: item.currentStock,
            warehouse: item.warehouseId,
            location: item.location,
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
      include: { category: true, warehouse: true },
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
      warehouse: true,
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
    warehouse: item.warehouse?.name || "Sin asignar",
    location: item.location || "Sin ubicación",
    stock: item.currentStock,
    unit: item.unit,
  });

  const qrCodeDataUrl = await QRCode.toDataURL(qrData, {
    width: 200,
    margin: 2,
    color: { dark: "#000000", light: "#ffffff" },
  });

  return reply.send({
    success: true,
    data: {
      qrCode: qrCodeDataUrl,
      barcode: "",
      info: {
        sku: item.sku,
        name: item.name,
        category: item.category.name,
        warehouse: item.warehouse?.name || "Sin asignar",
        location: item.location || "Sin ubicación",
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
