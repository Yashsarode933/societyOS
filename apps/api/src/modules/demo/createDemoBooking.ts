import { Request, Response } from 'express';
import { prisma } from '../../config/db';

export const createDemoBooking = async (req: Request, res: Response) => {
  try {
    const { name, email, phone, societyName, units, message } = req.body;

    // Validate required fields
    if (!name || !email || !phone || !societyName || !units) {
      return res.status(400).json({
        success: false,
        message: 'All required fields must be provided',
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email format',
      });
    }

    // Store demo booking (you could create a DemoBooking model in Prisma)
    // For now, we'll log it and potentially send an email/notification
    console.log('New demo booking:', { name, email, phone, societyName, units, message });

    // TODO: Send notification to sales team (email, Slack, etc.)
    // TODO: Store in database for tracking

    return res.status(201).json({
      success: true,
      message: 'Demo request submitted successfully',
    });
  } catch (error) {
    console.error('Demo booking error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to submit demo request',
    });
  }
};