import { FastifyRequest, FastifyReply } from "fastify";
import prisma from "@exproof/db";
import { hashPassword } from "@exproof/auth";

export async function listUsersHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const query = request.query as {
    page?: number;
    limit?: number;
    search?: string;
    roleId?: string;
    isActive?: boolean;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
  };

  const {
    page = 1,
    limit = 20,
    search,
    roleId,
    isActive,
    sortBy = "createdAt",
    sortOrder = "desc",
  } = query;

  const currentUser = request.user;
  if (!currentUser) {
    return reply.status(401).send({
      success: false,
      error: { code: "UNAUTHORIZED", message: "No autenticado" },
    });
  }

  const where: Record<string, unknown> = {};

  if (search) {
    where.OR = [
      { email: { contains: search, mode: "insensitive" } },
      { firstName: { contains: search, mode: "insensitive" } },
      { lastName: { contains: search, mode: "insensitive" } },
    ];
  }

  if (roleId) {
    where.roleId = roleId;
  }

  if (isActive !== undefined) {
    where.isActive = isActive;
  }

  if (currentUser.roleLevel > 1) {
    where.role = { level: { gte: currentUser.roleLevel } };
  }

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      include: {
        role: { select: { id: true, name: true, slug: true, level: true } },
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
    }),
  ]);

  const usersWithoutPassword = users.map(({ password, ...user }) => user);

  return reply.send({
    success: true,
    data: {
      items: usersWithoutPassword,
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

export async function getUserHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };

  const currentUser = request.user;
  if (!currentUser) {
    return reply.status(401).send({
      success: false,
      error: { code: "UNAUTHORIZED", message: "No autenticado" },
    });
  }

  const targetUser = await prisma.user.findUnique({
    where: { id },
    include: {
      role: {
        include: {
          permissions: {
            include: { permission: true },
          },
        },
      },
    },
  });

  if (!targetUser) {
    return reply.status(404).send({
      success: false,
      error: {
        code: "USER_NOT_FOUND",
        message: "Usuario no encontrado",
      },
    });
  }

  if (
    currentUser.roleLevel > 1 &&
    targetUser.role.level < currentUser.roleLevel
  ) {
    return reply.status(403).send({
      success: false,
      error: {
        code: "FORBIDDEN",
        message: "No puedes ver usuarios de nivel superior",
      },
    });
  }

  const { password, ...userWithoutPassword } = targetUser;

  return reply.send({
    success: true,
    data: {
      ...userWithoutPassword,
      permissions: targetUser.role.permissions.map(
        (rp) => `${rp.permission.module}:${rp.permission.action}`,
      ),
    },
  });
}

export async function createUserHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { email, password, firstName, lastName, roleId } = request.body as {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    roleId: string;
  };

  const currentUser = request.user;
  if (!currentUser) {
    return reply.status(401).send({
      success: false,
      error: { code: "UNAUTHORIZED", message: "No autenticado" },
    });
  }

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    return reply.status(409).send({
      success: false,
      error: {
        code: "EMAIL_EXISTS",
        message: "El email ya está registrado",
      },
    });
  }

  const targetRole = await prisma.role.findUnique({ where: { id: roleId } });
  if (!targetRole) {
    return reply.status(400).send({
      success: false,
      error: {
        code: "INVALID_ROLE",
        message: "Rol inválido",
      },
    });
  }

  if (currentUser.roleLevel > 1 && targetRole.level < currentUser.roleLevel) {
    return reply.status(403).send({
      success: false,
      error: {
        code: "FORBIDDEN",
        message: "No puedes crear usuarios con rol de nivel superior",
      },
    });
  }

  const hashedPassword = await hashPassword(password);

  const user = await prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      firstName,
      lastName,
      roleId,
    },
    include: {
      role: { select: { id: true, name: true, slug: true, level: true } },
    },
  });

  const { password: _, ...userWithoutPassword } = user;

  return reply.status(201).send({
    success: true,
    data: userWithoutPassword,
  });
}

export async function updateUserHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };
  const data = request.body as {
    firstName?: string;
    lastName?: string;
    roleId?: string;
    isActive?: boolean;
  };

  const currentUser = request.user;
  if (!currentUser) {
    return reply.status(401).send({
      success: false,
      error: { code: "UNAUTHORIZED", message: "No autenticado" },
    });
  }

  const targetUser = await prisma.user.findUnique({
    where: { id },
    include: { role: true },
  });

  if (!targetUser) {
    return reply.status(404).send({
      success: false,
      error: { code: "USER_NOT_FOUND", message: "Usuario no encontrado" },
    });
  }

  if (
    currentUser.roleLevel > 1 &&
    targetUser.role.level < currentUser.roleLevel
  ) {
    return reply.status(403).send({
      success: false,
      error: {
        code: "FORBIDDEN",
        message: "No puedes modificar usuarios de nivel superior",
      },
    });
  }

  if (data.roleId) {
    const targetRole = await prisma.role.findUnique({
      where: { id: data.roleId },
    });
    if (!targetRole) {
      return reply.status(400).send({
        success: false,
        error: { code: "INVALID_ROLE", message: "Rol inválido" },
      });
    }
    if (currentUser.roleLevel > 1 && targetRole.level < currentUser.roleLevel) {
      return reply.status(403).send({
        success: false,
        error: {
          code: "FORBIDDEN",
          message: "No puedes asignar rol de nivel superior",
        },
      });
    }
  }

  const user = await prisma.user.update({
    where: { id },
    data,
    include: {
      role: { select: { id: true, name: true, slug: true, level: true } },
    },
  });

  const { password: _, ...userWithoutPassword } = user;

  return reply.send({
    success: true,
    data: userWithoutPassword,
  });
}

export async function deleteUserHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };

  const currentUser = request.user;
  if (!currentUser) {
    return reply.status(401).send({
      success: false,
      error: { code: "UNAUTHORIZED", message: "No autenticado" },
    });
  }

  const targetUser = await prisma.user.findUnique({
    where: { id },
    include: { role: true },
  });

  if (!targetUser) {
    return reply.status(404).send({
      success: false,
      error: { code: "USER_NOT_FOUND", message: "Usuario no encontrado" },
    });
  }

  if (
    currentUser.roleLevel > 1 &&
    targetUser.role.level < currentUser.roleLevel
  ) {
    return reply.status(403).send({
      success: false,
      error: {
        code: "FORBIDDEN",
        message: "No puedes eliminar usuarios de nivel superior",
      },
    });
  }

  if (targetUser.role.level === 1) {
    return reply.status(403).send({
      success: false,
      error: {
        code: "FORBIDDEN",
        message: "No puedes eliminar usuarios Super Administrador",
      },
    });
  }

  await prisma.user.update({
    where: { id },
    data: { isActive: false },
  });

  return reply.send({
    success: true,
    message: "Usuario eliminado correctamente",
  });
}

export async function getAvailableRolesHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const currentUser = request.user;
  if (!currentUser) {
    return reply.status(401).send({
      success: false,
      error: { code: "UNAUTHORIZED", message: "No autenticado" },
    });
  }

  const roles = await prisma.role.findMany({
    where:
      currentUser.roleLevel === 1
        ? undefined
        : { level: { gte: currentUser.roleLevel } },
    orderBy: { level: "asc" },
  });

  return reply.send({
    success: true,
    data: roles,
  });
}

export async function toggleUserStatusHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };

  const currentUser = request.user;
  if (!currentUser) {
    return reply.status(401).send({
      success: false,
      error: { code: "UNAUTHORIZED", message: "No autenticado" },
    });
  }

  const targetUser = await prisma.user.findUnique({
    where: { id },
    include: { role: true },
  });

  if (!targetUser) {
    return reply.status(404).send({
      success: false,
      error: { code: "USER_NOT_FOUND", message: "Usuario no encontrado" },
    });
  }

  if (
    currentUser.roleLevel > 1 &&
    targetUser.role.level < currentUser.roleLevel
  ) {
    return reply.status(403).send({
      success: false,
      error: {
        code: "FORBIDDEN",
        message: "No puedes modificar usuarios de nivel superior",
      },
    });
  }

  if (targetUser.role.level === 1 && currentUser.roleLevel !== 1) {
    return reply.status(403).send({
      success: false,
      error: {
        code: "FORBIDDEN",
        message: "No puedes modificar usuarios Super Administrador",
      },
    });
  }

  const updatedUser = await prisma.user.update({
    where: { id },
    data: { isActive: !targetUser.isActive },
    include: {
      role: { select: { id: true, name: true, slug: true, level: true } },
    },
  });

  const { password: _, ...userWithoutPassword } = updatedUser;

  return reply.send({
    success: true,
    data: userWithoutPassword,
  });
}

export async function getUserPermissionsHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };

  const currentUser = request.user;
  if (!currentUser) {
    return reply.status(401).send({
      success: false,
      error: { code: "UNAUTHORIZED", message: "No autenticado" },
    });
  }

  if (currentUser.roleLevel > 2) {
    return reply.status(403).send({
      success: false,
      error: {
        code: "FORBIDDEN",
        message: "Solo Super Admin y Admin pueden gestionar permisos",
      },
    });
  }

  const targetUser = await prisma.user.findUnique({
    where: { id },
    include: {
      role: {
        include: {
          permissions: {
            include: { permission: true },
          },
        },
      },
      customPermissions: {
        include: { permission: true },
      },
    },
  });

  if (!targetUser) {
    return reply.status(404).send({
      success: false,
      error: { code: "USER_NOT_FOUND", message: "Usuario no encontrado" },
    });
  }

  const rolePermissions = targetUser.role.permissions.map(
    (p) => `${p.permission.module}:${p.permission.action}`,
  );

  const customPermissions = targetUser.customPermissions.map(
    (p) => `${p.permission.module}:${p.permission.action}`,
  );

  const allPermissions = await prisma.permission.findMany({
    orderBy: [{ module: "asc" }, { action: "asc" }],
  });

  const permissionsByModule: Record<
    string,
    Array<{
      id: string;
      action: string;
      description: string | null;
      isInherited: boolean;
      isCustom: boolean;
    }>
  > = {};

  for (const perm of allPermissions) {
    const permKey = `${perm.module}:${perm.action}`;
    const isInherited = rolePermissions.includes(permKey);
    const isCustom = customPermissions.includes(permKey);

    if (!permissionsByModule[perm.module]) {
      permissionsByModule[perm.module] = [];
    }

    permissionsByModule[perm.module].push({
      id: perm.id,
      action: perm.action,
      description: perm.description,
      isInherited,
      isCustom,
    });
  }

  return reply.send({
    success: true,
    data: {
      roleId: targetUser.role.id,
      rolePermissions,
      customPermissions,
      permissionsByModule,
      roleName: targetUser.role.name,
      roleLevel: targetUser.role.level,
    },
  });
}

export async function updateUserPermissionsHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };
  const { permissionIds } = request.body as { permissionIds: string[] };

  const currentUser = request.user;
  if (!currentUser) {
    return reply.status(401).send({
      success: false,
      error: { code: "UNAUTHORIZED", message: "No autenticado" },
    });
  }

  if (currentUser.roleLevel > 2) {
    return reply.status(403).send({
      success: false,
      error: {
        code: "FORBIDDEN",
        message: "Solo Super Admin y Admin pueden gestionar permisos",
      },
    });
  }

  const targetUser = await prisma.user.findUnique({
    where: { id },
    include: { role: true },
  });

  if (!targetUser) {
    return reply.status(404).send({
      success: false,
      error: { code: "USER_NOT_FOUND", message: "Usuario no encontrado" },
    });
  }

  if (targetUser.role.level === 1 && currentUser.roleLevel !== 1) {
    return reply.status(403).send({
      success: false,
      error: {
        code: "FORBIDDEN",
        message: "No puedes modificar permisos de Super Administrador",
      },
    });
  }

  await prisma.userPermission.deleteMany({
    where: { userId: id },
  });

  if (permissionIds.length > 0) {
    await prisma.userPermission.createMany({
      data: permissionIds.map((permId) => ({
        userId: id,
        permissionId: permId,
        grantedBy: currentUser.id,
      })),
    });
  }

  const updatedUser = await prisma.user.findUnique({
    where: { id },
    include: {
      role: {
        include: {
          permissions: {
            include: { permission: true },
          },
        },
      },
      customPermissions: {
        include: { permission: true },
      },
    },
  });

  const rolePermissions = updatedUser!.role.permissions.map(
    (p) => `${p.permission.module}:${p.permission.action}`,
  );
  const customPermissions = updatedUser!.customPermissions.map(
    (p) => `${p.permission.module}:${p.permission.action}`,
  );
  const effectivePermissions = [
    ...new Set([...rolePermissions, ...customPermissions]),
  ];

  return reply.send({
    success: true,
    data: {
      rolePermissions,
      customPermissions,
      effectivePermissions,
    },
  });
}
