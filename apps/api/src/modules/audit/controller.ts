import { FastifyRequest, FastifyReply } from "fastify";
import prisma from "@exproof/db";
import { requireMinLevel } from "../../plugins/auth";

type ListAuditRequest = FastifyRequest<{
  Querystring: {
    page?: number;
    limit?: number;
    userId?: string;
    action?: string;
    entity?: string;
    startDate?: string;
    endDate?: string;
  };
}>;

export async function listAuditLogsHandler(
  request: ListAuditRequest,
  reply: FastifyReply,
) {
  if (!request.user) {
    return reply.status(401).send({
      success: false,
      error: {
        code: "UNAUTHORIZED",
        message: "No autenticado",
      },
    });
  }

  const {
    page = 1,
    limit = 50,
    userId,
    action,
    entity,
    startDate,
    endDate,
  } = request.query;

  const where: Record<string, unknown> = {};

  if (userId) {
    where.userId = userId;
  }

  if (action) {
    where.action = { contains: action, mode: "insensitive" };
  }

  if (entity) {
    where.entity = { contains: entity, mode: "insensitive" };
  }

  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) {
      (where.createdAt as Record<string, Date>).gte = new Date(startDate);
    }
    if (endDate) {
      (where.createdAt as Record<string, Date>).lte = new Date(endDate);
    }
  }

  const [total, logs] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  return reply.send({
    success: true,
    data: {
      items: logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPrevPage: page > 1,
      },
    },
  });
}

export async function getAuditLogHandler(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply,
) {
  if (!request.user) {
    return reply.status(401).send({
      success: false,
      error: {
        code: "UNAUTHORIZED",
        message: "No autenticado",
      },
    });
  }

  const { id } = request.params;

  const log = await prisma.auditLog.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
        },
      },
    },
  });

  if (!log) {
    return reply.status(404).send({
      success: false,
      error: {
        code: "AUDIT_LOG_NOT_FOUND",
        message: "Registro de auditoría no encontrado",
      },
    });
  }

  return reply.send({
    success: true,
    data: log,
  });
}
