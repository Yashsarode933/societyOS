import cors from 'cors';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import csurf from 'csurf';
import fs from 'fs';
import path from 'path';
import os from 'os';
import compression from 'compression';
import Sentry, { initSentry } from './config/sentry';
import { prisma } from './config/db';
import redis from './config/redis';
import { authenticate, optionalAuthenticate } from './middleware/auth.middleware';
import { errorHandler } from './middleware/errorHandler';
import { getFrontendUrl } from './config/env';
import { globalRateLimit } from './middleware/rateLimit.middleware';
import { resolveTenant } from './middleware/tenant.middleware';
import amenitiesRoutes from './modules/amenities/amenities.routes';
import analyticsRoutes from './modules/analytics/analytics.routes';
import authRoutes from './modules/auth/auth.routes';
import billingRoutes from './modules/billing/billing.routes';
import { handleRazorpayWebhook } from './modules/billing/webhook.handler';
import webhooksRoutes from './modules/webhooks/webhook.routes';
import settingsRoutes from './modules/settings/settings.routes';
import complaintsRoutes from './modules/complaints/complaints.routes';
import documentsRoutes from './modules/documents/documents.routes';
import announcementsRoutes from './modules/announcements/announcements.routes';
import notificationsRoutes from './modules/notifications/notifications.routes';
import auditRoutes from './modules/audit/audit.routes';
import societiesRoutes from './modules/societies/societies.routes';
import uploadsRoutes from './modules/uploads/uploads.routes';
import apiRoutes from './modules/api/api.routes';
import publicApiRoutes from './modules/api/public.routes';
import maintenanceRoutes from './modules/maintenance/maintenance.routes';
import visitorRoutes from './modules/visitor/visitor.routes';
import pollRoutes from './modules/poll/poll.routes';
import forumRoutes from './modules/forum/forum.routes';
import paymentPlansRoutes from './modules/payment-plans/payment-plans.routes';
import parkingRoutes from './modules/parking/parking.routes';
import inventoryRoutes from './modules/inventory/inventory.routes';
import patrolRoutes from './modules/security-patrol/patrol.routes';
import demoRoutes from './modules/demo/demo.routes';

const app = express();

initSentry();

app.use(helmet());
app.use(compression()); // Compress response bodies
app.use(
  cors({
    origin: getFrontendUrl(),
    credentials: true,
  })
);
app.use(globalRateLimit);
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('combined'));

// CSRF protection logic
if (process.env.NODE_ENV !== 'test') {
  const csrfProtection = csurf({ cookie: { httpOnly: false, sameSite: 'strict', secure: process.env.NODE_ENV === 'production' } });
  app.use((req, res, next) => {
    if (
      req.path.startsWith('/api/webhooks') ||
      req.path === '/health' ||
      req.path === '/api/health' ||
      req.method === 'OPTIONS' ||
      req.headers.authorization?.startsWith('Bearer ') ||
      req.path.startsWith('/api/auth/login') ||
      req.path.startsWith('/api/auth/register') ||
      req.path.startsWith('/api/auth/refresh') ||
      req.path.startsWith('/api/auth/forgot-password') ||
      req.path.startsWith('/api/auth/reset-password') ||
      req.path.startsWith('/api/auth/verify-email') ||
      req.path.startsWith('/api/auth/mfa/verify-login') ||
      req.path.startsWith('/api/settings')
    ) return next();
    return csrfProtection(req, res, (err: any) => {
      if (err) return next(err);
      try {
        if (req.method === 'GET' || req.method === 'HEAD') {
          res.cookie('XSRF-TOKEN', (req as any).csrfToken(), { httpOnly: false, sameSite: 'strict', secure: process.env.NODE_ENV === 'production' });
        }
      } catch (e) { /* ignore */ }
      return next();
    });
  });
} else {
  app.use((req, res, next) => next());
}

// Health checks
const checkHealth = async () => {
  const checks: {
    api: 'ok' | 'error';
    db: 'ok' | 'error' | 'unknown' | 'degraded';
    redis: 'ok' | 'error' | 'unknown' | 'degraded';
    memory: 'ok' | 'degraded' | 'error' | 'unknown';
    disk: 'ok' | 'degraded' | 'error' | 'unknown';
  } = {
    api: 'ok',
    db: 'unknown',
    redis: 'unknown',
    memory: 'unknown',
    disk: 'unknown',
  };

  // Database check
  try {
    const dbStart = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    const dbLatency = Date.now() - dbStart;
    checks.db = dbLatency > 1000 ? 'degraded' : 'ok'; // Degraded if > 1s
  } catch {
    checks.db = 'error';
  }

  // Redis check
  try {
    const redisStart = Date.now();
    await redis.ping();
    const redisLatency = Date.now() - redisStart;
    checks.redis = redisLatency > 100 ? 'degraded' : 'ok'; // Degraded if > 100ms
  } catch {
    checks.redis = 'error';
  }

  // If Redis is not available, don't mark as error - it's optional for development

  // Memory check - alert if RSS is high.
  // MEMORY_LIMIT_MB can be set to the platform's limit (e.g. Render plan);
  // defaults to 400 so sub-400MiB deployments still get a warning near their limit.
  try {
    const limitMb = Number(process.env.MEMORY_LIMIT_MB) || 400;
    const rssMb = process.memoryUsage().rss / 1024 / 1024;
    checks.memory = rssMb > limitMb * 0.8 ? 'degraded' : 'ok';
  } catch {
    checks.memory = 'error';
  }

  // Disk check - verify we can write to the temp directory
  try {
    const dir = path.join(os.tmpdir(), 'societyos-health');
    fs.mkdirSync(dir, { recursive: true });
    const testPath = path.join(dir, '.healthcheck');
    fs.writeFileSync(testPath, 'ok');
    fs.unlinkSync(testPath);
    checks.disk = 'ok';
  } catch {
    checks.disk = 'error';
  }

  const critical = checks.db === 'error' || checks.redis === 'error';
  const allOk = checks.db === 'ok' && checks.redis === 'ok' && checks.disk === 'ok' && checks.memory === 'ok';
  const status: 'ok' | 'degraded' | 'error' = critical ? 'error' : allOk ? 'ok' : 'degraded';
  return {
    status,
    checks,
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: process.env.npm_package_version || '1.0.0',
    // Render sets RENDER_GIT_COMMIT to the deployed commit's SHA; lets CI tell a
    // stale instance apart from the one it just triggered. Empty when unset.
    deployId: process.env.RENDER_GIT_COMMIT || '',
  };
};

app.get('/health', async (req, res) => {
  const health = await checkHealth();
  res.status(health.status === 'error' ? 503 : 200).json(health);
});

app.get('/api/health', async (req, res) => {
  const health = await checkHealth();
  res.status(health.status === 'error' ? 503 : 200).json(health);
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/societies', societiesRoutes);
app.use('/api/complaints', authenticate, resolveTenant, complaintsRoutes);
app.use('/api/amenities', authenticate, resolveTenant, amenitiesRoutes);
app.use('/api/billing', authenticate, resolveTenant, billingRoutes);
app.use('/api/documents', optionalAuthenticate, resolveTenant, documentsRoutes);
app.use('/api/announcements', authenticate, resolveTenant, announcementsRoutes);
app.use('/api/notifications', authenticate, resolveTenant, notificationsRoutes);
app.use('/api/audit', authenticate, resolveTenant, auditRoutes);
app.use('/api/analytics', authenticate, analyticsRoutes);
app.use('/api/settings', authenticate, resolveTenant, settingsRoutes);
app.use('/api/uploads', authenticate, uploadsRoutes);
app.use('/api/api', apiRoutes);
app.use('/api/webhooks', authenticate, resolveTenant, webhooksRoutes);
app.use('/api/maintenance', authenticate, resolveTenant, maintenanceRoutes);
app.use('/api/visitors', authenticate, resolveTenant, visitorRoutes);
app.use('/api/polls', authenticate, resolveTenant, pollRoutes);
app.use('/api/forum', authenticate, resolveTenant, forumRoutes);
app.use(
  '/api/payment-plans',
  authenticate,
  resolveTenant,
  paymentPlansRoutes
);
app.use('/api/parking', authenticate, resolveTenant, parkingRoutes);
app.use('/api/inventory', authenticate, resolveTenant, inventoryRoutes);
app.use('/api/security-patrol', authenticate, resolveTenant, patrolRoutes);
app.use('/api/demo', demoRoutes);
app.use('/api/v1', publicApiRoutes);
app.post('/api/webhooks/razorpay', handleRazorpayWebhook);

Sentry.setupExpressErrorHandler(app);
app.use(errorHandler);

export default app;
