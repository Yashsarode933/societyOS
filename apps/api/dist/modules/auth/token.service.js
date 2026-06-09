"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyOTP = exports.deleteOTP = exports.readOTP = exports.cacheOTP = exports.revokeAllUserTokens = exports.revokeRefreshToken = exports.verifyRefreshToken = exports.generateRefreshToken = exports.generateAccessToken = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const uuid_1 = require("uuid");
const db_1 = require("../../config/db");
const redis_1 = __importDefault(require("../../config/redis"));
const errorHandler_1 = require("../../middleware/errorHandler");
const generateAccessToken = (payload) => {
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret)
        throw new errorHandler_1.AppError('JWT secret is not configured', 500);
    return jsonwebtoken_1.default.sign(payload, jwtSecret, {
        expiresIn: (process.env.JWT_EXPIRES_IN || '15m'),
    });
};
exports.generateAccessToken = generateAccessToken;
const generateRefreshToken = async (userId) => {
    const token = (0, uuid_1.v4)();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    await db_1.prisma.refreshToken.create({
        data: { token, userId, expiresAt },
    });
    return token;
};
exports.generateRefreshToken = generateRefreshToken;
const verifyRefreshToken = async (token) => {
    const stored = await db_1.prisma.refreshToken.findUnique({
        where: { token },
        include: { user: { include: { tenant: true } } },
    });
    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
        throw new errorHandler_1.AppError('Invalid or expired refresh token', 401);
    }
    return stored;
};
exports.verifyRefreshToken = verifyRefreshToken;
const revokeRefreshToken = async (token) => {
    await db_1.prisma.refreshToken.update({
        where: { token },
        data: { revokedAt: new Date() },
    });
};
exports.revokeRefreshToken = revokeRefreshToken;
const revokeAllUserTokens = async (userId) => {
    await db_1.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
    });
};
exports.revokeAllUserTokens = revokeAllUserTokens;
const cacheOTP = async (key, value, ttlSeconds = 600) => {
    await redis_1.default.setex(`otp:${key}`, ttlSeconds, value);
};
exports.cacheOTP = cacheOTP;
const readOTP = async (key) => {
    return redis_1.default.get(`otp:${key}`);
};
exports.readOTP = readOTP;
const deleteOTP = async (key) => {
    await redis_1.default.del(`otp:${key}`);
};
exports.deleteOTP = deleteOTP;
const verifyOTP = async (key, value) => {
    const stored = await (0, exports.readOTP)(key);
    if (!stored || stored !== value)
        return false;
    await (0, exports.deleteOTP)(key);
    return true;
};
exports.verifyOTP = verifyOTP;
//# sourceMappingURL=token.service.js.map