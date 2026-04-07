import { FastifyInstance } from "fastify";
import { listPermissionsHandler } from "./controller";
import { queryPermissionSchema } from "@exproof/schemas";
import { requirePermission } from "../../plugins/auth";

export async function permissionRoutes(fastify: FastifyInstance) {
  fastify.get(
    "/",
    {
      preHandler: [requirePermission("users:read")],
      schema: { querystring: queryPermissionSchema },
    },
    listPermissionsHandler,
  );
}
