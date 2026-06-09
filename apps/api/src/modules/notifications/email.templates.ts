import { Resend } from 'resend';
import logger from '../../config/logger';

const FROM =
  process.env.RESEND_FROM ||
  // Resend supports a dev sender for testing (works only in some account states).
  'SocietyOS <onboarding@resend.dev>';

const getResend = () => {
  if (!process.env.RESEND_API_KEY) return null;
  return new Resend(process.env.RESEND_API_KEY);
};

export const sendWelcomeEmail = async (to: string, name: string, otp: string) => {
  const resend = getResend();
  if (!resend) {
    if (process.env.NODE_ENV !== 'production') {
      logger.warn({ message: 'RESEND_API_KEY not set; OTP email not sent', to, otp });
    }
    return;
  }

  try {
    await resend.emails.send({
      from: FROM,
      to,
      subject: 'Welcome to SocietyOS - Verify your email',
      html: `
        <h2>Welcome, ${name}!</h2>
        <p>Your email verification OTP is:</p>
        <h1 style="letter-spacing: 8px; color: #4F46E5;">${otp}</h1>
        <p>This OTP expires in 10 minutes.</p>
      `,
    });
  } catch (err) {
    const e = err as { message?: string };
    logger.error({ message: 'Failed to send welcome email', to, from: FROM, err: e?.message });
    if (process.env.NODE_ENV !== 'production') {
      logger.warn({ message: 'Dev fallback OTP (email failed)', to, otp });
    }
  }
};

export const sendPasswordResetEmail = async (
  to: string,
  name: string,
  token: string
) => {
  const resend = getResend();
  if (!resend) {
    if (process.env.NODE_ENV !== 'production') {
      logger.warn({ message: 'RESEND_API_KEY not set; reset email not sent', to, token });
    }
    return;
  }

  const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;
  try {
    await resend.emails.send({
      from: FROM,
      to,
      subject: 'Reset your SocietyOS password',
      html: `
        <h2>Hi ${name},</h2>
        <p>Click the button below to reset your password. This link expires in 1 hour.</p>
        <a href="${resetUrl}" style="background:#4F46E5;color:white;padding:12px 24px;border-radius:6px;text-decoration:none;">Reset Password</a>
      `,
    });
  } catch (err) {
    const e = err as { message?: string };
    logger.error({ message: 'Failed to send password reset email', to, from: FROM, err: e?.message });
    if (process.env.NODE_ENV !== 'production') {
      logger.warn({ message: 'Dev fallback reset token (email failed)', to, resetUrl, token });
    }
  }
};

export const sendPaymentReminderEmail = async (
  to: string,
  name: string,
  amount: number,
  dueDate: string
) => {
  const resend = getResend();
  if (!resend) return;

  await resend.emails.send({
    from: FROM,
    to,
    subject: `Maintenance due: INR ${amount}`,
    html: `
      <h2>Hi ${name},</h2>
      <p>Your maintenance payment of <strong>INR ${amount}</strong> is due on <strong>${dueDate}</strong>.</p>
      <p>Please log in to SocietyOS to pay online.</p>
    `,
  });
};

