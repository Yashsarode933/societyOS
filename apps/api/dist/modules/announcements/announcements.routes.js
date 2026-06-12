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
const client_1 = require("@prisma/client");
const express_1 = require("express");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const validate_middleware_1 = require("../../middleware/validate.middleware");
const AnnouncementsController = __importStar(require("./announcements.controller"));
const announcements_schema_1 = require("./announcements.schema");
const router = (0, express_1.Router)();
// GET /api/announcements - list
router.get('/', (0, validate_middleware_1.validate)(announcements_schema_1.listAnnouncementsSchema), AnnouncementsController.listAnnouncements);
// POST /api/announcements - create (manager+)
router.post('/', (0, auth_middleware_1.authorize)(client_1.Role.MANAGER, client_1.Role.ADMIN, client_1.Role.SUPER_ADMIN), (0, validate_middleware_1.validate)(announcements_schema_1.createAnnouncementSchema), AnnouncementsController.createAnnouncement);
// GET /api/announcements/:id - get single
router.get('/:id', AnnouncementsController.getAnnouncement);
// PATCH /api/announcements/:id - update (manager+)
router.patch('/:id', (0, auth_middleware_1.authorize)(client_1.Role.MANAGER, client_1.Role.ADMIN, client_1.Role.SUPER_ADMIN), (0, validate_middleware_1.validate)(announcements_schema_1.updateAnnouncementSchema), AnnouncementsController.updateAnnouncement);
// DELETE /api/announcements/:id - delete (manager+)
router.delete('/:id', (0, auth_middleware_1.authorize)(client_1.Role.MANAGER, client_1.Role.ADMIN, client_1.Role.SUPER_ADMIN), AnnouncementsController.deleteAnnouncement);
exports.default = router;
//# sourceMappingURL=announcements.routes.js.map