import Fastify from 'fastify';
import { buildApp } from './app';

async function main() {
  const app = await buildApp();

  try {
    const address = await app.listen({
      port: Number(process.env.API_PORT) || 3001,
      host: '0.0.0.0',
    });
    console.log(`🚀 Server ready at ${address}`);
    console.log(`📚 API Docs at ${address}/docs`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

main();
