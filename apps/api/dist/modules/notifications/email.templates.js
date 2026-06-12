"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendPaymentReminderEmail = exports.sendPasswordResetEmail = exports.sendWelcomeEmail = void 0;
const resend_1 = require("resend");
const logger_1 = __importDefault(require("../../config/logger"));
const FROM = process.env.RESEND_FROM ||
    // Resend supports a dev sender for testing (works only in some account states).
    'SocietyOS <onboarding@resend.dev>';
const getResend = () => {
    if (!process.env.RESEND_API_KEY)
        return null;
    return new resend_1.Resend(process.env.RESEND_API_KEY);
};
const sendWelcomeEmail = async (to, name, otp) => {
    const resend = getResend();
    if (!resend) {
        if (process.env.NODE_ENV !== 'production') {
            logger_1.default.warn({ message: 'RESEND_API_KEY not set; OTP email not sent', to, otp });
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
    }
    catch (err) {
        const e = err;
        logger_1.default.error({ message: 'Failed to send welcome email', to, from: FROM, err: e?.message });
        if (process.env.NODE_ENV !== 'production') {
            logger_1.default.warn({ message: 'Dev fallback OTP (email failed)', to, otp });
        }
    }
};
exports.sendWelcomeEmail = sendWelcomeEmail;
const sendPasswordResetEmail = async (to, name, token) => {
    const resend = getResend();
    if (!resend) {
        if (process.env.NODE_ENV !== 'production') {
            logger_1.default.warn({ message: 'RESEND_API_KEY not set; reset email not sent', to, token });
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
    }
    catch (err) {
        const e = err;
        logger_1.default.error({ message: 'Failed to send password reset email', to, from: FROM, err: e?.message });
        if (process.env.NODE_ENV !== 'production') {
            logger_1.default.warn({ message: 'Dev fallback reset token (email failed)', to, resetUrl, token });
        }
    }
};
exports.sendPasswordResetEmail = sendPasswordResetEmail;
const sendPaymentReminderEmail = async (to, name, amount, dueDate) => {
    const resend = getResend();
    if (!resend)
        return;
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
exports.sendPaymentReminderEmail = sendPaymentReminderEmail;
//# sourceMappingURL=email.templates.js.map