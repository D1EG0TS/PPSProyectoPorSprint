import Fastify, { FastifyError, FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import cookie from "@fastify/cookie";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import multipart from "@fastify/multipart";
import fastifyStatic from "@fastify/static";
import path from "path";
import {
  serializerCompiler,
  validatorCompiler,
  ZodTypeProvider,
  jsonSchemaTransform,
} from "fastify-type-provider-zod";

import { authRoutes } from "./modules/auth/routes";
import { userRoutes } from "./modules/users/routes";
import { healthRoutes } from "./modules/health/routes";
import { auditRoutes } from "./modules/audit/routes";
import { roleRoutes } from "./modules/roles/routes";
import { permissionRoutes } from "./modules/permissions/routes";
import { inventoryRoutes } from "./modules/inventory/routes";
import { requestRoutes } from "./modules/requests/routes";
import { catalogRoutes } from "./modules/catalog/routes";
import { fleetRoutes } from "./modules/fleet/routes";
import { authPlugin } from "./plugins/auth";
import { registerRateLimitPlugin } from "./plugins/rate-limit";

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: {
      level: process.env.LOG_LEVEL || "info",
    },
  });

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  const appWithProvider = app.withTypeProvider<ZodTypeProvider>();

  await appWithProvider.register(cors, {
    origin: (origin, callback) => {
      if (!origin) {
        return callback(null, true);
      }

      const allowedOriginsFromEnv =
        process.env.ALLOWED_ORIGINS?.split(",")
          .map((o) => o.trim())
          .filter(Boolean) || [];

      const allowedOrigins =
        allowedOriginsFromEnv.length > 0
          ? allowedOriginsFromEnv
          : [
              "http://localhost:3000",
              "http://localhost:3001",
              "http://127.0.0.1:3000",
              "http://127.0.0.1:3001",
              "http://10.0.2.2:3000",
              "http://10.0.2.2:3001",
            ];

      const allowedPatterns = [
        /^http:\/\/192\.168\.1\.\d{1,3}(:\d+)?$/,
        /^http:\/\/172\.1[789]\.\d{1,3}\.\d{1,3}(:\d+)?$/,
      ];

      const isAllowedOrigin = allowedOrigins.includes(origin);
      const isAllowedPattern = allowedPatterns.some((pattern) =>
        pattern.test(origin),
      );

      if (isAllowedOrigin || isAllowedPattern) {
        return callback(null, origin);
      }

      callback(new Error("Origin no permitido"), false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    exposedHeaders: ["set-cookie"],
  });

  await appWithProvider.register(cookie, {
    secret:
      process.env.COOKIE_SECRET || "my-cookie-secret-key-change-in-production",
    parseOptions: {},
  });

  // Multipart for file uploads
  await appWithProvider.register(multipart, {
    limits: {
      fileSize: 10 * 1024 * 1024, // 10MB max
      files: 10,
    },
  });

  // Static files for uploads
  await appWithProvider.register(fastifyStatic, {
    root: path.join(process.cwd(), "uploads"),
    prefix: "/uploads/",
    decorateReply: false,
  });

  await registerRateLimitPlugin(appWithProvider);

  await appWithProvider.register(swagger, {
    transform: jsonSchemaTransform,
    openapi: {
      info: {
        title: "ExProof API",
        description: "Sistema de gestión empresarial",
        version: "1.0.0",
      },
      servers: [
        {
          url: process.env.API_URL || "http://localhost:3001",
          description: "Development",
        },
      ],
    },
  });

  await appWithProvider.register(swaggerUi, {
    routePrefix: "/docs",
  });

  await appWithProvider.register(authPlugin);

  await appWithProvider.register(healthRoutes, { prefix: "/health" });
  await appWithProvider.register(authRoutes, { prefix: "/auth" });
  await appWithProvider.register(catalogRoutes, { prefix: "/catalog" });
  await appWithProvider.register(userRoutes, { prefix: "/users" });
  await appWithProvider.register(auditRoutes, { prefix: "/audit" });
  await appWithProvider.register(roleRoutes, { prefix: "/roles" });
  await appWithProvider.register(permissionRoutes, { prefix: "/permissions" });
  await appWithProvider.register(inventoryRoutes, { prefix: "/inventory" });
  await appWithProvider.register(fleetRoutes, { prefix: "/fleet" });
  await appWithProvider.register(requestRoutes, { prefix: "/requests" });

  appWithProvider.setErrorHandler((error: FastifyError, request, reply) => {
    appWithProvider.log.error(error);

    if (error.validation) {
      return reply.status(400).send({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Datos de entrada inválidos",
          details: error.validation.map((v) => ({
            field: v.instancePath || v.params?.missingProperty || "unknown",
            message: v.message || "Campo requerido",
          })),
        },
      });
    }

    return reply.status(error.statusCode || 500).send({
      success: false,
      error: {
        code: error.code || "INTERNAL_ERROR",
        message: error.message || "Error interno del servidor",
      },
    });
  });

  return appWithProvider;
}
