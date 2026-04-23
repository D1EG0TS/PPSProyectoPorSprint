import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { verifyToken } from "@exproof/auth";
import prisma from "@exproof/db";

declare module "fastify" {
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
  fastify.decorateRequest("user", undefined);

  fastify.addHook(
    "preHandler",
    async (request: FastifyRequest, reply: FastifyReply) => {
      await authenticateUser(request, reply);
    },
  );
}

export async function authenticateUser(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const fastify = request.server as FastifyInstance;

  fastify.log.info(
    { url: request.url, method: request.method },
    "[Auth] authenticateUser called",
  );

  const publicRoutes = [
    "/health",
    "/auth/login",
    "/auth/register/request",
    "/auth/register/verify",
    "/auth/password-reset/request",
    "/auth/password-reset/verify",
    "/auth/password-reset/confirm",
    "/auth/email/verify",
    "/auth/email/resend",
    "/catalog",
    "/docs",
  ];

  if (publicRoutes.some((route) => request.url.startsWith(route))) {
    return;
  }

  const authHeader = request.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    fastify.log.info(
      { authHeader, url: request.url },
      "[Auth] No Bearer token",
    );
    return reply.status(401).send({
      success: false,
      error: {
        code: "UNAUTHORIZED",
        message: "Token de autenticación requerido",
      },
    });
  }

  try {
    const token = authHeader.substring(7);
    fastify.log.info(
      { url: request.url, tokenPrefix: token.substring(0, 20) },
      "[Auth] Verifying",
    );

    const payload = await verifyToken(token);

    if (payload.type !== "access") {
      throw new Error("Token inválido");
    }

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
      throw new Error("Usuario no encontrado o inactivo");
    }

    request.user = {
      id: user.id,
      email: user.email,
      roleId: user.roleId,
      roleLevel: user.role.level,
      roleSlug: user.role.slug,
      permissions: user.role.permissions.map(
        (rp: { permission: { module: string; action: string } }) =>
          `${rp.permission.module}:${rp.permission.action}`,
      ),
    };

    fastify.log.info(
      {
        url: request.url,
        userEmail: request.user.email,
        roleLevel: request.user.roleLevel,
        permissions: request.user.permissions,
        permissionCount: request.user.permissions.length,
      },
      "[Auth] User authenticated successfully",
    );
  } catch (error) {
    fastify.log.error(
      { error, url: request.url },
      "[Auth] Token verification failed",
    );
    return reply.status(401).send({
      success: false,
      error: {
        code: "UNAUTHORIZED",
        message: "Token inválido o expirado",
      },
    });
  }
}

export function requirePermission(permission: string) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const log = reply.log;
    log.info(
      {
        url: request.url,
        userEmail: request.user?.email || "NO_USER",
        permissions: request.user?.permissions || [],
        required: permission,
        hasUser: !!request.user,
      },
      "[RequirePermission] Checking",
    );

    if (!request.user) {
      return reply.status(401).send({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "No autenticado - request.user es undefined",
        },
      });
    }

    if (!request.user.permissions.includes(permission)) {
      return reply.status(403).send({
        success: false,
        error: {
          code: "FORBIDDEN",
          message: `Permiso requerido: ${permission}`,
        },
      });
    }
  };
}

export function requirePermissions(...permissions: string[]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.user) {
      return reply.status(401).send({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "No autenticado",
        },
      });
    }

    const missingPermissions = permissions.filter(
      (perm) => !request.user!.permissions.includes(perm),
    );

    if (missingPermissions.length > 0) {
      return reply.status(403).send({
        success: false,
        error: {
          code: "FORBIDDEN",
          message: `Permisos requeridos: ${missingPermissions.join(", ")}`,
        },
      });
    }
  };
}

export function requireAnyPermission(...permissions: string[]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.user) {
      return reply.status(401).send({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "No autenticado",
        },
      });
    }

    const hasAnyPermission = permissions.some((perm) =>
      request.user!.permissions.includes(perm),
    );

    if (!hasAnyPermission) {
      return reply.status(403).send({
        success: false,
        error: {
          code: "FORBIDDEN",
          message: `Al menos uno de estos permisos es requerido: ${permissions.join(", ")}`,
        },
      });
    }
  };
}

export function requireModuleAccess(module: string, ...actions: string[]) {
  const permissions = actions.map((action) => `${module}:${action}`);
  return requirePermissions(...permissions);
}

export function requireAnyModuleAction(module: string, ...actions: string[]) {
  const permissions = actions.map((action) => `${module}:${action}`);
  return requireAnyPermission(...permissions);
}

export function requireMinLevel(minLevel: number) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.user) {
      return reply.status(401).send({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "No autenticado",
        },
      });
    }

    if (request.user.roleLevel > minLevel) {
      return reply.status(403).send({
        success: false,
        error: {
          code: "FORBIDDEN",
          message: `Nivel de rol insuficiente. Se requiere nivel ${minLevel} o superior`,
        },
      });
    }
  };
}

export function requireRoleAccess() {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.user) {
      return reply.status(401).send({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "No autenticado",
        },
      });
    }
  };
}

export function canManageUser(
  currentUserLevel: number,
  targetUserLevel: number,
): boolean {
  if (currentUserLevel === 1) return true;
  if (currentUserLevel === 2 && targetUserLevel >= 2) return true;
  return false;
}

export function canManageRole(
  currentUserLevel: number,
  targetRoleLevel: number,
): boolean {
  if (currentUserLevel === 1) return true;
  return false;
}

export function getMaxAccessibleLevel(currentUserLevel: number): number {
  if (currentUserLevel === 1) return 1;
  return currentUserLevel;
}
