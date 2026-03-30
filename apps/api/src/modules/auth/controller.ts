import { FastifyRequest, FastifyReply } from 'fastify';
import { loginSchema, registerSchema, refreshTokenSchema, logoutSchema } from '@exproof/schemas';
import type { LoginInput, RegisterInput, RefreshTokenInput, LogoutInput } from '@exproof/schemas';
import prisma from '@exproof/db';
import { generateAccessToken, generateRefreshToken, verifyToken, getAccessTokenExpiry } from '@exproof/auth';
import { hashPassword, comparePassword } from '@exproof/auth';

type LoginRequest = FastifyRequest<{ Body: LoginInput }>;
type RegisterRequest = FastifyRequest<{ Body: RegisterInput }>;
type RefreshRequest = FastifyRequest<{ Body: RefreshTokenInput }>;
type LogoutRequest = FastifyRequest<{ Body: LogoutInput }>;

export async function loginHandler(request: LoginRequest, reply: FastifyReply) {
  const { email, password } = request.body;

  const user = await prisma.user.findUnique({
    where: { email },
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

  if (!user || !user.isActive) {
    return reply.status(401).send({
      success: false,
      error: {
        code: 'INVALID_CREDENTIALS',
        message: 'Credenciales inválidas',
      },
    });
  }

  const isValid = await comparePassword(password, user.password);
  if (!isValid) {
    return reply.status(401).send({
      success: false,
      error: {
        code: 'INVALID_CREDENTIALS',
        message: 'Credenciales inválidas',
      },
    });
  }

  // Generate tokens
  const [accessToken, refreshToken] = await Promise.all([
    generateAccessToken({
      sub: user.id,
      email: user.email,
      roleId: user.roleId,
      roleLevel: user.role.level,
      roleSlug: user.role.slug,
      permissions: user.role.permissions.map((rp) => `${rp.permission.module}:${rp.permission.action}`),
    }),
    generateRefreshToken({
      sub: user.id,
      email: user.email,
      roleId: user.roleId,
      roleLevel: user.role.level,
      roleSlug: user.role.slug,
      permissions: user.role.permissions.map((rp) => `${rp.permission.module}:${rp.permission.action}`),
    }),
  ]);

  // Save session
  await prisma.session.create({
    data: {
      userId: user.id,
      refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  // Update last login
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password: _, ...userWithoutPassword } = user;

  return reply.send({
    success: true,
    data: {
      user: {
        ...userWithoutPassword,
        permissions: user.role.permissions.map((rp) => `${rp.permission.module}:${rp.permission.action}`),
      },
      tokens: {
        accessToken,
        refreshToken,
        expiresIn: getAccessTokenExpiry(),
      },
    },
  });
}

export async function registerHandler(request: RegisterRequest, reply: FastifyReply) {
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

  // Get default role (Operative) if not specified
  const role = roleId
    ? await prisma.role.findUnique({ where: { id: roleId } })
    : await prisma.role.findUnique({ where: { slug: 'operative' } });

  if (!role) {
    return reply.status(400).send({
      success: false,
      error: {
        code: 'ROLE_NOT_FOUND',
        message: 'Rol no encontrado',
      },
    });
  }

  // Check if role has account
  if (!role.hasAccount) {
    return reply.status(400).send({
      success: false,
      error: {
        code: 'ROLE_NO_ACCOUNT',
        message: 'Este rol no permite cuentas de usuario',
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
      roleId: role.id,
    },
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

  const [accessToken, refreshToken] = await Promise.all([
    generateAccessToken({
      sub: user.id,
      email: user.email,
      roleId: user.roleId,
      roleLevel: user.role.level,
      roleSlug: user.role.slug,
      permissions: user.role.permissions.map((rp) => `${rp.permission.module}:${rp.permission.action}`),
    }),
    generateRefreshToken({
      sub: user.id,
      email: user.email,
      roleId: user.roleId,
      roleLevel: user.role.level,
      roleSlug: user.role.slug,
      permissions: user.role.permissions.map((rp) => `${rp.permission.module}:${rp.permission.action}`),
    }),
  ]);

  await prisma.session.create({
    data: {
      userId: user.id,
      refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password: _, ...userWithoutPassword } = user;

  return reply.status(201).send({
    success: true,
    data: {
      user: {
        ...userWithoutPassword,
        permissions: user.role.permissions.map((rp) => `${rp.permission.module}:${rp.permission.action}`),
      },
      tokens: {
        accessToken,
        refreshToken,
        expiresIn: getAccessTokenExpiry(),
      },
    },
  });
}

export async function refreshHandler(request: RefreshRequest, reply: FastifyReply) {
  const { refreshToken } = request.body;

  try {
    const payload = await verifyToken(refreshToken);

    if (payload.type !== 'refresh') {
      throw new Error('Token inválido');
    }

    // Check if session exists and is not revoked
    const session = await prisma.session.findUnique({
      where: { refreshToken },
      include: { user: { include: { role: { include: { permissions: { include: { permission: true } } } } } } },
    });

    if (!session || session.revokedAt) {
      return reply.status(401).send({
        success: false,
        error: {
          code: 'SESSION_INVALID',
          message: 'Sesión inválida o revocada',
        },
      });
    }

    // Revoke old session and create new one
    await prisma.session.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });

    const newRefreshToken = await generateRefreshToken({
      sub: session.user.id,
      email: session.user.email,
      roleId: session.user.roleId,
      roleLevel: session.user.role.level,
      roleSlug: session.user.role.slug,
      permissions: session.user.role.permissions.map((rp) => `${rp.permission.module}:${rp.permission.action}`),
    });

    await prisma.session.create({
      data: {
        userId: session.user.id,
        refreshToken: newRefreshToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    const accessToken = await generateAccessToken({
      sub: session.user.id,
      email: session.user.email,
      roleId: session.user.roleId,
      roleLevel: session.user.role.level,
      roleSlug: session.user.role.slug,
      permissions: session.user.role.permissions.map((rp) => `${rp.permission.module}:${rp.permission.action}`),
    });

    return reply.send({
      success: true,
      data: {
        accessToken,
        expiresIn: getAccessTokenExpiry(),
      },
    });
  } catch {
    return reply.status(401).send({
      success: false,
      error: {
        code: 'TOKEN_INVALID',
        message: 'Refresh token inválido o expirado',
      },
    });
  }
}

export async function logoutHandler(request: LogoutRequest, reply: FastifyReply) {
  const { refreshToken } = request.body;

  await prisma.session.updateMany({
    where: { refreshToken },
    data: { revokedAt: new Date() },
  });

  return reply.send({
    success: true,
    message: 'Sesión cerrada correctamente',
  });
}

export async function meHandler(request: FastifyRequest, reply: FastifyReply) {
  if (!request.user) {
    return reply.status(401).send({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'No autenticado',
      },
    });
  }

  const user = await prisma.user.findUnique({
    where: { id: request.user.id },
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

  if (!user || !user.isActive) {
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
