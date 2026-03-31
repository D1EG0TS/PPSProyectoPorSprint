import { FastifyRequest, FastifyReply } from "fastify";
import prisma from "@exproof/db";
import { comparePassword } from "@exproof/auth";
import {
  createTwoFactorSecret,
  createOtpAuthUrl,
  validateTwoFactorCode,
} from "@exproof/auth";
import { randomBytes } from "crypto";

const EMAIL_VERIFICATION_EXPIRY_HOURS = 24;

type VerifyEmailRequest = FastifyRequest<{ Body: { token: string } }>;
type ResendVerificationRequest = FastifyRequest<{ Body: { email: string } }>;
type Verify2FARequest = FastifyRequest<{ Body: { code: string } }>;
type Disable2FARequest = FastifyRequest<{
  Body: { password: string; code: string };
}>;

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

export async function setup2FAHandler(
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

  const user = await prisma.user.findUnique({
    where: { id: request.user.id },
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

  if (user.twoFactorEnabled) {
    return reply.status(400).send({
      success: false,
      error: {
        code: "2FA_ALREADY_ENABLED",
        message: "La autenticación de dos factores ya está habilitada",
      },
    });
  }

  const secret = createTwoFactorSecret();
  const otpauthUrl = createOtpAuthUrl(secret, user.email);

  await prisma.user.update({
    where: { id: user.id },
    data: { twoFactorSecret: secret },
  });

  await createAuditLog(
    user.id,
    "2FA_SETUP_INITIATED",
    "User",
    user.id,
    request.ip,
    request.headers["user-agent"] || null,
  );

  return reply.send({
    success: true,
    data: {
      secret,
      otpauthUrl,
      message: "Escanea el código QR con tu aplicación de autenticación",
    },
  });
}

export async function verify2FAHandler(
  request: Verify2FARequest,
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

  const { code } = request.body;

  const user = await prisma.user.findUnique({
    where: { id: request.user.id },
  });

  if (!user || !user.twoFactorSecret) {
    return reply.status(400).send({
      success: false,
      error: {
        code: "2FA_NOT_SETUP",
        message: "La autenticación de dos factores no está configurada",
      },
    });
  }

  const isValid = await validateTwoFactorCode(user.twoFactorSecret, code);

  if (!isValid) {
    await createAuditLog(
      user.id,
      "2FA_VERIFY_FAILED",
      "User",
      user.id,
      request.ip,
      request.headers["user-agent"] || null,
    );

    return reply.status(400).send({
      success: false,
      error: {
        code: "INVALID_CODE",
        message: "Código inválido",
      },
    });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { twoFactorEnabled: true },
  });

  await createAuditLog(
    user.id,
    "2FA_ENABLED",
    "User",
    user.id,
    request.ip,
    request.headers["user-agent"] || null,
  );

  return reply.send({
    success: true,
    message: "Autenticación de dos factores habilitada correctamente",
  });
}

export async function disable2FAHandler(
  request: Disable2FARequest,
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

  const { password, code } = request.body;

  const user = await prisma.user.findUnique({
    where: { id: request.user.id },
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

  if (!user.twoFactorEnabled) {
    return reply.status(400).send({
      success: false,
      error: {
        code: "2FA_NOT_ENABLED",
        message: "La autenticación de dos factores no está habilitada",
      },
    });
  }

  const isPasswordValid = await comparePassword(password, user.password);
  if (!isPasswordValid) {
    return reply.status(401).send({
      success: false,
      error: {
        code: "INVALID_PASSWORD",
        message: "Contraseña incorrecta",
      },
    });
  }

  const isCodeValid = await validateTwoFactorCode(
    user.twoFactorSecret || "",
    code,
  );
  if (!isCodeValid) {
    await createAuditLog(
      user.id,
      "2FA_DISABLE_FAILED",
      "User",
      user.id,
      request.ip,
      request.headers["user-agent"] || null,
    );

    return reply.status(400).send({
      success: false,
      error: {
        code: "INVALID_CODE",
        message: "Código de verificación inválido",
      },
    });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { twoFactorEnabled: false, twoFactorSecret: null },
  });

  await createAuditLog(
    user.id,
    "2FA_DISABLED",
    "User",
    user.id,
    request.ip,
    request.headers["user-agent"] || null,
  );

  return reply.send({
    success: true,
    message: "Autenticación de dos factores deshabilitada",
  });
}

export async function verifyEmailHandler(
  request: VerifyEmailRequest,
  reply: FastifyReply,
) {
  const { token } = request.body;

  const verification = await prisma.emailVerification.findUnique({
    where: { token },
    include: { user: true },
  });

  if (!verification) {
    return reply.status(400).send({
      success: false,
      error: {
        code: "INVALID_TOKEN",
        message: "Token de verificación inválido",
      },
    });
  }

  if (verification.usedAt) {
    return reply.status(400).send({
      success: false,
      error: {
        code: "TOKEN_USED",
        message: "Este token ya fue utilizado",
      },
    });
  }

  if (verification.expiresAt < new Date()) {
    return reply.status(400).send({
      success: false,
      error: {
        code: "TOKEN_EXPIRED",
        message: "El token ha expirado",
      },
    });
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: verification.userId },
      data: {
        emailVerifiedAt: new Date(),
        emailVerificationToken: null,
      },
    }),
    prisma.emailVerification.update({
      where: { id: verification.id },
      data: { usedAt: new Date() },
    }),
  ]);

  await createAuditLog(
    verification.userId,
    "EMAIL_VERIFIED",
    "User",
    verification.userId,
    request.ip,
    request.headers["user-agent"] || null,
  );

  return reply.send({
    success: true,
    message: "Email verificado correctamente",
  });
}

export async function resendVerificationHandler(
  request: ResendVerificationRequest,
  reply: FastifyReply,
) {
  const { email } = request.body;

  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    return reply.send({
      success: true,
      message: "Si el email existe, recibirás un enlace de verificación",
    });
  }

  if (user.emailVerifiedAt) {
    return reply.status(400).send({
      success: false,
      error: {
        code: "EMAIL_ALREADY_VERIFIED",
        message: "Este email ya está verificado",
      },
    });
  }

  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(
    Date.now() + EMAIL_VERIFICATION_EXPIRY_HOURS * 60 * 60 * 1000,
  );

  await prisma.emailVerification.create({
    data: {
      userId: user.id,
      token,
      expiresAt,
    },
  });

  if (process.env.NODE_ENV === "development") {
    console.log(`[EMAIL VERIFICATION] Token for ${email}: ${token}`);
  }

  return reply.send({
    success: true,
    message:
      "Si el email existe y no está verificado, recibirás un enlace de verificación",
  });
}

export async function get2FAStatusHandler(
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

  const user = await prisma.user.findUnique({
    where: { id: request.user.id },
    select: { twoFactorEnabled: true },
  });

  return reply.send({
    success: true,
    data: {
      enabled: user?.twoFactorEnabled || false,
    },
  });
}
