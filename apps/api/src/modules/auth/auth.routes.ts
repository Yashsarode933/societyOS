import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { authRateLimit } from '../../middleware/rateLimit.middleware';
import { validate } from '../../middleware/validate.middleware';
import { loginLockoutMiddleware, mfaLockoutMiddleware } from './lockout.middleware';
import { enforceInviteOnlyRegistration } from './invite.middleware';
import {
  forgotPasswordSchema,
  loginSchema,
  mfaCodeSchema,
  mfaDisableSchema,
  mfaLoginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from './auth.schema';
import {
  acceptInviteSchema,
  createInviteSchema,
  listInvitesSchema,
  revokeInviteSchema,
} from './invite.schema';
import { listMembersSchema, updateProfileSchema, getUserProfileSchema } from './profile.schema';
import { updateTenantSettingsSchema } from './settings.schema';
import * as AuthController from './auth.controller';
import * as InviteController from './invite.controller';
import * as ProfileController from './profile.controller';
import * as SettingsController from './settings.controller';
import * as NotificationPrefsController from './notification-prefs.controller';

const router = Router();

// Public invite endpoints
router.post('/invites/validate/:token', InviteController.validateInvite);
router.post('/invites/accept', validate(acceptInviteSchema), InviteController.acceptInvite);

// Protected invite endpoints (managers+ only)
router.post('/invites', authenticate, validate(createInviteSchema), InviteController.createInvite);
router.get('/invites', authenticate, validate(listInvitesSchema), InviteController.listInvites);
router.post('/invites/:id/revoke', authenticate, validate(revokeInviteSchema), InviteController.revokeInvite);
router.post('/invites/:id/resend', authenticate, InviteController.resendInvite);

// Profile endpoints
router.patch('/profile', authenticate, validate(updateProfileSchema), ProfileController.updateProfile);
router.get('/profile', authenticate, ProfileController.getProfile);
router.get('/profile/:id', authenticate, validate(getUserProfileSchema), ProfileController.getProfile);
router.get('/members', authenticate, validate(listMembersSchema), ProfileController.listMembers);

// Tenant settings endpoints (managers+ only)
router.get('/settings', authenticate, SettingsController.getTenantSettings);
router.patch('/settings', authenticate, validate(updateTenantSettingsSchema), SettingsController.updateTenantSettings);

router.post('/login', loginLockoutMiddleware, authRateLimit, validate(loginSchema), AuthController.login);
router.post('/register', enforceInviteOnlyRegistration, authRateLimit, validate(registerSchema), AuthController.register);
router.post('/refresh', AuthController.refresh);
router.post('/logout', authenticate, AuthController.logout);
router.post('/verify-email', validate(verifyEmailSchema), AuthController.verifyEmail);
router.post(
  '/forgot-password',
  authRateLimit,
  validate(forgotPasswordSchema),
  AuthController.forgotPassword
);
router.post('/reset-password', validate(resetPasswordSchema), AuthController.resetPassword);
router.get('/me', authenticate, AuthController.getMe);
router.get('/sessions', authenticate, AuthController.listSessions);
router.post('/sessions/:id/revoke', authenticate, AuthController.revokeSession);
router.get('/mfa/status', authenticate, AuthController.getMfaStatus);
router.post('/mfa/setup', authenticate, AuthController.setupMfa);
router.post('/mfa/confirm', authenticate, validate(mfaCodeSchema), AuthController.confirmMfaSetup);
router.post('/mfa/disable', authenticate, validate(mfaDisableSchema), AuthController.disableMfa);
router.post(
  '/mfa/regenerate-backup-codes',
  authenticate,
  authRateLimit,
  validate(mfaDisableSchema),
  AuthController.regenerateBackupCodes
);
router.post('/mfa/verify-login', mfaLockoutMiddleware, authRateLimit, validate(mfaLoginSchema), AuthController.verifyMfaLogin);

// Notification preferences
router.get('/settings/notifications', authenticate, NotificationPrefsController.getNotificationPrefs);
router.patch('/settings/notifications', authenticate, NotificationPrefsController.updateNotificationPrefs);

export default router;
