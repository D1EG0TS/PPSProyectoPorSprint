import { FastifyInstance } from 'fastify';
import { listUsersHandler, getUserHandler, createUserHandler, updateUserHandler, deleteUserHandler } from './controller';
import { createUserSchema, updateUserSchema, queryUserSchema, idParamSchema } from '@exproof/schemas';
import { requirePermission } from '../../plugins/auth';

export async function userRoutes(fastify: FastifyInstance) {
  // GET /users - List users
  fastify.get(
    '/',
    {
      preHandler: [requirePermission('users:read')],
      schema: { querystring: queryUserSchema },
    },
    listUsersHandler
  );

  // GET /users/:id - Get user by ID
  fastify.get(
    '/:id',
    {
      preHandler: [requirePermission('users:read')],
      schema: { params: idParamSchema },
    },
    getUserHandler
  );

  // POST /users - Create user
  fastify.post(
    '/',
    {
      preHandler: [requirePermission('users:create')],
      schema: { body: createUserSchema },
    },
    createUserHandler
  );

  // PUT /users/:id - Update user
  fastify.put(
    '/:id',
    {
      preHandler: [requirePermission('users:update')],
      schema: { params: idParamSchema, body: updateUserSchema },
    },
    updateUserHandler
  );

  // DELETE /users/:id - Delete user (soft delete)
  fastify.delete(
    '/:id',
    {
      preHandler: [requirePermission('users:delete')],
      schema: { params: idParamSchema },
    },
    deleteUserHandler
  );
}
