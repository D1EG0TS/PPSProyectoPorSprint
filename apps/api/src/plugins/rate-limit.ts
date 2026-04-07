import { FastifyInstance, FastifyRequest } from "fastify";
import rateLimit from "@fastify/rate-limit";

export const AUTH_RATE_LIMITS = {
  login: { max: 5, timeWindow: "1 minute" },
  registerRequest: { max: 3, timeWindow: "1 minute" },
  registerVerify: { max: 5, timeWindow: "1 minute" },
  passwordReset: { max: 3, timeWindow: "1 minute" },
} as const;

export async function registerRateLimitPlugin(
  app: FastifyInstance,
): Promise<void> {
  await app.register(rateLimit, {
    max: 100,
    timeWindow: "1 minute",
    keyGenerator: (request: FastifyRequest) => {
      return request.ip || "127.0.0.1";
    },
    errorResponseBuilder: (
      request: FastifyRequest,
      context: { after: string; max: number; ttl: number },
    ) => ({
      success: false,
      error: {
        code: "RATE_LIMIT_EXCEEDED",
        message: `Demasiadas solicitudes. Intenta en ${context.after}`,
        retryAfter: context.ttl,
      },
    }),
    addHeadersOnExceeding: {
      "x-ratelimit-limit": true,
      "x-ratelimit-remaining": true,
      "x-ratelimit-reset": true,
    },
    addHeaders: {
      "x-ratelimit-limit": true,
      "x-ratelimit-remaining": true,
      "x-ratelimit-reset": true,
      "retry-after": true,
    },
  });

  if (process.env.REDIS_URL) {
    app.log.info(
      "Redis available for rate limiting at: " + process.env.REDIS_URL,
    );
  }
}
