import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { verifyToken } from '@exproof/auth';
import prisma from '@exproof/db';

declare module 'fastify' {
  interface FastifyRequest {
    user?: {
      id: string;
      email: string;
      roleId: string;
      roleLevel: number;
      roleSlug: string;
      permissions: string[];
    };
  }
}

export async function authPlugin(fastify: FastifyInstance) {
  fastify.decorateRequest('user', null);

  fastify.addHook('onRequest', async (request: FastifyRequest, reply: FastifyReply) => {
    // Skip auth for public routes
    const publicRoutes = ['/health', '/auth/login', '/auth/register', '/auth/refresh', '/docs'];
    if (publicRoutes.some((route) => request.url.startsWith(route))) {
      return;
    }

    const authHeader = request.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return reply.status(401).send({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Token de autenticación requerido',
        },
      });
    }

    try {
      const token = authHeader.substring(7);
      const payload = await verifyToken(token);

      if (payload.type !== 'access') {
        throw new Error('Token inválido');
      }

      // Verify user still exists and is active
      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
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
        throw new Error('Usuario no encontrado o inactivo');
      }

      request.user = {
        id: user.id,
        email: user.email,
        roleId: user.roleId,
        roleLevel: user.role.level,
        roleSlug: user.role.slug,
        permissions: user.role.permissions.map((rp) => `${rp.permission.module}:${rp.permission.action}`),
      };
    } catch {
      return reply.status(401).send({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Token inválido o expirado',
        },
      });
    }
  });
}

export async function requirePermission(permission: string) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.user?.permissions.includes(permission)) {
      return reply.status(403).send({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: `Permiso requerido: ${permission}`,
        },
      });
    }
  };
}

export async function requireMinLevel(maxLevel: number) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (request.user && request.user.roleLevel > maxLevel) {
      return reply.status(403).send({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: `Nivel de rol insuficiente. Nivel requerido: ${maxLevel} o menor`,
        },
      });
    }
  };
}
