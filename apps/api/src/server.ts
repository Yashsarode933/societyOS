import 'dotenv/config';
import http from 'http';
import logger from './config/logger';
import app from './app';
import { connectDB } from './config/db';
import { startBillingCron } from './jobs/billing.cron';
import { initSocket } from './sockets/socket.manager';

const REQUIRED_ENV = ['DATABASE_URL', 'REDIS_URL', 'JWT_SECRET', 'REFRESH_TOKEN_SECRET'];
const missing = REQUIRED_ENV.filter((k) => !process.env[k]);
if (missing.length > 0) {
  console.error(`[startup] Missing required environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

const PORT = process.env.PORT || 5000;

const httpServer = http.createServer(app);
initSocket(httpServer);

connectDB().then(() => {
  startBillingCron();
  httpServer.listen(PORT, () => {
    logger.info(`SocietyOS API running on port ${PORT}`);
  });
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Rejection:', reason);
  process.exit(1);
});

