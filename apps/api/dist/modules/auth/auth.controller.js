"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMe = exports.resetPassword = exports.forgotPassword = exports.verifyEmail = exports.logout = exports.refresh = exports.login = exports.register = void 0;
const db_1 = require("../../config/db");
const errorHandler_1 = require("../../middleware/errorHandler");
const apiResponse_1 = require("../../utils/apiResponse");
const AuthService = __importStar(require("./auth.service"));
const register = async (req, res, next) => {
    try {
        const result = await AuthService.registerUser(req.body);
        res.status(201).json((0, apiResponse_1.successResponse)('Registration successful', result));
    }
    catch (err) {
        next(err);
    }
};
exports.register = register;
const login = async (req, res, next) => {
    try {
        const result = await AuthService.loginUser(req.body);
        res.cookie('refreshToken', result.refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });
        res.json((0, apiResponse_1.successResponse)('Login successful', {
            accessToken: result.accessToken,
            user: result.user,
            tenant: result.tenant,
        }));
    }
    catch (err) {
        next(err);
    }
};
exports.login = login;
const refresh = async (req, res, next) => {
    try {
        const token = req.cookies?.refreshToken ?? req.body?.refreshToken;
        if (!token || typeof token !== 'string') {
            throw new errorHandler_1.AppError('Refresh token required', 400);
        }
        const result = await AuthService.refreshAccessToken(token);
        res.cookie('refreshToken', result.refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });
        res.json((0, apiResponse_1.successResponse)('Token refreshed', { accessToken: result.accessToken }));
    }
    catch (err) {
        next(err);
    }
};
exports.refresh = refresh;
const logout = async (req, res, next) => {
    try {
        const token = req.cookies?.refreshToken ?? req.body?.refreshToken;
        if (token && typeof token === 'string' && req.user?.id && req.user?.tenantId) {
            await AuthService.logoutUser(token, req.user.id, req.user.tenantId);
        }
        res.clearCookie('refreshToken');
        res.json((0, apiResponse_1.successResponse)('Logged out successfully'));
    }
    catch (err) {
        next(err);
    }
};
exports.logout = logout;
const verifyEmail = async (req, res, next) => {
    try {
        await AuthService.verifyEmail(req.body.userId, req.body.otp);
        res.json((0, apiResponse_1.successResponse)('Email verified successfully'));
    }
    catch (err) {
        next(err);
    }
};
exports.verifyEmail = verifyEmail;
const forgotPassword = async (req, res, next) => {
    try {
        await AuthService.forgotPassword(req.body.email, req.body.tenantSlug);
        res.json((0, apiResponse_1.successResponse)('If account exists, password reset link has been sent'));
    }
    catch (err) {
        next(err);
    }
};
exports.forgotPassword = forgotPassword;
const resetPassword = async (req, res, next) => {
    try {
        await AuthService.resetPassword(req.body.token, req.body.password);
        res.json((0, apiResponse_1.successResponse)('Password reset successful'));
    }
    catch (err) {
        next(err);
    }
};
exports.resetPassword = resetPassword;
const getMe = async (req, res, next) => {
    try {
        if (!req.user)
            throw new errorHandler_1.AppError('Authentication required', 401);
        const user = await db_1.prisma.user.findUnique({
            where: { id: req.user.id },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                role: true,
                avatarUrl: true,
                phone: true,
                flatNumber: true,
                block: true,
                floor: true,
                isEmailVerified: true,
                tenantId: true,
                tenant: { select: { name: true, slug: true, logoUrl: true } },
            },
        });
        res.json((0, apiResponse_1.successResponse)('User profile', user));
    }
    catch (err) {
        next(err);
    }
};
exports.getMe = getMe;
//# sourceMappingURL=auth.controller.js.map