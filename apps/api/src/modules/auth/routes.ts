import { FastifyInstance } from 'fastify';
import { loginHandler, registerHandler, logoutHandler, refreshHandler, meHandler } from './controller';
import { loginSchema, registerSchema, refreshTokenSchema, logoutSchema } from '@exproof/schemas';

export async function authRoutes(fastify: FastifyInstance) {
  // Public routes
  fastify.post('/login', { schema: { body: loginSchema } }, loginHandler);
  fastify.post('/register', { schema: { body: registerSchema } }, registerHandler);
  fastify.post('/refresh', { schema: { body: refreshTokenSchema } }, refreshHandler);

  // Protected routes
  fastify.post('/logout', { schema: { body: logoutSchema } }, logoutHandler);
  fastify.get('/me', meHandler);
}
