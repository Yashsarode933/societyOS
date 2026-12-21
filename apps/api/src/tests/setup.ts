import 'dotenv/config';
import { prisma } from '../config/db';
import redis from '../config/redis';

// Suppress Prisma query logging for cleaner test output
const originalLogLevel = process.env.PRISMA_LOG_LEVEL;
process.env.PRISMA_LOG_LEVEL = 'error';

beforeAll(async () => {
  // Skip prisma migration in tests - database is already prepared
  // The test data cleanup in beforeEach/afterEach handles isolation

  // Clear Redis cache before tests. redis.ts sets enableOfflineQueue: false,
  // so commands issued before the socket is ready throw — wait for ready first.
  await new Promise<void>((resolve) => {
    if ((redis as unknown as { status?: string }).status === 'ready') return resolve();
    redis.once('ready', () => resolve());
    setTimeout(resolve, 5000); // redis is optional for tests - don't hang the suite
  });
  try {
    await redis.flushall();
  } catch {
    // Non-fatal: tests that need redis will surface their own failures
  }
}, 60000);

afterAll(async () => {
  process.env.PRISMA_LOG_LEVEL = originalLogLevel;
  await prisma.$disconnect();
  redis.disconnect();
});

const cleanupTables = async () => {
  try {
    // Delete dependent tables first (FK constraints)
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
    await prisma.visitor.deleteMany();
    await prisma.pollVote.deleteMany();
    await prisma.pollOption.deleteMany();
    await prisma.poll.deleteMany();
    await prisma.forumReply.deleteMany();
    await prisma.forumPost.deleteMany();
    await prisma.parkingSlot.deleteMany();
    await prisma.paymentPlan.deleteMany();
    await prisma.maintenanceComment.deleteMany();
    await prisma.maintenance.deleteMany();
    await prisma.securityPatrol.deleteMany();
    await prisma.facilityInventory.deleteMany();
    await prisma.user.deleteMany();
    await prisma.tenant.deleteMany();
  } catch {}
};

beforeEach(async () => {
  // Clean up before each test to ensure isolation
  await cleanupTables();
});

afterEach(async () => {
  // Also clean up after in case of test failures
  await cleanupTables();
  // Clear Redis after tests
  try {
    await redis.flushall();
  } catch {}
});
