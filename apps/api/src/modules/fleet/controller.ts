import { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import prisma from "@exproof/db";
import path from "path";
import fs from "fs/promises";

const vehicleStatusSchema = z.enum([
  "AVAILABLE",
  "ASSIGNED",
  "MAINTENANCE",
  "RETIRED",
]);

const createVehicleSchema = z.object({
  plateNumber: z.string().min(3),
  vin: z.string().min(8).optional(),
  brand: z.string().min(1),
  model: z.string().min(1),
  year: z.number().int().min(1900).max(2100).optional(),
  type: z.string().min(1).optional(),
  status: vehicleStatusSchema.optional(),
  currentMileage: z.number().int().min(0).optional(),
  notes: z.string().optional(),
});

const updateVehicleSchema = createVehicleSchema.partial();

const createAssignmentSchema = z.object({
  assignedToEmail: z.string().email(),
  notes: z.string().optional(),
});

const createMaintenanceSchema = z.object({
  type: z.enum(["preventive", "corrective"]).default("preventive"),
  description: z.string().min(1),
  performedAt: z.string().datetime().optional(),
  mileageAtService: z.number().int().min(0).optional(),
  cost: z.number().min(0).optional(),
  nextDueDate: z.string().datetime().optional(),
  notes: z.string().optional(),
  statusAfter: vehicleStatusSchema.optional(),
});

const createInsuranceSchema = z.object({
  insurer: z.string().min(1),
  policyNumber: z.string().min(1),
  insuranceType: z.string().min(1),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  cost: z.number().min(0),
  notes: z.string().optional(),
});

const updateInsuranceSchema = createInsuranceSchema.partial();

function getRequesterId(request: FastifyRequest): string | undefined {
  const user = (request as unknown as { user?: { id?: string } }).user;
  return user?.id;
}

const INSURANCE_UPLOAD_DIR = path.join(process.cwd(), "uploads", "fleet", "insurance");

function computeInsuranceStatus(endDate: Date) {
  const now = new Date();
  const diffMs = endDate.getTime() - now.getTime();
  const daysToExpire = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  if (daysToExpire < 0) return { status: "Vencido" as const, daysToExpire };
  if (daysToExpire <= 30) return { status: "Próximo a vencer" as const, daysToExpire };
  return { status: "Vigente" as const, daysToExpire };
}

export async function listVehiclesHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const query = request.query as {
    search?: string;
    status?: string;
    includeInactive?: boolean | string;
  };

  const search = query.search?.trim();
  const status = query.status?.trim();
  const includeInactive =
    query.includeInactive === true || query.includeInactive === "true";

  const where: Record<string, unknown> = {};
  if (!includeInactive) where.isActive = true;
  if (status && status !== "all") where.status = status;
  if (search) {
    where.OR = [
      { plateNumber: { contains: search, mode: "insensitive" } },
      { brand: { contains: search, mode: "insensitive" } },
      { model: { contains: search, mode: "insensitive" } },
      { vin: { contains: search, mode: "insensitive" } },
    ];
  }

  const vehicles = await prisma.vehicle.findMany({
    where,
    include: {
      assignments: {
        where: { endDate: null },
        orderBy: { startDate: "desc" },
        take: 1,
        include: {
          assignedTo: { select: { id: true, email: true, firstName: true, lastName: true } },
        },
      },
    },
    orderBy: [{ isActive: "desc" }, { plateNumber: "asc" }],
  });

  return reply.send({ success: true, data: { vehicles } });
}

export async function getVehicleHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { id: string };
  const vehicle = await prisma.vehicle.findUnique({
    where: { id: params.id },
    include: {
      assignments: {
        orderBy: { startDate: "desc" },
        take: 20,
        include: {
          assignedTo: { select: { id: true, email: true, firstName: true, lastName: true } },
          assignedBy: { select: { id: true, email: true, firstName: true, lastName: true } },
        },
      },
      maintenances: {
        orderBy: { performedAt: "desc" },
        take: 50,
        include: {
          performedBy: { select: { id: true, email: true, firstName: true, lastName: true } },
        },
      },
    },
  });

  if (!vehicle) {
    return reply.status(404).send({ success: false, error: { message: "Vehículo no encontrado" } });
  }

  return reply.send({ success: true, data: { vehicle } });
}

export async function createVehicleHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const body = createVehicleSchema.parse(request.body);

  const vehicle = await prisma.vehicle.create({
    data: {
      plateNumber: body.plateNumber.trim().toUpperCase(),
      vin: body.vin?.trim(),
      brand: body.brand.trim(),
      model: body.model.trim(),
      year: body.year,
      type: body.type ?? "vehicle",
      status: body.status ?? "AVAILABLE",
      currentMileage: body.currentMileage ?? 0,
      notes: body.notes?.trim(),
    },
  });

  return reply.status(201).send({ success: true, data: { vehicle } });
}

export async function updateVehicleHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { id: string };
  const body = updateVehicleSchema.parse(request.body);

  const vehicle = await prisma.vehicle.update({
    where: { id: params.id },
    data: {
      plateNumber: body.plateNumber?.trim().toUpperCase(),
      vin: body.vin?.trim(),
      brand: body.brand?.trim(),
      model: body.model?.trim(),
      year: body.year,
      type: body.type,
      status: body.status,
      currentMileage: body.currentMileage,
      notes: body.notes?.trim(),
      isActive: body.status === "RETIRED" ? false : undefined,
    },
  });

  return reply.send({ success: true, data: { vehicle } });
}

export async function deleteVehicleHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { id: string };

  const vehicle = await prisma.vehicle.update({
    where: { id: params.id },
    data: { isActive: false, status: "RETIRED" },
  });

  return reply.send({ success: true, data: { vehicle } });
}

export async function listAssignmentsHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const query = request.query as { active?: boolean | string; vehicleId?: string };
  const active = query.active === undefined ? true : query.active === true || query.active === "true";
  const vehicleId = query.vehicleId?.trim();

  const assignments = await prisma.vehicleAssignment.findMany({
    where: {
      ...(active ? { endDate: null } : {}),
      ...(vehicleId ? { vehicleId } : {}),
    },
    include: {
      vehicle: true,
      assignedTo: { select: { id: true, email: true, firstName: true, lastName: true } },
      assignedBy: { select: { id: true, email: true, firstName: true, lastName: true } },
    },
    orderBy: { startDate: "desc" },
    take: 200,
  });

  return reply.send({ success: true, data: { assignments } });
}

export async function createAssignmentHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { id: string };
  const requesterId = getRequesterId(request);
  if (!requesterId) {
    return reply.status(401).send({ success: false, error: { message: "No autenticado" } });
  }

  const body = createAssignmentSchema.parse(request.body);

  const assignedTo = await prisma.user.findUnique({
    where: { email: body.assignedToEmail.toLowerCase() },
    select: { id: true },
  });

  if (!assignedTo) {
    return reply.status(404).send({ success: false, error: { message: "Usuario no encontrado" } });
  }

  const vehicle = await prisma.vehicle.findUnique({
    where: { id: params.id },
    select: { id: true, isActive: true },
  });

  if (!vehicle || !vehicle.isActive) {
    return reply.status(404).send({ success: false, error: { message: "Vehículo no encontrado" } });
  }

  await prisma.vehicleAssignment.updateMany({
    where: { vehicleId: params.id, endDate: null },
    data: { endDate: new Date() },
  });

  const assignment = await prisma.vehicleAssignment.create({
    data: {
      vehicleId: params.id,
      assignedToId: assignedTo.id,
      assignedById: requesterId,
      notes: body.notes?.trim(),
    },
    include: {
      vehicle: true,
      assignedTo: { select: { id: true, email: true, firstName: true, lastName: true } },
      assignedBy: { select: { id: true, email: true, firstName: true, lastName: true } },
    },
  });

  await prisma.vehicle.update({
    where: { id: params.id },
    data: { status: "ASSIGNED" },
  });

  return reply.status(201).send({ success: true, data: { assignment } });
}

export async function endActiveAssignmentHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { id: string };

  const activeAssignment = await prisma.vehicleAssignment.findFirst({
    where: { vehicleId: params.id, endDate: null },
    orderBy: { startDate: "desc" },
  });

  if (!activeAssignment) {
    return reply.status(404).send({ success: false, error: { message: "No hay asignación activa" } });
  }

  const assignment = await prisma.vehicleAssignment.update({
    where: { id: activeAssignment.id },
    data: { endDate: new Date() },
    include: {
      vehicle: true,
      assignedTo: { select: { id: true, email: true, firstName: true, lastName: true } },
      assignedBy: { select: { id: true, email: true, firstName: true, lastName: true } },
    },
  });

  await prisma.vehicle.update({
    where: { id: params.id },
    data: { status: "AVAILABLE" },
  });

  return reply.send({ success: true, data: { assignment } });
}

export async function listMaintenancesHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const query = request.query as { vehicleId?: string; limit?: number | string };
  const vehicleId = query.vehicleId?.trim();
  const limit = Math.min(500, Math.max(1, Number(query.limit) || 200));

  const maintenances = await prisma.vehicleMaintenance.findMany({
    where: vehicleId ? { vehicleId } : {},
    include: {
      vehicle: true,
      performedBy: { select: { id: true, email: true, firstName: true, lastName: true } },
    },
    orderBy: { performedAt: "desc" },
    take: limit,
  });

  return reply.send({ success: true, data: { maintenances } });
}

export async function createMaintenanceHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { id: string };
  const requesterId = getRequesterId(request);
  const body = createMaintenanceSchema.parse(request.body);

  const performedAt = body.performedAt ? new Date(body.performedAt) : new Date();
  const nextDueDate = body.nextDueDate ? new Date(body.nextDueDate) : undefined;

  const maintenance = await prisma.vehicleMaintenance.create({
    data: {
      vehicleId: params.id,
      type: body.type,
      description: body.description.trim(),
      performedById: requesterId,
      performedAt,
      mileageAtService: body.mileageAtService,
      cost: body.cost,
      nextDueDate,
      notes: body.notes?.trim(),
    },
    include: {
      vehicle: true,
      performedBy: { select: { id: true, email: true, firstName: true, lastName: true } },
    },
  });

  const vehicleUpdate: Record<string, unknown> = {};
  if (body.statusAfter) vehicleUpdate.status = body.statusAfter;
  if (typeof body.mileageAtService === "number") {
    vehicleUpdate.currentMileage = body.mileageAtService;
  }

  if (Object.keys(vehicleUpdate).length > 0) {
    await prisma.vehicle.update({
      where: { id: params.id },
      data: vehicleUpdate,
    });
  }

  return reply.status(201).send({ success: true, data: { maintenance } });
}

export async function listVehicleInsurancesHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { id: string };
  const query = request.query as { status?: string; includeInactive?: boolean | string };
  const includeInactive =
    query.includeInactive === true || query.includeInactive === "true";
  const statusFilter = query.status?.trim();

  const vehicle = await prisma.vehicle.findUnique({
    where: { id: params.id },
    select: { id: true, isActive: true },
  });

  if (!vehicle || (!includeInactive && !vehicle.isActive)) {
    return reply.status(404).send({ success: false, error: { message: "Vehículo no encontrado" } });
  }

  const policies = await prisma.vehicleInsurancePolicy.findMany({
    where: {
      vehicleId: params.id,
      ...(includeInactive ? {} : { isActive: true }),
    },
    orderBy: [{ isActive: "desc" }, { endDate: "desc" }, { createdAt: "desc" }],
  });

  const data = policies
    .map((p) => {
      const durationDays = Math.max(
        0,
        Math.ceil((p.endDate.getTime() - p.startDate.getTime()) / (24 * 60 * 60 * 1000)),
      );
      const computed = computeInsuranceStatus(p.endDate);
      return {
        ...p,
        durationDays,
        computedStatus: computed.status,
        daysToExpire: computed.daysToExpire,
      };
    })
    .filter((p) => {
      if (!statusFilter || statusFilter === "all") return true;
      return p.computedStatus === statusFilter;
    });

  return reply.send({ success: true, data: { policies: data } });
}

export async function createVehicleInsuranceHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { id: string };
  const body = createInsuranceSchema.parse(request.body);

  const vehicle = await prisma.vehicle.findUnique({
    where: { id: params.id },
    select: { id: true, isActive: true },
  });

  if (!vehicle || !vehicle.isActive) {
    return reply.status(404).send({ success: false, error: { message: "Vehículo no encontrado" } });
  }

  const startDate = new Date(body.startDate);
  const endDate = new Date(body.endDate);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return reply.status(400).send({ success: false, error: { message: "Fechas inválidas" } });
  }
  if (endDate.getTime() < startDate.getTime()) {
    return reply.status(400).send({ success: false, error: { message: "La fecha de vencimiento debe ser posterior a la fecha de inicio" } });
  }

  const policy = await prisma.vehicleInsurancePolicy.create({
    data: {
      vehicleId: params.id,
      insurer: body.insurer.trim(),
      policyNumber: body.policyNumber.trim(),
      insuranceType: body.insuranceType.trim(),
      startDate,
      endDate,
      cost: body.cost,
      notes: body.notes?.trim(),
    },
  });

  return reply.status(201).send({ success: true, data: { policy } });
}

export async function updateVehicleInsuranceHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { id: string; policyId: string };
  const body = updateInsuranceSchema.parse(request.body);

  const existing = await prisma.vehicleInsurancePolicy.findFirst({
    where: { id: params.policyId, vehicleId: params.id },
  });

  if (!existing) {
    return reply.status(404).send({ success: false, error: { message: "Póliza no encontrada" } });
  }

  const startDate = body.startDate ? new Date(body.startDate) : undefined;
  const endDate = body.endDate ? new Date(body.endDate) : undefined;
  if (startDate && Number.isNaN(startDate.getTime())) {
    return reply.status(400).send({ success: false, error: { message: "Fecha de inicio inválida" } });
  }
  if (endDate && Number.isNaN(endDate.getTime())) {
    return reply.status(400).send({ success: false, error: { message: "Fecha de vencimiento inválida" } });
  }

  const finalStart = startDate ?? existing.startDate;
  const finalEnd = endDate ?? existing.endDate;
  if (finalEnd.getTime() < finalStart.getTime()) {
    return reply.status(400).send({ success: false, error: { message: "La fecha de vencimiento debe ser posterior a la fecha de inicio" } });
  }

  const policy = await prisma.vehicleInsurancePolicy.update({
    where: { id: existing.id },
    data: {
      insurer: body.insurer?.trim(),
      policyNumber: body.policyNumber?.trim(),
      insuranceType: body.insuranceType?.trim(),
      startDate,
      endDate,
      cost: body.cost,
      notes: body.notes?.trim(),
    },
  });

  return reply.send({ success: true, data: { policy } });
}

export async function deleteVehicleInsuranceHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { id: string; policyId: string };

  const existing = await prisma.vehicleInsurancePolicy.findFirst({
    where: { id: params.policyId, vehicleId: params.id },
    select: { id: true },
  });

  if (!existing) {
    return reply.status(404).send({ success: false, error: { message: "Póliza no encontrada" } });
  }

  const policy = await prisma.vehicleInsurancePolicy.update({
    where: { id: existing.id },
    data: { isActive: false },
  });

  return reply.send({ success: true, data: { policy } });
}

export async function uploadVehicleInsuranceFileHandler(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = request.params as { id: string; policyId: string };

  const policy = await prisma.vehicleInsurancePolicy.findFirst({
    where: { id: params.policyId, vehicleId: params.id, isActive: true },
  });

  if (!policy) {
    return reply.status(404).send({
      success: false,
      error: { code: "NOT_FOUND", message: "Póliza no encontrada" },
    });
  }

  const file = await (request as unknown as { file: () => Promise<{ filename: string; mimetype: string; toBuffer: () => Promise<Buffer> }> }).file();

  if (!file || !file.filename) {
    return reply.status(400).send({
      success: false,
      error: { code: "NO_FILE", message: "No se ha proporcionado ningún archivo" },
    });
  }

  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "application/pdf", "application/octet-stream"];
  const maxSize = 10 * 1024 * 1024;

  const ext = path.extname(file.filename).toLowerCase();
  const allowedExts = [".jpg", ".jpeg", ".png", ".webp", ".pdf"];

  if (!allowedTypes.includes(file.mimetype) || !allowedExts.includes(ext)) {
    return reply.status(400).send({
      success: false,
      error: { code: "INVALID_TYPE", message: `Tipo de archivo no permitido: ${file.mimetype}` },
    });
  }

  const timestamp = Date.now();
  const safeBase = "policy";
  const newFilename = `${safeBase}_${timestamp}${ext}`;
  const policyDir = path.join(INSURANCE_UPLOAD_DIR, params.id, params.policyId);

  await fs.mkdir(policyDir, { recursive: true });

  const buffer = await file.toBuffer();
  if (buffer.length > maxSize) {
    return reply.status(400).send({
      success: false,
      error: {
        code: "FILE_TOO_LARGE",
        message: `El archivo excede el tamaño máximo de ${maxSize / 1024 / 1024}MB`,
      },
    });
  }

  const filePath = path.join(policyDir, newFilename);
  await fs.writeFile(filePath, buffer);

  const fileUrl = `/uploads/fleet/insurance/${params.id}/${params.policyId}/${newFilename}`;

  const updated = await prisma.vehicleInsurancePolicy.update({
    where: { id: params.policyId },
    data: {
      fileUrl,
      fileName: file.filename,
      fileMimeType: file.mimetype,
      fileSize: buffer.length,
    },
  });

  return reply.send({ success: true, data: { policy: updated, url: fileUrl } });
}
