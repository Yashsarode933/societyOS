import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { successResponse } from '../../utils/apiResponse';

// For now, notification preferences are tracked client-side only
// This endpoint returns default preferences that can be customized later

// Get user notification preferences
export const getNotificationPrefs = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);

    // Return default preferences for now (can be enhanced with proper storage later)
    res.json(
      successResponse('Notification preferences fetched', {
        id: req.user.id,
        userId: req.user.id,
        complaintUpdates: true,
        paymentReminders: true,
        announcements: true,
        bookingUpdates: true,
        visitorNotifications: true,
        smsEnabled: false,
        whatsappEnabled: false,
      })
    );
  } catch (err) {
    next(err);
  }
};

// Update user notification preferences (stub - accepts but doesn't persist)
export const updateNotificationPrefs = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);

    // For now, just return the received preferences without persistence
    // This can be enhanced later to store in database
    res.json(
      successResponse('Notification preferences updated', {
        id: req.user.id,
        userId: req.user.id,
        complaintUpdates: req.body.complaintUpdates ?? true,
        paymentReminders: req.body.paymentReminders ?? true,
        announcements: req.body.announcements ?? true,
        bookingUpdates: req.body.bookingUpdates ?? true,
        visitorNotifications: req.body.visitorNotifications ?? true,
        smsEnabled: req.body.smsEnabled ?? false,
        whatsappEnabled: req.body.whatsappEnabled ?? false,
      })
    );
  } catch (err) {
    next(err);
  }
};