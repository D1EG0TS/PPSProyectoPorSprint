import { FastifyInstance } from "fastify";
import {
  listRolesHandler,
  getRoleHandler,
  updateRoleHandler,
} from "./controller";
import { requirePermission, requireMinLevel } from "../../plugins/auth";

export async function roleRoutes(fastify: FastifyInstance) {
  fastify.get(
    "/",
    { preHandler: [requirePermission("users:read")] },
    listRolesHandler,
  );

  fastify.get(
    "/:id",
    { preHandler: [requirePermission("users:read")] },
    getRoleHandler,
  );

  fastify.put("/:id", { preHandler: [requireMinLevel(1)] }, updateRoleHandler);
}
