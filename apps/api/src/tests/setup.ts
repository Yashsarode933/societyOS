import 'dotenv/config';
import { prisma } from '../config/db';
import redis, { waitForRedisReady } from '../config/redis';

// Suppress Prisma query logging for cleaner test output
const originalLogLevel = process.env.PRISMA_LOG_LEVEL;
process.env.PRISMA_LOG_LEVEL = 'error';

beforeAll(async () => {
  // Skip prisma migration in tests - database is already prepared
// The test data cleanup in beforeEach/afterEach handles isolation

  // Wait for Redis to be writable before clearing the test cache
  await waitForRedisReady(10000);
  await redis.flushall();
}, 60000);

afterAll(async () => {
  process.env.PRISMA_LOG_LEVEL = originalLogLevel;
  await prisma.$disconnect();
  redis.disconnect();
});

beforeEach(async () => {
  // Clean up before each test to ensure isolation
  try {
    await prisma.auditLog.deleteMany();
    await prisma.invite.deleteMany();
    await prisma.subscription.deleteMany();
    await prisma.apiKey.deleteMany();
    await prisma.emailTemplate.deleteMany();
    await prisma.webhook.deleteMany();
    await prisma.notification.deleteMany();
    await prisma.payment.deleteMany();
    await prisma.booking.deleteMany();
    await prisma.complaintComment.deleteMany();
    await prisma.complaint.deleteMany();
    await prisma.amenity.deleteMany();
    await prisma.document.deleteMany();
    await prisma.announcement.deleteMany();
    await prisma.tenantUsage.deleteMany();
    await prisma.usageLog.deleteMany();
    await prisma.refreshToken.deleteMany();
    await prisma.user.deleteMany();
    await prisma.tenant.deleteMany();
  } catch {}
});

afterEach(async () => {
  // Also clean up after in case of test failures
  try {
    await prisma.auditLog.deleteMany();
    await prisma.invite.deleteMany();
    await prisma.subscription.deleteMany();
    await prisma.apiKey.deleteMany();
    await prisma.emailTemplate.deleteMany();
    await prisma.webhook.deleteMany();
    await prisma.notification.deleteMany();
    await prisma.payment.deleteMany();
    await prisma.booking.deleteMany();
    await prisma.complaintComment.deleteMany();
    await prisma.complaint.deleteMany();
    await prisma.amenity.deleteMany();
    await prisma.document.deleteMany();
    await prisma.announcement.deleteMany();
    await prisma.tenantUsage.deleteMany();
    await prisma.usageLog.deleteMany();
    await prisma.refreshToken.deleteMany();
    await prisma.user.deleteMany();
    await prisma.tenant.deleteMany();
    // Clear Redis after tests
    await redis.flushall();
  } catch {}
});
