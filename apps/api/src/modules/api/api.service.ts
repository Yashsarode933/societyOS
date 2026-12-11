import { prisma } from '../../config/db';
import crypto from 'crypto';
import { AppError } from '../../middleware/errorHandler';

export const generateApiKey = async (tenantId: string, userId: string, name: string, expiresInDays?: number) => {
  // Generate a random API key
  const rawKey = `sk_${crypto.randomBytes(32).toString('hex')}`;
  const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');

  const expiresAt = expiresInDays ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000) : null;

  const apiKey = await prisma.apiKey.create({
    data: {
      tenantId,
      name,
      key: keyHash,
      expiresAt,
      createdById: userId,
    },
  });

  // Return only the raw key once (never stored)
  return {
    id: apiKey.id,
    name: apiKey.name,
    key: rawKey,
    expiresAt: apiKey.expiresAt,
    createdAt: apiKey.createdAt,
  };
};

export const listApiKeys = async (tenantId: string) => {
  return prisma.apiKey.findMany({
    where: { tenantId },
    select: {
      id: true,
      name: true,
      lastUsedAt: true,
      expiresAt: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
  });
};

export const revokeApiKey = async (tenantId: string, keyId: string) => {
  const apiKey = await prisma.apiKey.findFirst({
    where: { id: keyId, tenantId },
  });

  if (!apiKey) {
    throw new AppError('API key not found', 404);
  }

  await prisma.apiKey.delete({ where: { id: keyId } });
  return { success: true };
};
