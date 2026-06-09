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
exports.checkAvailability = exports.cancelBooking = exports.getBookings = exports.bookAmenity = exports.getAmenities = exports.createAmenity = void 0;
const errorHandler_1 = require("../../middleware/errorHandler");
const apiResponse_1 = require("../../utils/apiResponse");
const AmenitiesService = __importStar(require("./amenities.service"));
const createAmenity = async (req, res, next) => {
    try {
        if (!req.tenantId)
            throw new errorHandler_1.AppError('Tenant context is required', 400);
        const amenity = await AmenitiesService.createAmenity(req.tenantId, req.body);
        res.status(201).json((0, apiResponse_1.successResponse)('Amenity created', amenity));
    }
    catch (err) {
        next(err);
    }
};
exports.createAmenity = createAmenity;
const getAmenities = async (req, res, next) => {
    try {
        if (!req.tenantId)
            throw new errorHandler_1.AppError('Tenant context is required', 400);
        const amenities = await AmenitiesService.getAmenities(req.tenantId);
        res.json((0, apiResponse_1.successResponse)('Amenities fetched', amenities));
    }
    catch (err) {
        next(err);
    }
};
exports.getAmenities = getAmenities;
const bookAmenity = async (req, res, next) => {
    try {
        if (!req.tenantId || !req.user)
            throw new errorHandler_1.AppError('Authentication required', 401);
        const booking = await AmenitiesService.bookAmenity({
            tenantId: req.tenantId,
            userId: req.user.id,
            amenityId: req.body.amenityId,
            date: req.body.date,
            startTime: req.body.startTime,
            endTime: req.body.endTime,
            notes: req.body.notes,
        });
        res.status(201).json((0, apiResponse_1.successResponse)('Amenity booking created', booking));
    }
    catch (err) {
        next(err);
    }
};
exports.bookAmenity = bookAmenity;
const getBookings = async (req, res, next) => {
    try {
        if (!req.tenantId || !req.user)
            throw new errorHandler_1.AppError('Authentication required', 401);
        const result = await AmenitiesService.getBookings(req.tenantId, {
            status: req.query.status,
            page: req.query.page ? Number(req.query.page) : undefined,
            limit: req.query.limit ? Number(req.query.limit) : undefined,
            userId: req.user.role === 'RESIDENT' ? req.user.id : undefined,
        });
        res.json((0, apiResponse_1.successResponse)('Bookings fetched', result.bookings, {
            page: result.page,
            limit: req.query.limit ? Number(req.query.limit) : 20,
            total: result.total,
            totalPages: result.totalPages,
        }));
    }
    catch (err) {
        next(err);
    }
};
exports.getBookings = getBookings;
const cancelBooking = async (req, res, next) => {
    try {
        if (!req.tenantId || !req.user)
            throw new errorHandler_1.AppError('Authentication required', 401);
        const { bookingId } = req.params;
        if (typeof bookingId !== 'string')
            throw new errorHandler_1.AppError('bookingId is required', 400);
        const booking = await AmenitiesService.cancelBooking(bookingId, req.tenantId, req.user.id, req.user.role);
        res.json((0, apiResponse_1.successResponse)('Booking cancelled', booking));
    }
    catch (err) {
        next(err);
    }
};
exports.cancelBooking = cancelBooking;
const checkAvailability = async (req, res, next) => {
    try {
        if (!req.tenantId)
            throw new errorHandler_1.AppError('Tenant context is required', 400);
        const amenityId = req.query.amenityId;
        const date = req.query.date;
        if (typeof amenityId !== 'string' || typeof date !== 'string') {
            throw new errorHandler_1.AppError('amenityId and date are required', 400);
        }
        const slots = await AmenitiesService.checkAvailability(req.tenantId, amenityId, date);
        res.json((0, apiResponse_1.successResponse)('Availability fetched', slots));
    }
    catch (err) {
        next(err);
    }
};
exports.checkAvailability = checkAvailability;
//# sourceMappingURL=amenities.controller.js.map