import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { uploadToCloudinary } from '../../utils/cloudinary.upload';
import { successResponse } from '../../utils/apiResponse';

export const uploadImages = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    const files = req.files as Express.Multer.File[] | undefined;
    if (!files || files.length === 0) throw new AppError('No files provided', 400);

    const folder = (req.query.folder as string) || 'general';
    const uploads = await Promise.all(
      files.map((f) => uploadToCloudinary(f.buffer, folder, 'image'))
    );

    const urls = uploads.map((u) => u.url);
    res.status(201).json(successResponse('Files uploaded', { urls }));
  } catch (err) {
    next(err);
  }
};
