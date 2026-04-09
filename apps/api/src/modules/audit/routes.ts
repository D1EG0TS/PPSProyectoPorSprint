import { FastifyInstance } from "fastify";
import { listAuditLogsHandler, getAuditLogHandler } from "./controller";
import { queryAuditSchema, idParamSchema } from "@exproof/schemas";
import { authenticateUser, requireMinLevel } from "../../plugins/auth";

export async function auditRoutes(fastify: FastifyInstance) {
  fastify.addHook("preHandler", async (req, reply) => {
    await authenticateUser(req, reply);
    await requireMinLevel(3)(req, reply);
  });

  fastify.get(
    "/",
    {
      schema: { querystring: queryAuditSchema },
    },
    listAuditLogsHandler,
  );

  fastify.get(
    "/:id",
    {
      schema: { params: idParamSchema },
    },
    getAuditLogHandler,
  );
}
