import { FastifyRequest, FastifyReply } from "fastify";
import prisma from "@exproof/db";

interface RoleQuery {
  page?: number;
  limit?: number;
  includePermissions?: boolean;
}

interface RoleParams {
  id: string;
}

interface UpdateRoleBody {
  name?: string;
  description?: string;
  isActive?: boolean;
  permissionIds?: string[];
}

export async function listRolesHandler(
  request: FastifyRequest<{ Querystring: RoleQuery }>,
  reply: FastifyReply,
) {
  const {
    page = 1,
    limit = 20,
    includePermissions = false,
  } = request.query || {};

  const [total, roles] = await Promise.all([
    prisma.role.count(),
    prisma.role.findMany({
      include: includePermissions
        ? { permissions: { include: { permission: true } } }
        : undefined,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { level: "asc" },
    }),
  ]);

  const formattedRoles = roles.map(
    (role: {
      permissions?: Array<{ permission: { module: string; action: string } }>;
      id: string;
      slug: string;
      name: string;
      level: number;
      description: string | null;
      hasAccount: boolean;
      isActive: boolean;
      createdAt: Date;
      updatedAt: Date;
    }) => ({
      ...role,
      permissions: includePermissions
        ? role.permissions?.map(
            (p) => `${p.permission.module}:${p.permission.action}`,
          )
        : undefined,
    }),
  );

  return reply.send({
    success: true,
    data: {
      items: formattedRoles,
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

export async function getRoleHandler(
  request: FastifyRequest<{ Params: RoleParams }>,
  reply: FastifyReply,
) {
  const { id } = request.params;

  const role = await prisma.role.findUnique({
    where: { id },
    include: {
      permissions: { include: { permission: true } },
      _count: { select: { users: true } },
    },
  });

  if (!role) {
    return reply.status(404).send({
      success: false,
      error: { code: "ROLE_NOT_FOUND", message: "Rol no encontrado" },
    });
  }

  return reply.send({
    success: true,
    data: {
      ...role,
      permissions: role.permissions.map(
        (p) => `${p.permission.module}:${p.permission.action}`,
      ),
      userCount: role._count.users,
    },
  });
}

export async function updateRoleHandler(
  request: FastifyRequest<{ Params: RoleParams; Body: UpdateRoleBody }>,
  reply: FastifyReply,
) {
  const { id } = request.params;
  const data = request.body || {};

  const currentUser = request.user;
  if (!currentUser) {
    return reply.status(401).send({
      success: false,
      error: { code: "UNAUTHORIZED", message: "No autenticado" },
    });
  }

  if (currentUser.roleLevel !== 1) {
    return reply.status(403).send({
      success: false,
      error: {
        code: "FORBIDDEN",
        message: "Solo Super Administrador puede modificar roles",
      },
    });
  }

  const existingRole = await prisma.role.findUnique({ where: { id } });
  if (!existingRole) {
    return reply.status(404).send({
      success: false,
      error: { code: "ROLE_NOT_FOUND", message: "Rol no encontrado" },
    });
  }

  const updateData: Record<string, unknown> = {};
  if (data.name) updateData.name = data.name;
  if (data.description !== undefined) updateData.description = data.description;
  if (data.isActive !== undefined) updateData.isActive = data.isActive;

  if (data.permissionIds) {
    await prisma.rolePermission.deleteMany({ where: { roleId: id } });
    await prisma.rolePermission.createMany({
      data: data.permissionIds.map((permissionId) => ({
        roleId: id,
        permissionId,
      })),
    });
  }

  const role = await prisma.role.update({
    where: { id },
    data: updateData,
    include: {
      permissions: { include: { permission: true } },
    },
  });

  return reply.send({
    success: true,
    data: {
      ...role,
      permissions: role.permissions.map(
        (p) => `${p.permission.module}:${p.permission.action}`,
      ),
    },
  });
}
