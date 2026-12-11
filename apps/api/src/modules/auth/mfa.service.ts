import speakeasy from 'speakeasy';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { prisma } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import redis from '../../config/redis';

const MFA_PENDING_PREFIX = 'mfa:pending:';
const MFA_LOGIN_PREFIX = 'mfa:login:';
const MFA_PENDING_TTL = 600;
const MFA_LOGIN_TTL = 300;

const pendingKey = (userId: string) => `${MFA_PENDING_PREFIX}${userId}`;
const loginKey = (token: string) => `${MFA_LOGIN_PREFIX}${token}`;

const verifyCode = (secret: string, code: string) =>
  speakeasy.totp.verify({
    secret,
    encoding: 'base32',
    token: code,
    window: 1,
  });

const generateBackupCodes = (count = 10): string[] => {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    codes.push(crypto.randomBytes(4).toString('hex').toUpperCase()); // 8 chars
  }
  return codes;
};

export const getMfaStatus = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { mfaEnabled: true, mfaBackupCodes: true },
  });
  if (!user) throw new AppError('User not found', 404);
  return {
    enabled: user.mfaEnabled,
    backupCodesRemaining: user.mfaBackupCodes.length,
  };
};

export const startMfaSetup = async (userId: string, email: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { mfaEnabled: true },
  });
  if (!user) throw new AppError('User not found', 404);
  if (user.mfaEnabled) throw new AppError('MFA is already enabled', 400);

  const generated = speakeasy.generateSecret({
    name: `SocietyOS (${email})`,
    issuer: 'SocietyOS',
  });
  const secret = generated.base32;
  if (!secret) throw new AppError('Could not generate MFA secret', 500);

  await redis.set(pendingKey(userId), secret, 'EX', MFA_PENDING_TTL);

  return {
    secret,
    otpauthUrl: generated.otpauth_url || '',
  };
};

export const confirmMfaSetup = async (userId: string, code: string) => {
  const pendingSecret = await redis.get(pendingKey(userId));
  if (!pendingSecret) throw new AppError('MFA setup expired. Please start again.', 400);

  if (!verifyCode(pendingSecret, code)) {
    throw new AppError('Invalid verification code', 400);
  }

  const backupCodes = generateBackupCodes();
  const hashedBackupCodes = await Promise.all(
    backupCodes.map((code) => bcrypt.hash(code, 10))
  );

  await prisma.user.update({
    where: { id: userId },
    data: {
      mfaEnabled: true,
      mfaSecret: pendingSecret,
      mfaBackupCodes: hashedBackupCodes,
    },
  });
  await redis.del(pendingKey(userId));
  return { enabled: true, backupCodes };
};

export const disableMfa = async (userId: string, password: string, code: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { password: true, mfaEnabled: true, mfaSecret: true },
  });
  if (!user?.password) throw new AppError('User not found', 404);
  if (!user.mfaEnabled || !user.mfaSecret) throw new AppError('MFA is not enabled', 400);

  const passwordValid = await bcrypt.compare(password, user.password);
  if (!passwordValid) throw new AppError('Invalid password', 401);

  if (!verifyCode(user.mfaSecret, code)) {
    throw new AppError('Invalid verification code', 400);
  }

  await prisma.user.update({
    where: { id: userId },
    data: { mfaEnabled: false, mfaSecret: null, mfaBackupCodes: [] },
  });
  return { enabled: false };
};

export const regenerateBackupCodes = async (userId: string, password: string, code: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { password: true, mfaEnabled: true, mfaSecret: true },
  });
  if (!user?.password) throw new AppError('User not found', 404);
  if (!user.mfaEnabled || !user.mfaSecret) throw new AppError('MFA is not enabled', 400);

  const passwordValid = await bcrypt.compare(password, user.password);
  if (!passwordValid) throw new AppError('Invalid password', 401);

  if (!verifyCode(user.mfaSecret, code)) {
    throw new AppError('Invalid verification code', 400);
  }

  const backupCodes = generateBackupCodes();
  const hashedBackupCodes = await Promise.all(
    backupCodes.map((code) => bcrypt.hash(code, 10))
  );

  await prisma.user.update({
    where: { id: userId },
    data: {
      mfaBackupCodes: hashedBackupCodes,
    },
  });

  return { backupCodes };
};

export const createMfaLoginChallenge = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true },
  });

  if (!user) throw new AppError('User not found', 404);

  const token = crypto.randomBytes(32).toString('hex');
  await redis.set(loginKey(token), JSON.stringify({ userId, email: user.email }), 'EX', MFA_LOGIN_TTL);
  return token;
};

export const verifyMfaLogin = async (mfaToken: string, code: string) => {
  const stored = await redis.get(loginKey(mfaToken));
  if (!stored) throw new AppError('MFA session expired. Please log in again.', 400);

  const parsed = JSON.parse(stored);
  const userId = typeof parsed === 'string' ? parsed : parsed.userId;
  const userEmail = typeof parsed === 'object' ? parsed.email : undefined;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { tenant: true },
  });
  if (!user || !user.mfaEnabled) throw new AppError('MFA is not configured', 400);

  // 1. Try TOTP code
  if (user.mfaSecret && verifyCode(user.mfaSecret, code)) {
    await redis.del(loginKey(mfaToken));
    return { user, email: userEmail };
  }

  // 2. Try backup codes
  if (code.length === 8) {
    for (const hashedCode of user.mfaBackupCodes) {
      if (await bcrypt.compare(code.toUpperCase(), hashedCode)) {
        // Remove used backup code
        await prisma.user.update({
          where: { id: userId },
          data: {
            mfaBackupCodes: user.mfaBackupCodes.filter((c) => c !== hashedCode),
          },
        });
        await redis.del(loginKey(mfaToken));
        return { user, email: userEmail };
      }
    }
  }

  throw new AppError('Invalid verification code', 401);
};

export const verifyUserMfaCode = async (userId: string, code: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { mfaSecret: true, mfaEnabled: true },
  });
  if (!user?.mfaEnabled || !user.mfaSecret) return false;
  return verifyCode(user.mfaSecret, code);
};
