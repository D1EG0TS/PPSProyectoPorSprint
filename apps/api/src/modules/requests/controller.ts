/**
 * Requests Controller - Módulo de Solicitudes
 */

import { FastifyRequest, FastifyReply } from "fastify";
import { PrismaClient } from "@prisma/client";
import { z } from "zod";

const prisma = new PrismaClient();

// Schema de validación para crear solicitud
const createRequestSchema = z.object({
  itemId: z.string().uuid(),
  quantity: z.number().positive(),
  project: z.string().optional(),
  requiredDate: z.string().datetime().optional(),
  reason: z.string().min(1, "El motivo es requerido"),
  priority: z.enum(["LOW", "NORMAL", "HIGH", "CRITICAL"]).default("NORMAL"),
});

/**
 * Listar solicitudes del usuario actual
 */
export async function listRequestsHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    const userId = request.user?.id;
    if (!userId) {
      return reply.status(401).send({
        success: false,
        error: { message: "No autorizado" },
      });
    }

    const requests = await prisma.request.findMany({
      where: { requesterId: userId },
      include: {
        item: {
          select: {
            id: true,
            name: true,
            sku: true,
            type: true,
            unit: true,
          },
        },
        approver: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return reply.send({
      success: true,
      data: requests,
    });
  } catch (error) {
    console.error("Error listing requests:", error);
    return reply.status(500).send({
      success: false,
      error: { message: "Error al listar solicitudes" },
    });
  }
}

/**
 * Obtener una solicitud por ID
 */
export async function getRequestHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    const { id } = request.params as { id: string };
    const userId = request.user?.id;

    const requestItem = await prisma.request.findUnique({
      where: { id },
      include: {
        item: true,
        requester: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        approver: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    if (!requestItem) {
      return reply.status(404).send({
        success: false,
        error: { message: "Solicitud no encontrada" },
      });
    }

    // Verificar que el usuario sea el solicitante o tenga permisos para ver
    if (requestItem.requesterId !== userId) {
      // Aquí podríamos verificar permisos adicionales
      return reply.status(403).send({
        success: false,
        error: { message: "No tienes permiso para ver esta solicitud" },
      });
    }

    return reply.send({
      success: true,
      data: requestItem,
    });
  } catch (error) {
    console.error("Error getting request:", error);
    return reply.status(500).send({
      success: false,
      error: { message: "Error al obtener la solicitud" },
    });
  }
}

/**
 * Crear nueva solicitud
 */
export async function createRequestHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    const userId = request.user?.id;
    if (!userId) {
      return reply.status(401).send({
        success: false,
        error: { message: "No autorizado" },
      });
    }

    const data = createRequestSchema.parse(request.body);

    // Verificar que el item existe y tiene stock
    const item = await prisma.inventoryItem.findUnique({
      where: { id: data.itemId },
    });

    if (!item) {
      return reply.status(404).send({
        success: false,
        error: { message: "Item no encontrado" },
      });
    }

    if (item.currentStock < data.quantity) {
      return reply.status(400).send({
        success: false,
        error: { message: "Stock insuficiente" },
      });
    }

    // Generar número de solicitud (REQ-YYYY-XXXX)
    const year = new Date().getFullYear();
    const count = await prisma.request.count({
      where: {
        createdAt: {
          gte: new Date(year, 0, 1),
          lt: new Date(year + 1, 0, 1),
        },
      },
    });
    const requestNumber = `REQ-${year}-${String(count + 1).padStart(4, "0")}`;

    const newRequest = await prisma.request.create({
      data: {
        requestNumber,
        requesterId: userId,
        itemId: data.itemId,
        quantity: data.quantity,
        project: data.project,
        requiredDate: data.requiredDate ? new Date(data.requiredDate) : null,
        reason: data.reason,
        priority: data.priority,
        status: "PENDING",
      },
      include: {
        item: {
          select: {
            id: true,
            name: true,
            sku: true,
          },
        },
      },
    });

    return reply.status(201).send({
      success: true,
      data: newRequest,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return reply.status(400).send({
        success: false,
        error: {
          message: "Datos inválidos",
          details: error.issues,
        },
      });
    }
    console.error("Error creating request:", error);
    return reply.status(500).send({
      success: false,
      error: { message: "Error al crear la solicitud" },
    });
  }
}

/**
 * Aprobar solicitud
 */
export async function approveRequestHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    const { id } = request.params as { id: string };
    const userId = request.user?.id;
    const { notes } = request.body as { notes?: string };

    const existingRequest = await prisma.request.findUnique({
      where: { id },
    });

    if (!existingRequest) {
      return reply.status(404).send({
        success: false,
        error: { message: "Solicitud no encontrada" },
      });
    }

    if (existingRequest.status !== "PENDING") {
      return reply.status(400).send({
        success: false,
        error: { message: "La solicitud ya fue procesada" },
      });
    }

    const updatedRequest = await prisma.request.update({
      where: { id },
      data: {
        status: "APPROVED",
        approverId: userId,
        approvedAt: new Date(),
        approvalNotes: notes,
      },
      include: {
        item: true,
      },
    });

    return reply.send({
      success: true,
      data: updatedRequest,
    });
  } catch (error) {
    console.error("Error approving request:", error);
    return reply.status(500).send({
      success: false,
      error: { message: "Error al aprobar la solicitud" },
    });
  }
}

/**
 * Rechazar solicitud
 */
export async function rejectRequestHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    const { id } = request.params as { id: string };
    const userId = request.user?.id;
    const { notes } = request.body as { notes?: string };

    const existingRequest = await prisma.request.findUnique({
      where: { id },
    });

    if (!existingRequest) {
      return reply.status(404).send({
        success: false,
        error: { message: "Solicitud no encontrada" },
      });
    }

    if (existingRequest.status !== "PENDING") {
      return reply.status(400).send({
        success: false,
        error: { message: "La solicitud ya fue procesada" },
      });
    }

    const updatedRequest = await prisma.request.update({
      where: { id },
      data: {
        status: "REJECTED",
        approverId: userId,
        approvedAt: new Date(),
        approvalNotes: notes,
      },
      include: {
        item: true,
      },
    });

    return reply.send({
      success: true,
      data: updatedRequest,
    });
  } catch (error) {
    console.error("Error rejecting request:", error);
    return reply.status(500).send({
      success: false,
      error: { message: "Error al rechazar la solicitud" },
    });
  }
}

/**
 * Cancelar solicitud (solo el solicitante puede cancelar)
 */
export async function cancelRequestHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    const { id } = request.params as { id: string };
    const userId = request.user?.id;

    const existingRequest = await prisma.request.findUnique({
      where: { id },
    });

    if (!existingRequest) {
      return reply.status(404).send({
        success: false,
        error: { message: "Solicitud no encontrada" },
      });
    }

    if (existingRequest.requesterId !== userId) {
      return reply.status(403).send({
        success: false,
        error: { message: "No puedes cancelar esta solicitud" },
      });
    }

    if (existingRequest.status !== "PENDING") {
      return reply.status(400).send({
        success: false,
        error: { message: "Solo se pueden cancelar solicitudes pendientes" },
      });
    }

    const updatedRequest = await prisma.request.update({
      where: { id },
      data: {
        status: "CANCELLED",
      },
      include: {
        item: true,
      },
    });

    return reply.send({
      success: true,
      data: updatedRequest,
    });
  } catch (error) {
    console.error("Error cancelling request:", error);
    return reply.status(500).send({
      success: false,
      error: { message: "Error al cancelar la solicitud" },
    });
  }
}

/**
 * Listar todas las solicitudes pendientes (para aprobadores)
 */
export async function listPendingRequestsHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  try {
    const requests = await prisma.request.findMany({
      where: { status: "PENDING" },
      include: {
        item: {
          select: {
            id: true,
            name: true,
            sku: true,
            type: true,
          },
        },
        requester: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
      orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
    });

    return reply.send({
      success: true,
      data: requests,
    });
  } catch (error) {
    console.error("Error listing pending requests:", error);
    return reply.status(500).send({
      success: false,
      error: { message: "Error al listar solicitudes pendientes" },
    });
  }
}
