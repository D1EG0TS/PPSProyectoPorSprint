import { FastifyInstance } from "fastify";
import { z } from "zod";
import { authenticateUser, requirePermission } from "../../plugins/auth";
import {
  listVehiclesHandler,
  getVehicleHandler,
  createVehicleHandler,
  updateVehicleHandler,
  deleteVehicleHandler,
  listAssignmentsHandler,
  createAssignmentHandler,
  endActiveAssignmentHandler,
  listMaintenancesHandler,
  createMaintenanceHandler,
  listVehicleInsurancesHandler,
  createVehicleInsuranceHandler,
  updateVehicleInsuranceHandler,
  deleteVehicleInsuranceHandler,
  uploadVehicleInsuranceFileHandler,
} from "./controller";

const idParamSchema = z.object({ id: z.string().uuid() });
const insuranceParamSchema = z.object({
  id: z.string().uuid(),
  policyId: z.string().uuid(),
});

export async function fleetRoutes(fastify: FastifyInstance) {
  fastify.get(
    "/vehicles",
    { preHandler: [authenticateUser, requirePermission("fleet:read")] },
    listVehiclesHandler,
  );

  fastify.get(
    "/vehicles/:id",
    {
      preHandler: [authenticateUser, requirePermission("fleet:read")],
      schema: { params: idParamSchema },
    },
    getVehicleHandler,
  );

  fastify.post(
    "/vehicles",
    { preHandler: [authenticateUser, requirePermission("fleet:create")] },
    createVehicleHandler,
  );

  fastify.put(
    "/vehicles/:id",
    {
      preHandler: [authenticateUser, requirePermission("fleet:update")],
      schema: { params: idParamSchema },
    },
    updateVehicleHandler,
  );

  fastify.delete(
    "/vehicles/:id",
    {
      preHandler: [authenticateUser, requirePermission("fleet:delete")],
      schema: { params: idParamSchema },
    },
    deleteVehicleHandler,
  );

  fastify.get(
    "/assignments",
    { preHandler: [authenticateUser, requirePermission("fleet:read")] },
    listAssignmentsHandler,
  );

  fastify.post(
    "/vehicles/:id/assign",
    {
      preHandler: [authenticateUser, requirePermission("fleet:create")],
      schema: { params: idParamSchema },
    },
    createAssignmentHandler,
  );

  fastify.post(
    "/vehicles/:id/unassign",
    {
      preHandler: [authenticateUser, requirePermission("fleet:update")],
      schema: { params: idParamSchema },
    },
    endActiveAssignmentHandler,
  );

  fastify.get(
    "/maintenance",
    { preHandler: [authenticateUser, requirePermission("fleet:read")] },
    listMaintenancesHandler,
  );

  fastify.post(
    "/vehicles/:id/maintenance",
    {
      preHandler: [authenticateUser, requirePermission("fleet:maintenance")],
      schema: { params: idParamSchema },
    },
    createMaintenanceHandler,
  );

  fastify.get(
    "/vehicles/:id/insurances",
    {
      preHandler: [authenticateUser, requirePermission("fleet:read")],
      schema: { params: idParamSchema },
    },
    listVehicleInsurancesHandler,
  );

  fastify.post(
    "/vehicles/:id/insurances",
    {
      preHandler: [authenticateUser, requirePermission("fleet:insurance")],
      schema: { params: idParamSchema },
    },
    createVehicleInsuranceHandler,
  );

  fastify.put(
    "/vehicles/:id/insurances/:policyId",
    {
      preHandler: [authenticateUser, requirePermission("fleet:insurance")],
      schema: { params: insuranceParamSchema },
    },
    updateVehicleInsuranceHandler,
  );

  fastify.delete(
    "/vehicles/:id/insurances/:policyId",
    {
      preHandler: [authenticateUser, requirePermission("fleet:insurance")],
      schema: { params: insuranceParamSchema },
    },
    deleteVehicleInsuranceHandler,
  );

  fastify.post(
    "/vehicles/:id/insurances/:policyId/upload",
    {
      preHandler: [authenticateUser, requirePermission("fleet:insurance")],
      schema: { params: insuranceParamSchema },
    },
    uploadVehicleInsuranceFileHandler,
  );
}
