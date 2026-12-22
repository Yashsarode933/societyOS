import { Resend } from 'resend';
import logger from '../../config/logger';
import { getFrontendUrl } from '../../config/env';
import { generatePaymentReceiptPDF } from '../billing/pdf.service';
import { Payment } from '@prisma/client';
import { renderTemplate } from './template.service';

interface PaymentWithRelations {
  id: string;
  amount: number;
  description: string;
  status: string;
  paidAt: Date | null;
  month: number;
  year: number;
  user: {
    firstName: string | null;
    lastName: string | null;
    email: string;
    flatNumber: string | null;
    block: string | null;
  };
  tenant: {
    id: string;
    name: string;
    slug: string;
    address: string | null;
    city: string | null;
    state: string | null;
    pincode: string | null;
    phone: string | null;
    email: string | null;
    logoUrl: string | null;
  } | null;
}

const FROM =
  process.env.RESEND_FROM ||
  // Resend supports a dev sender for testing (works only in some account states).
  'SocietyOS <onboarding@resend.dev>';

const getResend = () => {
  if (!process.env.RESEND_API_KEY) return null;
  return new Resend(process.env.RESEND_API_KEY);
};

export const sendWelcomeEmail = async (to: string, name: string, otp: string, tenantId?: string) => {
  const resend = getResend();
  if (!resend) {
    if (process.env.NODE_ENV !== 'production') {
      logger.warn({ message: 'RESEND_API_KEY not set; OTP email not sent', to, otp });
    }
    return;
  }

  const from = tenantId
    ? await getEmailFromAddress(tenantId)
    : FROM;

  try {
    // Use custom template if available
    let subject = 'Welcome to SocietyOS - Verify your email';
    let html = `
      <h2>Welcome, ${name}!</h2>
      <p>Your email verification OTP is:</p>
      <h1 style="letter-spacing: 8px; color: #4F46E5;">${otp}</h1>
      <p>This OTP expires in 10 minutes.</p>
    `;

    if (tenantId) {
      const { getTenantTemplates } = await import('./template.service');
      const templates = await getTenantTemplates(tenantId);
      const welcomeTemplate = templates.find((t) => t.type === 'WELCOME');
      if (welcomeTemplate?.isCustom) {
        subject = welcomeTemplate.subject;
        html = renderTemplate(welcomeTemplate.htmlContent, { name, otp });
      }
    }

    await resend.emails.send({
      from,
      to,
      subject,
      html,
    });
  } catch (err) {
    const e = err as { message?: string };
    logger.error({ message: 'Failed to send welcome email', to, from, err: e?.message });
    if (process.env.NODE_ENV !== 'production') {
      logger.warn({ message: 'Dev fallback OTP (email failed)', to, otp });
    }
  }
};

export const sendPasswordResetEmail = async (
  to: string,
  name: string,
  token: string,
  tenantId?: string
) => {
  const resend = getResend();
  if (!resend) {
    if (process.env.NODE_ENV !== 'production') {
      logger.warn({ message: 'RESEND_API_KEY not set; reset email not sent', to, token });
    }
    return;
  }

  const resetUrl = `${getFrontendUrl()}/reset-password?token=${token}`;
  const from = tenantId
    ? await getEmailFromAddress(tenantId)
    : FROM;

  try {
    // Use custom template if available
    let subject = 'Reset your SocietyOS password';
    let html = `
      <h2>Hi ${name},</h2>
      <p>Click the button below to reset your password. This link expires in 1 hour.</p>
      <a href="${resetUrl}" style="background:#4F46E5;color:white;padding:12px 24px;border-radius:6px;text-decoration:none;">Reset Password</a>
    `;

    if (tenantId) {
      const { getTenantTemplates } = await import('./template.service');
      const templates = await getTenantTemplates(tenantId);
      const resetTemplate = templates.find((t) => t.type === 'PASSWORD_RESET');
      if (resetTemplate?.isCustom) {
        subject = resetTemplate.subject;
        html = renderTemplate(resetTemplate.htmlContent, { name, resetUrl });
      }
    }

    await resend.emails.send({
      from,
      to,
      subject,
      html,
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
  dueDate: string,
  tenantId?: string
) => {
  const resend = getResend();
  if (!resend) return;

  const from = tenantId
    ? await getEmailFromAddress(tenantId)
    : FROM;

  try {
    // Use custom template if available
    let subject = `Maintenance due: INR ${amount}`;
    let html = `
      <h2>Hi ${name},</h2>
      <p>Your maintenance payment of <strong>INR ${amount}</strong> is due on <strong>${dueDate}</strong>.</p>
      <p>Please log in to SocietyOS to pay online.</p>
    `;

    if (tenantId) {
      const { getTenantTemplates } = await import('./template.service');
      const templates = await getTenantTemplates(tenantId);
      const reminderTemplate = templates.find((t) => t.type === 'PAYMENT_REMINDER');
      if (reminderTemplate?.isCustom) {
        subject = reminderTemplate.subject;
        html = renderTemplate(reminderTemplate.htmlContent, { name, amount, dueDate });
      }
    }

    await resend.emails.send({
      from,
      to,
      subject,
      html,
    });
  } catch (err) {
    const e = err as { message?: string };
    logger.error({ message: 'Failed to send payment reminder email', to, err: e?.message });
  }
};

export const sendPaymentReceiptEmail = async (
  payment: PaymentWithRelations
) => {
  const resend = getResend();
  if (!resend) return;

  const { id, amount, description, user, tenant } = payment;
  const name = user.firstName || 'Resident';
  const tenantId = tenant?.id;

  // Generate PDF receipt
  const pdfBuffer = await generatePaymentReceiptPDF(payment);

  // Convert buffer to base64 for attachment
  const attachments = pdfBuffer
    ? [
        {
          filename: `receipt-${id.slice(0, 8)}.pdf`,
          content: pdfBuffer.toString('base64'),
          contentType: 'application/pdf',
        },
      ]
    : undefined;

  const from = tenantId
    ? await getEmailFromAddress(tenantId)
    : FROM;

  try {
    // Use custom template if available
    let subject = `Payment Receipt: INR ${amount} - SocietyOS`;
    let html = `
      <h2>Thank you for your payment, ${name}!</h2>
      <p>We have successfully received your payment for the following item:</p>
      <table style="width:100%; border-collapse: collapse; margin-top: 15px;">
        <tr style="background-color: #f3f4f6;">
          <th style="padding: 8px; text-align: left; border: 1px solid #e5e7eb;">Description</th>
          <th style="padding: 8px; text-align: right; border: 1px solid #e5e7eb;">Amount</th>
        </tr>
        <tr>
          <td style="padding: 8px; border: 1px solid #e5e7eb;">${description}</td>
          <td style="padding: 8px; text-align: right; border: 1px solid #e5e7eb;"><strong>INR ${amount}</strong></td>
        </tr>
      </table>
      <p style="margin-top: 20px; font-size: 12px; color: #6b7280;">Transaction Reference: ${id}</p>
      <p style="margin-top: 10px; font-size: 12px; color: #6b7280;">A PDF receipt is attached to this email for your records.</p>
    `;

    if (tenantId) {
      const { getTenantTemplates } = await import('./template.service');
      const templates = await getTenantTemplates(tenantId);
      const receiptTemplate = templates.find((t) => t.type === 'PAYMENT_RECEIPT');
      if (receiptTemplate?.isCustom) {
        subject = receiptTemplate.subject;
        html = renderTemplate(receiptTemplate.htmlContent, { amount, description, transactionId: id, name });
      }
    }

    await resend.emails.send({
      from,
      to: user.email,
      subject,
      html,
      attachments,
    });
  } catch (err) {
    const e = err as { message?: string };
    logger.error({ message: 'Failed to send payment receipt email', to: user.email, err: e?.message });
  }
};

export const sendInviteEmail = async (
  to: string,
  invitedById: string,
  societyName: string,
  token: string,
  customMessage?: string,
  tenantId?: string
) => {
  const resend = getResend();
  const inviteUrl = `${getFrontendUrl()}/invites/accept?token=${token}`;

  const from = tenantId
    ? await getEmailFromAddress(tenantId)
    : FROM;

  if (!resend) {
    if (process.env.NODE_ENV !== 'production') {
      logger.warn({ message: 'RESEND_API_KEY not set; invite email not sent', to, token });
    }
    return;
  }

  try {
    // Use custom template if available
    let subject = `Invitation to join ${societyName} on SocietyOS`;
    let html = `
      <h2>You're invited to join ${societyName}!</h2>
      ${customMessage ? `<p>${customMessage}</p>` : ''}
      <p>Please click the button below to accept the invitation and set up your account:</p>
      <a href="${inviteUrl}" style="background:#4F46E5;color:white;padding:12px 24px;border-radius:6px;text-decoration:none;display:inline-block;">Accept Invitation</a>
      <p style="margin-top: 20px; font-size: 12px; color: #6b7280;">This invitation expires in 7 days. If you didn't expect this invitation, you can safely ignore this email.</p>
    `;

    if (tenantId) {
      const { getTenantTemplates } = await import('./template.service');
      const templates = await getTenantTemplates(tenantId);
      const inviteTemplate = templates.find((t) => t.type === 'INVITE');
      if (inviteTemplate?.isCustom) {
        subject = inviteTemplate.subject;
        html = renderTemplate(inviteTemplate.htmlContent, { societyName, inviteUrl, customMessage, name: 'there' });
      }
    }

    await resend.emails.send({
      from,
      to,
      subject,
      html,
    });
  } catch (err) {
    const e = err as { message?: string };
    logger.error({ message: 'Failed to send invite email', to, from, err: e?.message });
  }
};

// Helper to get tenant email sender address
async function getEmailFromAddress(tenantId: string): Promise<string> {
  try {
    const { prisma } = await import('../../config/db');
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { name: true },
    });
    if (tenant?.name) {
      return `SocietyOS <onboarding@resend.dev>`;
    }
  } catch {
    // Fall back to default
  }
  return FROM;
}
