import { FastifyRequest, FastifyReply } from "fastify";
import prisma from "@exproof/db";

interface PermissionQuery {
  includeModule?: boolean;
}

export async function listPermissionsHandler(
  request: FastifyRequest<{ Querystring: PermissionQuery }>,
  reply: FastifyReply,
) {
  const { includeModule = false } = request.query || {};

  const permissions = await prisma.permission.findMany({
    orderBy: [{ module: "asc" }, { action: "asc" }],
  });

  if (includeModule) {
    const grouped = permissions.reduce(
      (acc, perm) => {
        if (!acc[perm.module]) {
          acc[perm.module] = [];
        }
        acc[perm.module].push({
          id: perm.id,
          module: perm.module,
          action: perm.action,
          description: perm.description,
        });
        return acc;
      },
      {} as Record<
        string,
        Array<{
          id: string;
          module: string;
          action: string;
          description: string | null;
        }>
      >,
    );

    return reply.send({
      success: true,
      data: grouped,
    });
  }

  return reply.send({
    success: true,
    data: {
      items: permissions,
    },
  });
}
