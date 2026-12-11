import { Router } from 'express';
import { uploadImage } from '../../middleware/upload.middleware';
import * as UploadsController from './uploads.controller';

const router = Router();

// POST /api/uploads/images  – up to 5 images, max 5 MB each
router.post('/images', uploadImage.array('files', 5), UploadsController.uploadImages);

export default router;
