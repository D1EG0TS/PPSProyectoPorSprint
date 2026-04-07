import { FastifyInstance } from "fastify";
import {
  loginHandler,
  login2FAVerifyHandler,
  registerHandler,
  registerRequestHandler,
  registerVerifyHandler,
  logoutHandler,
  refreshHandler,
  meHandler,
  requestPasswordResetHandler,
  confirmPasswordResetHandler,
  revokeAllSessionsHandler,
  listSessionsHandler,
  revokeSessionHandler,
} from "./controller";
import {
  verifyEmailHandler,
  resendVerificationHandler,
  setup2FAHandler,
  verify2FAHandler,
  disable2FAHandler,
  get2FAStatusHandler,
} from "./verification";
import {
  loginSchema,
  login2FAVerifySchema,
  registerSchema,
  registerRequestSchema,
  registerVerifySchema,
  refreshTokenSchema,
  logoutSchema,
  requestPasswordResetSchema,
  confirmPasswordResetSchema,
  sessionIdParamSchema,
  verifyEmailSchema,
  resendVerificationSchema,
  verify2FASchema,
  disable2FASchema,
} from "@exproof/schemas";
import { AUTH_RATE_LIMITS } from "../../plugins/rate-limit";

export async function authRoutes(fastify: FastifyInstance) {
  fastify.post(
    "/login",
    {
      schema: { body: loginSchema },
      config: { rateLimit: AUTH_RATE_LIMITS.login },
    },
    loginHandler,
  );
  fastify.post(
    "/login/2fa-verify",
    {
      schema: { body: login2FAVerifySchema },
      config: { rateLimit: AUTH_RATE_LIMITS.login },
    },
    login2FAVerifyHandler,
  );
  fastify.post(
    "/register",
    { schema: { body: registerSchema } },
    registerHandler,
  );
  fastify.post(
    "/register/request",
    {
      schema: { body: registerRequestSchema },
      config: { rateLimit: AUTH_RATE_LIMITS.registerRequest },
    },
    registerRequestHandler,
  );
  fastify.post(
    "/register/verify",
    {
      schema: { body: registerVerifySchema },
      config: { rateLimit: AUTH_RATE_LIMITS.registerVerify },
    },
    registerVerifyHandler,
  );
  fastify.post("/refresh", refreshHandler);
  fastify.post(
    "/password-reset/request",
    {
      schema: { body: requestPasswordResetSchema },
      config: { rateLimit: AUTH_RATE_LIMITS.passwordReset },
    },
    requestPasswordResetHandler,
  );
  fastify.post(
    "/password-reset/confirm",
    {
      schema: { body: confirmPasswordResetSchema },
      config: { rateLimit: AUTH_RATE_LIMITS.passwordReset },
    },
    confirmPasswordResetHandler,
  );

  fastify.post("/logout", logoutHandler);
  fastify.get("/me", meHandler);

  fastify.get("/sessions", listSessionsHandler);
  fastify.delete(
    "/sessions/:id",
    { schema: { params: sessionIdParamSchema } },
    revokeSessionHandler,
  );
  fastify.post("/sessions/revoke-all", revokeAllSessionsHandler);

  fastify.post(
    "/email/verify",
    { schema: { body: verifyEmailSchema } },
    verifyEmailHandler,
  );
  fastify.post(
    "/email/resend",
    { schema: { body: resendVerificationSchema } },
    resendVerificationHandler,
  );

  fastify.get("/2fa/status", get2FAStatusHandler);
  fastify.post("/2fa/setup", setup2FAHandler);
  fastify.post(
    "/2fa/verify",
    { schema: { body: verify2FASchema } },
    verify2FAHandler,
  );
  fastify.post(
    "/2fa/disable",
    { schema: { body: disable2FASchema } },
    disable2FAHandler,
  );
}
