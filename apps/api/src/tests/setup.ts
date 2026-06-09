import 'dotenv/config';
import { execSync } from 'child_process';
import { prisma } from '../config/db';
import redis from '../config/redis';

beforeAll(async () => {
  execSync('npx prisma migrate deploy', {
    env: { ...process.env },
    stdio: 'inherit',
    cwd: process.cwd(),
  });
});

afterAll(async () => {
  await prisma.$disconnect();
  redis.disconnect();
});

afterEach(async () => {
  await prisma.complaintComment.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.complaint.deleteMany();
  await prisma.amenity.deleteMany();
  await prisma.document.deleteMany();
  await prisma.announcement.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.user.deleteMany();
  await prisma.tenant.deleteMany();
});
