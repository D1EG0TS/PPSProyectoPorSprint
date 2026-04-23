import { FastifyInstance } from "fastify";
import prisma from "@exproof/db";

export async function catalogRoutes(fastify: FastifyInstance) {
  fastify.get("/items", async (request, reply) => {
    const query = request.query as { search?: string; type?: string; limit?: number | string };
    const search = query.search?.trim();
    const type = query.type?.trim();
    const limit = Math.min(500, Math.max(1, Number(query.limit) || 200));

    const where: Record<string, unknown> = { isActive: true };
    if (type && type !== "all") where.type = type;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { sku: { contains: search, mode: "insensitive" } },
        { barcode: { contains: search, mode: "insensitive" } },
      ];
    }

    const items = await prisma.inventoryItem.findMany({
      where,
      include: { category: { select: { name: true } } },
      take: limit,
      orderBy: { name: "asc" },
    });

    return reply.send({ success: true, data: items });
  });
}
