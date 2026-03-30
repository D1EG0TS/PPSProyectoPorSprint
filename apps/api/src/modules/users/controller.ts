import { FastifyRequest, FastifyReply } from 'fastify';
import { createUserSchema, updateUserSchema, queryUserSchema, idParamSchema } from '@exproof/schemas';
import type { CreateUserInput, UpdateUserInput, QueryUserInput } from '@exproof/schemas';
import prisma from '@exproof/db';
import { hashPassword } from '@exproof/auth';

type ListRequest = FastifyRequest<{ Querystring: QueryUserInput }>;
type GetRequest = FastifyRequest<{ Params: { id: string } }>;
type CreateRequest = FastifyRequest<{ Body: CreateUserInput }>;
type UpdateRequest = FastifyRequest<{ Params: { id: string }; Body: UpdateUserInput }>;
type DeleteRequest = FastifyRequest<{ Params: { id: string } }>;

export async function listUsersHandler(request: ListRequest, reply: FastifyReply) {
  const { page = 1, limit = 20, search, roleId, isActive, sortBy = 'createdAt', sortOrder = 'desc' } = request.query;

  const where: Record<string, unknown> = {};

  if (search) {
    where.OR = [
      { email: { contains: search, mode: 'insensitive' } },
      { firstName: { contains: search, mode: 'insensitive' } },
      { lastName: { contains: search, mode: 'insensitive' } },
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
      include: { role: { select: { id: true, name: true, slug: true, level: true } } },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
    }),
  ]);

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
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

export async function getUserHandler(request: GetRequest, reply: FastifyReply) {
  const { id } = request.params;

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
        code: 'USER_NOT_FOUND',
        message: 'Usuario no encontrado',
      },
    });
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password: _, ...userWithoutPassword } = user;

  return reply.send({
    success: true,
    data: {
      ...userWithoutPassword,
      permissions: user.role.permissions.map((rp) => `${rp.permission.module}:${rp.permission.action}`),
    },
  });
}

export async function createUserHandler(request: CreateRequest, reply: FastifyReply) {
  const { email, password, firstName, lastName, roleId } = request.body;

  // Check if email exists
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    return reply.status(409).send({
      success: false,
      error: {
        code: 'EMAIL_EXISTS',
        message: 'El email ya está registrado',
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

export async function updateUserHandler(request: UpdateRequest, reply: FastifyReply) {
  const { id } = request.params;
  const data = request.body;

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

export async function deleteUserHandler(request: DeleteRequest, reply: FastifyReply) {
  const { id } = request.params;

  // Soft delete
  await prisma.user.update({
    where: { id },
    data: { isActive: false },
  });

  return reply.send({
    success: true,
    message: 'Usuario eliminado correctamente',
  });
}
