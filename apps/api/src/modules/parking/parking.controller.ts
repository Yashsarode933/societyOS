import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { successResponse } from '../../utils/apiResponse';
import * as ParkingService from './parking.service';

export const createParkingSlot = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.tenantId || !req.user)
      throw new AppError('Authentication required', 401);
    const slot = await ParkingService.createParkingSlot(
      req.tenantId,
      {
        slotNumber: req.body.slotNumber,
        type: req.body.type,
      },
      req.user.id
    );
    res.status(201).json(successResponse('Parking slot created', slot));
  } catch (err) {
    next(err);
  }
};

export const getParkingSlots = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const tenantId = req.tenantId;
    if (!tenantId) {
      return next(new AppError('Authentication required', 401));
    }
    const slots = await ParkingService.getParkingSlots(tenantId, {
      type: req.query.type as string | undefined,
      isOccupied: req.query.isOccupied === 'true' ? true : req.query.isOccupied === 'false' ? false : undefined,
    });

    res.json(successResponse('Parking slots fetched', slots));
  } catch (err) {
    next(err);
  }
};

export const assignParkingSlot = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.tenantId || !req.user)
      throw new AppError('Authentication required', 401);
    const slot = await ParkingService.assignParkingSlot(
      req.body.slotId,
      req.tenantId,
      {
        vehicleMake: req.body.vehicleMake,
        vehicleModel: req.body.vehicleModel,
        vehicleNumber: req.body.vehicleNumber,
      },
      req.user.id
    );
    res.json(successResponse('Slot assigned', slot));
  } catch (err) {
    next(err);
  }
};

export const releaseParkingSlot = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.tenantId || !req.user)
      throw new AppError('Authentication required', 401);
    await ParkingService.releaseParkingSlot(
      req.body.slotId,
      req.tenantId,
      req.user.id
    );
    res.json(successResponse('Slot released'));
  } catch (err) {
    next(err);
  }
};

export const deleteParkingSlot = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.tenantId || !req.user)
      throw new AppError('Authentication required', 401);
    const { id } = req.params;
    if (typeof id !== 'string') throw new AppError('Slot ID is required', 400);
    await ParkingService.deleteParkingSlot(id, req.tenantId, req.user.id);
    res.json(successResponse('Parking slot deleted'));
  } catch (err) {
    next(err);
  }
};