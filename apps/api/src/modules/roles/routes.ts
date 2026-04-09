import { FastifyInstance } from "fastify";
import {
  listRolesHandler,
  getRoleHandler,
  updateRoleHandler,
} from "./controller";
import {
  authenticateUser,
  requirePermission,
  requireMinLevel,
} from "../../plugins/auth";

export async function roleRoutes(fastify: FastifyInstance) {
  fastify.get(
    "/",
    { preHandler: [authenticateUser, requirePermission("users:read")] },
    listRolesHandler,
  );

  fastify.get(
    "/:id",
    { preHandler: [authenticateUser, requirePermission("users:read")] },
    getRoleHandler,
  );

  fastify.put(
    "/:id",
    { preHandler: [authenticateUser, requireMinLevel(1)] },
    updateRoleHandler,
  );
}
