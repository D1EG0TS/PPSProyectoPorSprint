import { FastifyInstance } from 'fastify';

export async function healthRoutes(fastify: FastifyInstance) {
  fastify.get('/', async () => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  });

  fastify.get('/ready', async (request, reply) => {
    try {
      // Check database connection
      await import('@exproof/db').then(({ default: prisma }) => prisma.$queryRaw`SELECT 1`);
      return { status: 'ready', timestamp: new Date().toISOString() };
    } catch {
      return reply.status(503).send({ status: 'not ready', timestamp: new Date().toISOString() });
    }
  });

  fastify.get('/live', async () => {
    return { status: 'alive', timestamp: new Date().toISOString() };
  });
}
