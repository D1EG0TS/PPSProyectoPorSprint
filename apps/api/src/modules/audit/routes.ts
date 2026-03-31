import { FastifyInstance } from "fastify";
import { listAuditLogsHandler, getAuditLogHandler } from "./controller";
import { queryAuditSchema, idParamSchema } from "@exproof/schemas";
import { requireMinLevel } from "../../plugins/auth";

export async function auditRoutes(fastify: FastifyInstance) {
  fastify.addHook("preHandler", requireMinLevel(3));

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
