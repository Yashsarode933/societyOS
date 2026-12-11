import 'dotenv/config';
import http from 'http';
import { initTelemetry } from './config/telemetry';
import logger from './config/logger';
import app from './app';
import { connectDB } from './config/db';
import { startBillingCron } from './jobs/billing.cron';
import { startBillingWorker } from './jobs/billing.queue';
import { initSocket, closeSocket } from './sockets/socket.manager';
import { prisma } from './config/db';
import redis from './config/redis';

const REQUIRED_ENV = ['DATABASE_URL', 'REDIS_URL', 'JWT_SECRET', 'REFRESH_TOKEN_SECRET'];
const missing = REQUIRED_ENV.filter((k) => !process.env[k]);
if (missing.length > 0) {
  console.error(`[startup] Missing required environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

const PORT = process.env.PORT || 5000;

initTelemetry();

const httpServer = http.createServer(app);
initSocket(httpServer);

let server: http.Server | null = null;

connectDB().then(() => {
  startBillingWorker();
  startBillingCron();
  server = httpServer.listen(PORT, () => {
    logger.info(`SocietyOS API running on port ${PORT}`);
  });
});

// Graceful shutdown
const gracefulShutdown = async (signal: string) => {
  logger.info(`Received ${signal}, starting graceful shutdown...`);

  // Stop accepting new connections
  if (server) {
    server.close(() => {
      logger.info('HTTP server closed');
    });
  }

  // Close Socket.io connections
  await closeSocket();

  // Close database connections
  await prisma.$disconnect();
  logger.info('Database connection closed');

  // Close Redis connection
  redis.disconnect();
  logger.info('Redis connection closed');

  // Exit process
  process.exit(0);
};

// Handle shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Rejection:', reason);
  // Don't exit immediately - allow graceful shutdown
  if (server) server.close(() => process.exit(1));
});
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  if (server) server.close(() => process.exit(1));
});