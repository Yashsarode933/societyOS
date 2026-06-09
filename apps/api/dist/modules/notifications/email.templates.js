"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendPaymentReminderEmail = exports.sendPasswordResetEmail = exports.sendWelcomeEmail = void 0;
const resend_1 = require("resend");
const FROM = 'SocietyOS <noreply@societyos.in>';
const getResend = () => {
    if (!process.env.RESEND_API_KEY)
        return null;
    return new resend_1.Resend(process.env.RESEND_API_KEY);
};
const sendWelcomeEmail = async (to, name, otp) => {
    const resend = getResend();
    if (!resend)
        return;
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
};
exports.sendWelcomeEmail = sendWelcomeEmail;
const sendPasswordResetEmail = async (to, name, token) => {
    const resend = getResend();
    if (!resend)
        return;
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;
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