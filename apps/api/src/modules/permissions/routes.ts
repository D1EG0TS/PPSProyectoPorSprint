import { FastifyInstance } from "fastify";
import { listPermissionsHandler } from "./controller";
import { authenticateUser, requirePermission } from "../../plugins/auth";

export async function permissionRoutes(fastify: FastifyInstance) {
  fastify.get(
    "/",
    { preHandler: [authenticateUser, requirePermission("users:read")] },
    listPermissionsHandler,
  );
}
