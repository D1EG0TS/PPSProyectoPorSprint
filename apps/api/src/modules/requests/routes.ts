import { FastifyInstance } from "fastify";
import { authenticateUser, requirePermission } from "../../plugins/auth";
import {
  listRequestsHandler,
  getRequestHandler,
  createRequestHandler,
  approveRequestHandler,
  rejectRequestHandler,
  cancelRequestHandler,
  listPendingRequestsHandler,
} from "./controller";

export async function requestRoutes(app: FastifyInstance) {
  // Listar solicitudes del usuario actual
  app.get(
    "/",
    { preHandler: [authenticateUser, requirePermission("requests:read")] },
    listRequestsHandler,
  );

  // Listar solicitudes pendientes (para aprobadores)
  app.get(
    "/pending",
    { preHandler: [authenticateUser, requirePermission("requests:read")] },
    listPendingRequestsHandler,
  );

  // Obtener una solicitud específica
  app.get(
    "/:id",
    { preHandler: [authenticateUser, requirePermission("requests:read")] },
    getRequestHandler,
  );

  // Crear nueva solicitud
  app.post(
    "/",
    { preHandler: [authenticateUser, requirePermission("requests:create")] },
    createRequestHandler,
  );

  // Aprobar solicitud
  app.post(
    "/:id/approve",
    { preHandler: [authenticateUser, requirePermission("requests:approve")] },
    approveRequestHandler,
  );

  // Rechazar solicitud
  app.post(
    "/:id/reject",
    { preHandler: [authenticateUser, requirePermission("requests:reject")] },
    rejectRequestHandler,
  );

  // Cancelar solicitud
  app.post(
    "/:id/cancel",
    { preHandler: [authenticateUser, requirePermission("requests:create")] },
    cancelRequestHandler,
  );
}
