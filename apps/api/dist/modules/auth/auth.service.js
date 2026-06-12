"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetPassword = exports.forgotPassword = exports.verifyEmail = exports.logoutUser = exports.refreshAccessToken = exports.loginUser = exports.registerUser = void 0;
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const crypto_1 = __importDefault(require("crypto"));
const db_1 = require("../../config/db");
const errorHandler_1 = require("../../middleware/errorHandler");
const auditLog_service_1 = require("../audit/auditLog.service");
const token_service_1 = require("./token.service");
const email_templates_1 = require("../notifications/email.templates");
const registerUser = async (data) => {
    const tenant = await db_1.prisma.tenant.findUnique({
        where: { slug: data.tenantSlug },
    });
    if (!tenant)
        throw new errorHandler_1.AppError('Society not found', 404);
    if (tenant.status === 'SUSPENDED') {
        throw new errorHandler_1.AppError('Society account is suspended', 403);
    }
    const existingUser = await db_1.prisma.user.findUnique({
        where: { email_tenantId: { email: data.email, tenantId: tenant.id } },
    });
    if (existingUser)
        throw new errorHandler_1.AppError('Email already registered in this society', 409);
    const memberCount = await db_1.prisma.user.count({
        where: { tenantId: tenant.id, isActive: true },
    });
    if (memberCount >= tenant.maxMembers) {
        throw new errorHandler_1.AppError('Society has reached maximum member limit', 403);
    }
    const hashedPassword = await bcryptjs_1.default.hash(data.password, 12);
    const user = await db_1.prisma.user.create({
        data: {
            email: data.email,
            password: hashedPassword,
            firstName: data.firstName,
            lastName: data.lastName,
            phone: data.phone,
            flatNumber: data.flatNumber,
            block: data.block,
            tenantId: tenant.id,
            role: client_1.Role.RESIDENT,
        },
    });
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    await (0, token_service_1.cacheOTP)(`email:${user.id}`, otp, 600);
    await (0, email_templates_1.sendWelcomeEmail)(user.email, user.firstName, otp);
    return { userId: user.id, message: 'Registration successful. Please verify your email.' };
};
exports.registerUser = registerUser;
const loginUser = async (data) => {
    const tenant = await db_1.prisma.tenant.findUnique({
        where: { slug: data.tenantSlug },
    });
    if (!tenant)
        throw new errorHandler_1.AppError('Society not found', 404);
    const user = await db_1.prisma.user.findUnique({
        where: { email_tenantId: { email: data.email, tenantId: tenant.id } },
    });
    if (!user?.password)
        throw new errorHandler_1.AppError('Invalid credentials', 401);
    if (!user.isActive)
        throw new errorHandler_1.AppError('Account is deactivated', 403);
    const isValidPassword = await bcryptjs_1.default.compare(data.password, user.password);
    if (!isValidPassword)
        throw new errorHandler_1.AppError('Invalid credentials', 401);
    await db_1.prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
    });
    const accessToken = (0, token_service_1.generateAccessToken)({
        id: user.id,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId,
    });
    const refreshToken = await (0, token_service_1.generateRefreshToken)(user.id);
    await (0, auditLog_service_1.recordAudit)({
        tenantId: user.tenantId,
        userId: user.id,
        action: 'LOGIN',
        entity: 'User',
        entityId: user.id,
    });
    const { password: _password, ...userWithoutPassword } = user;
    return { accessToken, refreshToken, user: userWithoutPassword, tenant };
};
exports.loginUser = loginUser;
const refreshAccessToken = async (refreshToken) => {
    const stored = await (0, token_service_1.verifyRefreshToken)(refreshToken);
    const { user } = stored;
    await (0, token_service_1.revokeRefreshToken)(refreshToken);
    const accessToken = (0, token_service_1.generateAccessToken)({
        id: user.id,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId,
    });
    const newRefreshToken = await (0, token_service_1.generateRefreshToken)(user.id);
    return { accessToken, refreshToken: newRefreshToken };
};
exports.refreshAccessToken = refreshAccessToken;
const logoutUser = async (refreshToken, userId, tenantId) => {
    await (0, token_service_1.revokeRefreshToken)(refreshToken);
    await (0, auditLog_service_1.recordAudit)({
        tenantId,
        userId,
        action: 'LOGOUT',
        entity: 'User',
        entityId: userId,
    });
};
exports.logoutUser = logoutUser;
const verifyEmail = async (userId, otp) => {
    const isValid = await (0, token_service_1.verifyOTP)(`email:${userId}`, otp);
    if (!isValid)
        throw new errorHandler_1.AppError('Invalid or expired OTP', 400);
    await db_1.prisma.user.update({
        where: { id: userId },
        data: { isEmailVerified: true },
    });
};
exports.verifyEmail = verifyEmail;
const forgotPassword = async (email, tenantSlug) => {
    const tenant = await db_1.prisma.tenant.findUnique({ where: { slug: tenantSlug } });
    if (!tenant)
        return;
    const user = await db_1.prisma.user.findUnique({
        where: { email_tenantId: { email, tenantId: tenant.id } },
    });
    if (!user)
        return;
    const resetToken = crypto_1.default.randomBytes(32).toString('hex');
    await (0, token_service_1.cacheOTP)(`reset:${resetToken}`, user.id, 3600);
    await (0, email_templates_1.sendPasswordResetEmail)(email, user.firstName, resetToken);
};
exports.forgotPassword = forgotPassword;
const resetPassword = async (token, newPassword) => {
    const userId = await (0, token_service_1.readOTP)(`reset:${token}`);
    if (!userId)
        throw new errorHandler_1.AppError('Invalid or expired reset token', 400);
    await (0, token_service_1.deleteOTP)(`reset:${token}`);
    const hashedPassword = await bcryptjs_1.default.hash(newPassword, 12);
    const user = await db_1.prisma.user.update({
        where: { id: userId },
        data: { password: hashedPassword },
        select: { id: true, tenantId: true },
    });
    await (0, token_service_1.revokeAllUserTokens)(userId);
    await (0, auditLog_service_1.recordAudit)({
        tenantId: user.tenantId,
        userId: user.id,
        action: 'PASSWORD_RESET',
        entity: 'User',
        entityId: user.id,
    });
};
exports.resetPassword = resetPassword;
//# sourceMappingURL=auth.service.js.map