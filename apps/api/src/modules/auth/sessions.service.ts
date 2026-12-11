import { prisma } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';

export const listSessionsForUser = async (userId: string) => {
  const sessions = await prisma.refreshToken.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    select: { id: true, createdAt: true, expiresAt: true, revokedAt: true },
  });
  return sessions;
};

export const revokeSession = async (sessionId: string, userId: string) => {
  const existing = await prisma.refreshToken.findUnique({ where: { id: sessionId } });
  if (!existing || existing.userId !== userId) throw new AppError('Session not found', 404);
  if (existing.revokedAt) return true;
  await prisma.refreshToken.update({ where: { id: sessionId }, data: { revokedAt: new Date() } });
  return true;
};
