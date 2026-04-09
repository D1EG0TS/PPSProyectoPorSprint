import { FastifyInstance } from "fastify";
import {
  listUsersHandler,
  getUserHandler,
  createUserHandler,
  updateUserHandler,
  deleteUserHandler,
  getAvailableRolesHandler,
  toggleUserStatusHandler,
} from "./controller";
import {
  createUserSchema,
  updateUserSchema,
  queryUserSchema,
  idParamSchema,
} from "@exproof/schemas";
import { authenticateUser, requirePermission } from "../../plugins/auth";

export async function userRoutes(fastify: FastifyInstance) {
  fastify.get(
    "/",
    {
      preHandler: [authenticateUser, requirePermission("users:read")],
      schema: { querystring: queryUserSchema },
    },
    listUsersHandler,
  );

  fastify.get(
    "/roles",
    {
      preHandler: [authenticateUser, requirePermission("users:read")],
    },
    getAvailableRolesHandler,
  );

  fastify.get(
    "/:id",
    {
      preHandler: [authenticateUser, requirePermission("users:read")],
      schema: { params: idParamSchema },
    },
    getUserHandler,
  );

  fastify.post(
    "/",
    {
      preHandler: [authenticateUser, requirePermission("users:create")],
      schema: { body: createUserSchema },
    },
    createUserHandler,
  );

  fastify.put(
    "/:id",
    {
      preHandler: [authenticateUser, requirePermission("users:update")],
      schema: { params: idParamSchema, body: updateUserSchema },
    },
    updateUserHandler,
  );

  fastify.post(
    "/:id/toggle-status",
    {
      preHandler: [authenticateUser, requirePermission("users:update")],
      schema: { params: idParamSchema },
    },
    toggleUserStatusHandler,
  );

  fastify.delete(
    "/:id",
    {
      preHandler: [authenticateUser, requirePermission("users:delete")],
      schema: { params: idParamSchema },
    },
    deleteUserHandler,
  );
}
