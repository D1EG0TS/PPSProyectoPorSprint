import { FastifyRequest, FastifyReply } from "fastify";
import prisma from "@exproof/db";
import { hashPassword } from "@exproof/auth";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type RequestHandler = FastifyRequest<any>;

export async function listUsersHandler(
  request: RequestHandler,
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

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const usersWithoutPassword = users.map(
    ({ password, ...user }: { password: string; [key: string]: unknown }) =>
      user,
  );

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
  request: RequestHandler,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };

  const user = await prisma.user.findUnique({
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

  if (!user) {
    return reply.status(404).send({
      success: false,
      error: {
        code: "USER_NOT_FOUND",
        message: "Usuario no encontrado",
      },
    });
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password: _, ...userWithoutPassword } = user;

  return reply.send({
    success: true,
    data: {
      ...userWithoutPassword,
      permissions: user.role.permissions.map(
        (rp: { permission: { module: string; action: string } }) =>
          `${rp.permission.module}:${rp.permission.action}`,
      ),
    },
  });
}

export async function createUserHandler(
  request: RequestHandler,
  reply: FastifyReply,
) {
  const { email, password, firstName, lastName, roleId } = request.body as {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    roleId: string;
  };

  // Check if email exists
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

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password: _, ...userWithoutPassword } = user;

  return reply.status(201).send({
    success: true,
    data: userWithoutPassword,
  });
}

export async function updateUserHandler(
  request: RequestHandler,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };
  const data = request.body as {
    firstName?: string;
    lastName?: string;
    roleId?: string;
    isActive?: boolean;
  };

  const user = await prisma.user.update({
    where: { id },
    data,
    include: {
      role: { select: { id: true, name: true, slug: true, level: true } },
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password: _, ...userWithoutPassword } = user;

  return reply.send({
    success: true,
    data: userWithoutPassword,
  });
}

export async function deleteUserHandler(
  request: RequestHandler,
  reply: FastifyReply,
) {
  const { id } = request.params as { id: string };

  // Soft delete
  await prisma.user.update({
    where: { id },
    data: { isActive: false },
  });

  return reply.send({
    success: true,
    message: "Usuario eliminado correctamente",
  });
}
