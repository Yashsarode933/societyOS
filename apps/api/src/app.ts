import cors from 'cors';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { authenticate } from './middleware/auth.middleware';
import { errorHandler } from './middleware/errorHandler';
import { globalRateLimit } from './middleware/rateLimit.middleware';
import { resolveTenant } from './middleware/tenant.middleware';
import amenitiesRoutes from './modules/amenities/amenities.routes';
import analyticsRoutes from './modules/analytics/analytics.routes';
import authRoutes from './modules/auth/auth.routes';
import billingRoutes from './modules/billing/billing.routes';
import { handleRazorpayWebhook } from './modules/billing/webhook.handler';
import complaintsRoutes from './modules/complaints/complaints.routes';
import documentsRoutes from './modules/documents/documents.routes';
import announcementsRoutes from './modules/announcements/announcements.routes';
import notificationsRoutes from './modules/notifications/notifications.routes';
import auditRoutes from './modules/audit/audit.routes';
import societiesRoutes from './modules/societies/societies.routes';
import uploadsRoutes from './modules/uploads/uploads.routes';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  })
);
app.use(globalRateLimit);
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('combined'));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/societies', societiesRoutes);
app.use('/api/complaints', authenticate, resolveTenant, complaintsRoutes);
app.use('/api/amenities', authenticate, resolveTenant, amenitiesRoutes);
app.use('/api/billing', authenticate, resolveTenant, billingRoutes);
app.use('/api/documents', authenticate, resolveTenant, documentsRoutes);
app.use('/api/announcements', authenticate, resolveTenant, announcementsRoutes);
app.use('/api/notifications', authenticate, resolveTenant, notificationsRoutes);
app.use('/api/audit', authenticate, resolveTenant, auditRoutes);
app.use('/api/analytics', authenticate, resolveTenant, analyticsRoutes);
app.use('/api/uploads', authenticate, uploadsRoutes);
app.post('/api/webhooks/razorpay', handleRazorpayWebhook);

app.use(errorHandler);

export default app;

