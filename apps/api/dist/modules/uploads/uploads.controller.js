"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadImages = void 0;
const errorHandler_1 = require("../../middleware/errorHandler");
const cloudinary_upload_1 = require("../../utils/cloudinary.upload");
const apiResponse_1 = require("../../utils/apiResponse");
const uploadImages = async (req, res, next) => {
    try {
        if (!req.user)
            throw new errorHandler_1.AppError('Authentication required', 401);
        const files = req.files;
        if (!files || files.length === 0)
            throw new errorHandler_1.AppError('No files provided', 400);
        const folder = req.query.folder || 'general';
        const uploads = await Promise.all(files.map((f) => (0, cloudinary_upload_1.uploadToCloudinary)(f.buffer, folder, 'image')));
        const urls = uploads.map((u) => u.url);
        res.status(201).json((0, apiResponse_1.successResponse)('Files uploaded', { urls }));
    }
    catch (err) {
        next(err);
    }
};
exports.uploadImages = uploadImages;
//# sourceMappingURL=uploads.controller.js.map