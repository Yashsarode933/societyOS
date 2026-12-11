import { z } from 'zod';

export const registerSchema = z.object({
  body: z.object({
    // Either invite token OR tenantSlug required (for invite-only flow, token is optional if we want backward compatibility)
    inviteToken: z.string().optional(),
    tenantSlug: z.string().min(3).max(50),
    email: z.string().email('Invalid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Must contain uppercase letter')
      .regex(/[0-9]/, 'Must contain a number')
      .regex(/[^A-Za-z0-9]/, 'Must contain special character'),
    firstName: z.string().min(2).max(50),
    lastName: z.string().min(2).max(50),
    phone: z.string().optional(),
    flatNumber: z.string().optional(),
    block: z.string().optional(),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(1),
    tenantSlug: z.string().min(1),
  }),
});

export const forgotPasswordSchema = z.object({
  body: z.object({
    email: z.string().email(),
    tenantSlug: z.string().min(1),
  }),
});

export const resetPasswordSchema = z.object({
  body: z.object({
    token: z.string().min(1),
    password: z
      .string()
      .min(8)
      .regex(/[A-Z]/)
      .regex(/[0-9]/)
      .regex(/[^A-Za-z0-9]/),
  }),
});

export const mfaCodeSchema = z.object({
  body: z.object({
    code: z.string().length(6),
  }),
});

export const mfaDisableSchema = z.object({
  body: z.object({
    password: z.string().min(1),
    code: z.string().length(6),
  }),
});

export const mfaLoginSchema = z.object({
  body: z.object({
    mfaToken: z.string().min(1),
    code: z.string().length(6),
  }),
});

export const verifyEmailSchema = z.object({
  body: z.object({
    userId: z.string().min(1, 'User ID required'),
    otp: z.string().min(4, 'OTP required').max(10, 'OTP too long'),
  }),
});
