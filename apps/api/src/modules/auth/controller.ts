import { FastifyRequest, FastifyReply } from "fastify";
import type {
  LoginInput,
  RegisterInput,
  RegisterRequestInput,
  RegisterVerifyInput,
  RefreshTokenInput,
  LogoutInput,
  RequestPasswordResetInput,
  ConfirmPasswordResetInput,
} from "@exproof/schemas";
import prisma from "@exproof/db";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyToken,
  getAccessTokenExpiry,
  REFRESH_TOKEN_COOKIE_NAME,
  buildUserTokenPayload,
  hashPassword,
  bcrypt,
} from "@exproof/auth";
import { comparePassword } from "@exproof/auth";
import { randomBytes } from "crypto";
import { sendRegistrationCode } from "@exproof/email";

type LoginRequest = FastifyRequest<{ Body: LoginInput }>;
type RegisterRequest = FastifyRequest<{ Body: RegisterInput }>;
type RegisterRequestHandler = FastifyRequest<{ Body: RegisterRequestInput }>;
type RegisterVerifyHandler = FastifyRequest<{ Body: RegisterVerifyInput }>;
type RefreshRequest = FastifyRequest<{ Body: RefreshTokenInput }>;
type LogoutRequest = FastifyRequest<{ Body: LogoutInput }>;
type RequestPasswordResetRequest = FastifyRequest<{
  Body: RequestPasswordResetInput;
}>;
type ConfirmPasswordResetRequest = FastifyRequest<{
  Body: ConfirmPasswordResetInput;
}>;

const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MINUTES = 15;

const REFRESH_TOKEN_COOKIE_MAX_AGE = 7 * 24 * 60 * 60;

function setRefreshTokenCookie(
  reply: FastifyReply,
  token: string,
): FastifyReply {
  const isProduction = process.env.NODE_ENV === "production";

  return (reply as any).setCookie(REFRESH_TOKEN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "strict" : "lax",
    path: "/",
    maxAge: REFRESH_TOKEN_COOKIE_MAX_AGE,
  });
}

function clearRefreshTokenCookie(reply: FastifyReply): FastifyReply {
  return (reply as any).clearCookie(REFRESH_TOKEN_COOKIE_NAME, {
    path: "/",
  });
}

type UserWithRole = Awaited<ReturnType<typeof prisma.user.findUnique>> & {
  role: {
    level: number;
    slug: string;
    permissions: Array<{ permission: { module: string; action: string } }>;
  };
};

interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

interface AuthResponse {
  user: UserWithRole;
  tokens: AuthTokens;
  ip: string | null;
  userAgent: string | null;
}

async function generateAuthTokens(
  user: UserWithRole,
  ip: string | null,
  userAgent: string | null,
): Promise<AuthResponse> {
  const tokenPayload = buildUserTokenPayload(user);

  const [accessToken, refreshToken] = await Promise.all([
    generateAccessToken(tokenPayload),
    generateRefreshToken(tokenPayload),
  ]);

  await prisma.session.create({
    data: {
      userId: user.id,
      refreshToken,
      userAgent,
      ip,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_COOKIE_MAX_AGE * 1000),
    },
  });

  return { user, tokens: { accessToken, refreshToken }, ip, userAgent };
}

async function createAuditLog(
  userId: string | null,
  action: string,
  entity: string,
  entityId: string | null,
  ip: string | null,
  userAgent: string | null,
) {
  await prisma.auditLog.create({
    data: {
      userId,
      action,
      entity,
      entityId,
      ip,
      userAgent,
    },
  });
}

async function checkFailedLogin(email: string, ip: string | null) {
  const failedLogin = await prisma.failedLogin.findFirst({
    where: { email },
  });

  if (failedLogin?.lockedAt) {
    const lockoutEnd = new Date(
      failedLogin.lockedAt.getTime() + LOCKOUT_DURATION_MINUTES * 60 * 1000,
    );
    if (new Date() < lockoutEnd) {
      return {
        locked: true,
        remainingMinutes: Math.ceil(
          (lockoutEnd.getTime() - Date.now()) / 60000,
        ),
      };
    }
  }

  return { locked: false };
}

async function recordFailedLogin(email: string, ip: string | null) {
  const existing = await prisma.failedLogin.findFirst({ where: { email } });

  if (existing) {
    const newAttempts = existing.attempts + 1;
    const shouldLock = newAttempts >= MAX_LOGIN_ATTEMPTS;

    await prisma.failedLogin.update({
      where: { id: existing.id },
      data: {
        attempts: newAttempts,
        lockedAt: shouldLock ? new Date() : existing.lockedAt,
        ip,
      },
    });

    return { attempts: newAttempts, locked: shouldLock };
  } else {
    await prisma.failedLogin.create({
      data: { email, ip, attempts: 1 },
    });
    return { attempts: 1, locked: false };
  }
}

async function clearFailedLogin(email: string) {
  await prisma.failedLogin.deleteMany({ where: { email } });
}

export async function loginHandler(request: LoginRequest, reply: FastifyReply) {
  const { email, password } = request.body;
  const ip = request.ip;
  const userAgent = request.headers["user-agent"] || null;

  const lockCheck = await checkFailedLogin(email, ip);
  if (lockCheck.locked) {
    await createAuditLog(null, "LOGIN_BLOCKED", "User", null, ip, userAgent);
    return reply.status(429).send({
      success: false,
      error: {
        code: "ACCOUNT_LOCKED",
        message: `Demasiados intentos. Intenta en ${lockCheck.remainingMinutes} minutos`,
      },
    });
  }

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
    const failRecord = await recordFailedLogin(email, ip);
    await createAuditLog(null, "LOGIN_FAILED", "User", null, ip, userAgent);

    if (failRecord.locked) {
      return reply.status(429).send({
        success: false,
        error: {
          code: "ACCOUNT_LOCKED",
          message: `Demasiados intentos fallidos. La cuenta ha sido bloqueada por ${LOCKOUT_DURATION_MINUTES} minutos`,
        },
      });
    }

    return reply.status(401).send({
      success: false,
      error: {
        code: "INVALID_CREDENTIALS",
        message: "Credenciales inválidas",
      },
    });
  }

  const isValid = await comparePassword(password, user.password);
  if (!isValid) {
    const failRecord = await recordFailedLogin(email, ip);
    await createAuditLog(
      user.id,
      "LOGIN_FAILED",
      "User",
      user.id,
      ip,
      userAgent,
    );

    if (failRecord.locked) {
      return reply.status(429).send({
        success: false,
        error: {
          code: "ACCOUNT_LOCKED",
          message: `Demasiados intentos fallidos. La cuenta ha sido bloqueda por ${LOCKOUT_DURATION_MINUTES} minutos`,
        },
      });
    }

    return reply.status(401).send({
      success: false,
      error: {
        code: "INVALID_CREDENTIALS",
        message: "Credenciales inválidas",
      },
    });
  }

  await clearFailedLogin(email);

  const [accessToken, refreshToken] = await Promise.all([
    generateAccessToken({
      sub: user.id,
      email: user.email,
      roleId: user.roleId,
      roleLevel: user.role.level,
      roleSlug: user.role.slug,
      permissions: user.role.permissions.map(
        (rp: { permission: { module: string; action: string } }) =>
          `${rp.permission.module}:${rp.permission.action}`,
      ),
    }),
    generateRefreshToken({
      sub: user.id,
      email: user.email,
      roleId: user.roleId,
      roleLevel: user.role.level,
      roleSlug: user.role.slug,
      permissions: user.role.permissions.map(
        (rp: { permission: { module: string; action: string } }) =>
          `${rp.permission.module}:${rp.permission.action}`,
      ),
    }),
  ]);

  await prisma.session.create({
    data: {
      userId: user.id,
      refreshToken,
      userAgent,
      ip,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  await createAuditLog(
    user.id,
    "LOGIN_SUCCESS",
    "User",
    user.id,
    ip,
    userAgent,
  );

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password: _, ...userWithoutPassword } = user;

  setRefreshTokenCookie(reply, refreshToken);

  return reply.send({
    success: true,
    data: {
      user: {
        ...userWithoutPassword,
        permissions: user.role.permissions.map(
          (rp: { permission: { module: string; action: string } }) =>
            `${rp.permission.module}:${rp.permission.action}`,
        ),
      },
      tokens: {
        accessToken,
        expiresIn: getAccessTokenExpiry(),
      },
    },
  });
}

export async function registerHandler(
  request: RegisterRequest,
  reply: FastifyReply,
) {
  const { email, password, firstName, lastName, roleId } = request.body;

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

  // Get default role (Operative) if not specified
  const role = roleId
    ? await prisma.role.findUnique({ where: { id: roleId } })
    : await prisma.role.findUnique({ where: { slug: "operative" } });

  if (!role) {
    return reply.status(400).send({
      success: false,
      error: {
        code: "ROLE_NOT_FOUND",
        message: "Rol no encontrado",
      },
    });
  }

  // Check if role has account
  if (!role.hasAccount) {
    return reply.status(400).send({
      success: false,
      error: {
        code: "ROLE_NO_ACCOUNT",
        message: "Este rol no permite cuentas de usuario",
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
      permissions: user.role.permissions.map(
        (rp: { permission: { module: string; action: string } }) =>
          `${rp.permission.module}:${rp.permission.action}`,
      ),
    }),
    generateRefreshToken({
      sub: user.id,
      email: user.email,
      roleId: user.roleId,
      roleLevel: user.role.level,
      roleSlug: user.role.slug,
      permissions: user.role.permissions.map(
        (rp: { permission: { module: string; action: string } }) =>
          `${rp.permission.module}:${rp.permission.action}`,
      ),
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

  setRefreshTokenCookie(reply, refreshToken);

  return reply.status(201).send({
    success: true,
    data: {
      user: {
        ...userWithoutPassword,
        permissions: user.role.permissions.map(
          (rp: { permission: { module: string; action: string } }) =>
            `${rp.permission.module}:${rp.permission.action}`,
        ),
      },
      tokens: {
        accessToken,
        expiresIn: getAccessTokenExpiry(),
      },
    },
  });
}

const ALLOWED_DOMAIN = "@exprooftecmx.com";
const REGISTRATION_CODE_EXPIRY_MINUTES = 15;

function generateSixDigitCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function registerRequestHandler(
  request: RegisterRequestHandler,
  reply: FastifyReply,
) {
  const { email, firstName, lastName } = request.body;

  if (!email.toLowerCase().endsWith(ALLOWED_DOMAIN)) {
    return reply.status(400).send({
      success: false,
      error: {
        code: "INVALID_DOMAIN",
        message: `Solo se permiten correos con dominio ${ALLOWED_DOMAIN}`,
      },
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

  await prisma.registrationCode.deleteMany({
    where: { email },
  });

  const code = generateSixDigitCode();
  const hashedCode = await bcrypt.hash(code, 10);
  const expiresAt = new Date(
    Date.now() + REGISTRATION_CODE_EXPIRY_MINUTES * 60 * 1000,
  );

  await prisma.registrationCode.create({
    data: {
      email,
      code: hashedCode,
      firstName,
      lastName,
      expiresAt,
      maxAttempts: 3,
    },
  });

  const emailResult = await sendRegistrationCode(
    email,
    firstName,
    code,
    REGISTRATION_CODE_EXPIRY_MINUTES,
  );

  if (!emailResult.success) {
    if (process.env.NODE_ENV === "development") {
      console.log(`[DEV] Registration code for ${email}: ${code}`);
      return reply.send({
        success: true,
        message: "Código de verificación (modo desarrollo)",
        devCode: code,
      });
    }

    return reply.status(500).send({
      success: false,
      error: {
        code: "EMAIL_FAILED",
        message: "No se pudo enviar el código de verificación",
      },
    });
  }

  return reply.send({
    success: true,
    message: "Código de verificación enviado a tu correo",
  });
}

export async function registerVerifyHandler(
  request: RegisterVerifyHandler,
  reply: FastifyReply,
) {
  const { email, code, password } = request.body;

  const registrationCode = await prisma.registrationCode.findFirst({
    where: {
      email,
      verifiedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!registrationCode) {
    return reply.status(400).send({
      success: false,
      error: {
        code: "CODE_NOT_FOUND",
        message: "Código de verificación no encontrado o expirado",
      },
    });
  }

  if (registrationCode.attempts >= registrationCode.maxAttempts) {
    await prisma.registrationCode.update({
      where: { id: registrationCode.id },
      data: { expiresAt: new Date() },
    });

    return reply.status(400).send({
      success: false,
      error: {
        code: "MAX_ATTEMPTS",
        message:
          "Has excedido el número máximo de intentos. Solicita un nuevo código.",
      },
    });
  }

  const isValid = await bcrypt.compare(code, registrationCode.code);

  if (!isValid) {
    await prisma.registrationCode.update({
      where: { id: registrationCode.id },
      data: { attempts: { increment: 1 } },
    });

    const attemptsRemaining =
      registrationCode.maxAttempts - registrationCode.attempts - 1;

    return reply.status(400).send({
      success: false,
      error: {
        code: "INVALID_CODE",
        message: "Código de verificación inválido",
        attemptsRemaining,
      },
    });
  }

  const role = await prisma.role.findUnique({
    where: { slug: "operative" },
  });

  if (!role || !role.hasAccount) {
    return reply.status(500).send({
      success: false,
      error: {
        code: "ROLE_ERROR",
        message: "Error al configurar el rol del usuario",
      },
    });
  }

  const hashedPassword = await hashPassword(password);

  const user = await prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      firstName: registrationCode.firstName || "Usuario",
      lastName: registrationCode.lastName || "Nuevo",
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

  await prisma.registrationCode.update({
    where: { id: registrationCode.id },
    data: { verifiedAt: new Date() },
  });

  const tokenPayload = buildUserTokenPayload(user);

  const [accessToken, refreshToken] = await Promise.all([
    generateAccessToken(tokenPayload),
    generateRefreshToken(tokenPayload),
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

  setRefreshTokenCookie(reply, refreshToken);

  return reply.status(201).send({
    success: true,
    data: {
      user: {
        ...userWithoutPassword,
        permissions: user.role.permissions.map(
          (rp: { permission: { module: string; action: string } }) =>
            `${rp.permission.module}:${rp.permission.action}`,
        ),
      },
      tokens: {
        accessToken,
        expiresIn: getAccessTokenExpiry(),
      },
    },
  });
}

export async function refreshHandler(
  request: RefreshRequest,
  reply: FastifyReply,
) {
  const cookies = (request as any).cookies as
    | Record<string, string>
    | undefined;
  const refreshToken =
    cookies?.[REFRESH_TOKEN_COOKIE_NAME] || request.body?.refreshToken;

  if (!refreshToken) {
    return reply.status(401).send({
      success: false,
      error: {
        code: "TOKEN_MISSING",
        message: "Refresh token requerido",
      },
    });
  }

  try {
    const payload = await verifyToken(refreshToken);

    if (payload.type !== "refresh") {
      throw new Error("Token inválido");
    }

    // Check if session exists and is not revoked
    const session = await prisma.session.findUnique({
      where: { refreshToken },
      include: {
        user: {
          include: {
            role: {
              include: { permissions: { include: { permission: true } } },
            },
          },
        },
      },
    });

    if (!session || session.revokedAt) {
      return reply.status(401).send({
        success: false,
        error: {
          code: "SESSION_INVALID",
          message: "Sesión inválida o revocada",
        },
      });
    }

    // Revoke old session and create new one (token rotation)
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
      permissions: session.user.role.permissions.map(
        (rp: { permission: { module: string; action: string } }) =>
          `${rp.permission.module}:${rp.permission.action}`,
      ),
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
      permissions: session.user.role.permissions.map(
        (rp: { permission: { module: string; action: string } }) =>
          `${rp.permission.module}:${rp.permission.action}`,
      ),
    });

    setRefreshTokenCookie(reply, newRefreshToken);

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
        code: "TOKEN_INVALID",
        message: "Refresh token inválido o expirado",
      },
    });
  }
}

export async function logoutHandler(
  request: LogoutRequest,
  reply: FastifyReply,
) {
  const cookies = (request as any).cookies as
    | Record<string, string>
    | undefined;
  const refreshToken =
    cookies?.[REFRESH_TOKEN_COOKIE_NAME] || request.body?.refreshToken;
  const ip = request.ip;
  const userAgent = request.headers["user-agent"] || null;

  if (refreshToken) {
    const session = await prisma.session.findUnique({
      where: { refreshToken },
    });

    if (session) {
      await createAuditLog(
        session.userId,
        "LOGOUT",
        "Session",
        session.id,
        ip,
        userAgent,
      );
    }

    await prisma.session.updateMany({
      where: { refreshToken },
      data: { revokedAt: new Date() },
    });
  }

  clearRefreshTokenCookie(reply);

  return reply.send({
    success: true,
    message: "Sesión cerrada correctamente",
  });
}

export async function requestPasswordResetHandler(
  request: RequestPasswordResetRequest,
  reply: FastifyReply,
) {
  const { email } = request.body;
  const ip = request.ip;
  const userAgent = request.headers["user-agent"] || null;

  const user = await prisma.user.findUnique({ where: { email } });

  if (user) {
    const token = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await prisma.passwordReset.create({
      data: {
        userId: user.id,
        token,
        expiresAt,
      },
    });

    await createAuditLog(
      user.id,
      "PASSWORD_RESET_REQUESTED",
      "User",
      user.id,
      ip,
      userAgent,
    );

    if (process.env.NODE_ENV === "development") {
      console.log(`[PASSWORD RESET] Token for ${email}: ${token}`);
    }
  }

  return reply.send({
    success: true,
    message:
      "Si el email existe, recibirás un enlace para restablecer tu contraseña",
  });
}

export async function confirmPasswordResetHandler(
  request: ConfirmPasswordResetRequest,
  reply: FastifyReply,
) {
  const { token, password } = request.body;
  const ip = request.ip;
  const userAgent = request.headers["user-agent"] || null;

  const passwordReset = await prisma.passwordReset.findUnique({
    where: { token },
    include: { user: true },
  });

  if (
    !passwordReset ||
    passwordReset.usedAt ||
    passwordReset.expiresAt < new Date()
  ) {
    return reply.status(400).send({
      success: false,
      error: {
        code: "INVALID_TOKEN",
        message: "Token inválido o expirado",
      },
    });
  }

  const hashedPassword = await hashPassword(password);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: passwordReset.userId },
      data: { password: hashedPassword },
    }),
    prisma.passwordReset.update({
      where: { id: passwordReset.id },
      data: { usedAt: new Date() },
    }),
    prisma.session.deleteMany({
      where: { userId: passwordReset.userId },
    }),
  ]);

  await createAuditLog(
    passwordReset.userId,
    "PASSWORD_RESET_COMPLETED",
    "User",
    passwordReset.userId,
    ip,
    userAgent,
  );
  await createAuditLog(
    passwordReset.userId,
    "ALL_SESSIONS_REVOKED",
    "User",
    passwordReset.userId,
    ip,
    userAgent,
  );

  return reply.send({
    success: true,
    message:
      "Contraseña actualizada correctamente. Todas las sesiones han sido cerradas.",
  });
}

export async function revokeAllSessionsHandler(
  request: FastifyRequest,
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

  const userId = request.user.id;
  const ip = request.ip;
  const userAgent = request.headers["user-agent"] || null;

  const result = await prisma.session.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });

  await createAuditLog(
    userId,
    "ALL_SESSIONS_REVOKED",
    "User",
    userId,
    ip,
    userAgent,
  );

  return reply.send({
    success: true,
    message: `${result.count} sesiones revocadas`,
    data: { revokedCount: result.count },
  });
}

export async function meHandler(request: FastifyRequest, reply: FastifyReply) {
  const authHeader = request.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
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
  } catch (error) {
    return reply.status(401).send({
      success: false,
      error: {
        code: "UNAUTHORIZED",
        message: "Token inválido o expirado",
      },
    });
  }
}

export async function listSessionsHandler(
  request: FastifyRequest,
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

  const sessions = await prisma.session.findMany({
    where: { userId: request.user.id, revokedAt: null },
    select: {
      id: true,
      userAgent: true,
      ip: true,
      createdAt: true,
      expiresAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return reply.send({
    success: true,
    data: sessions,
  });
}

export async function revokeSessionHandler(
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
  const ip = request.ip;
  const userAgent = request.headers["user-agent"] || null;

  const session = await prisma.session.findUnique({
    where: { id },
  });

  if (!session || session.userId !== request.user.id) {
    return reply.status(404).send({
      success: false,
      error: {
        code: "SESSION_NOT_FOUND",
        message: "Sesión no encontrada",
      },
    });
  }

  await prisma.session.update({
    where: { id },
    data: { revokedAt: new Date() },
  });

  await createAuditLog(
    request.user.id,
    "SESSION_REVOKED",
    "Session",
    id,
    ip,
    userAgent,
  );

  return reply.send({
    success: true,
    message: "Sesión revocada correctamente",
  });
}
