import { BookingStatus } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { successResponse } from '../../utils/apiResponse';
import * as AmenitiesService from './amenities.service';

export const createAmenity = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Tenant context is required', 400);
    const amenity = await AmenitiesService.createAmenity(req.tenantId, req.body, req.user.id);
    res.status(201).json(successResponse('Amenity created', amenity));
  } catch (err) {
    next(err);
  }
};

export const getAmenities = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);
    const includeInactive =
      req.query.includeInactive === 'true' &&
      req.user &&
      (req.user.role === 'MANAGER' || req.user.role === 'ADMIN' || req.user.role === 'SUPER_ADMIN');
    const amenities = await AmenitiesService.getAmenities(req.tenantId, includeInactive);
    res.json(successResponse('Amenities fetched', amenities));
  } catch (err) {
    next(err);
  }
};

export const updateAmenity = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const { amenityId } = req.params;
    if (typeof amenityId !== 'string') throw new AppError('amenityId is required', 400);
    const amenity = await AmenitiesService.updateAmenity(
      amenityId,
      req.tenantId,
      req.body,
      req.user.id
    );
    res.json(successResponse('Amenity updated', amenity));
  } catch (err) {
    next(err);
  }
};

export const deleteAmenity = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const { amenityId } = req.params;
    if (typeof amenityId !== 'string') throw new AppError('amenityId is required', 400);
    const amenity = await AmenitiesService.deactivateAmenity(
      amenityId,
      req.tenantId,
      req.user.id
    );
    res.json(successResponse('Amenity deactivated', amenity));
  } catch (err) {
    next(err);
  }
};

export const bookAmenity = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const booking = await AmenitiesService.bookAmenity({
      tenantId: req.tenantId,
      userId: req.user.id,
      amenityId: req.body.amenityId,
      date: req.body.date,
      startTime: req.body.startTime,
      endTime: req.body.endTime,
      notes: req.body.notes,
    });
    res.status(201).json(successResponse('Amenity booking created', booking));
  } catch (err) {
    next(err);
  }
};

export const getBookings = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const result = await AmenitiesService.getBookings(req.tenantId, {
      status: req.query.status as BookingStatus | undefined,
      page: req.query.page ? Number(req.query.page) : undefined,
      limit: req.query.limit ? Number(req.query.limit) : undefined,
      userId: req.user.role === 'RESIDENT' ? req.user.id : undefined,
    });

    res.json(
      successResponse('Bookings fetched', result.bookings, {
        page: result.page,
        limit: req.query.limit ? Number(req.query.limit) : 20,
        total: result.total,
        totalPages: result.totalPages,
      })
    );
  } catch (err) {
    next(err);
  }
};

export const cancelBooking = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const { bookingId } = req.params;
    if (typeof bookingId !== 'string') throw new AppError('bookingId is required', 400);
    const booking = await AmenitiesService.cancelBooking(
      bookingId,
      req.tenantId,
      req.user.id,
      req.user.role
    );
    res.json(successResponse('Booking cancelled', booking));
  } catch (err) {
    next(err);
  }
};

export const checkAvailability = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);
    const amenityId = req.query.amenityId;
    const date = req.query.date;
    if (typeof amenityId !== 'string' || typeof date !== 'string') {
      throw new AppError('amenityId and date are required', 400);
    }
    const slots = await AmenitiesService.checkAvailability(req.tenantId, amenityId, date);
    res.json(successResponse('Availability fetched', slots));
  } catch (err) {
    next(err);
  }
};

