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
const tenant_middleware_1 = require("../../middleware/tenant.middleware");
const validate_middleware_1 = require("../../middleware/validate.middleware");
const SocietiesController = __importStar(require("./societies.controller"));
const societies_schema_1 = require("./societies.schema");
const router = (0, express_1.Router)();
// SUPER_ADMIN only – list and create societies
router.get('/', auth_middleware_1.authenticate, (0, auth_middleware_1.authorize)(client_1.Role.SUPER_ADMIN), SocietiesController.getAllSocieties);
router.post('/', auth_middleware_1.authenticate, (0, auth_middleware_1.authorize)(client_1.Role.SUPER_ADMIN), (0, validate_middleware_1.validate)(societies_schema_1.createSocietySchema), SocietiesController.createSociety);
// Tenant-scoped stats & members – must be registered before /:slug
router.get('/stats', auth_middleware_1.authenticate, tenant_middleware_1.resolveTenant, SocietiesController.getStats);
router.get('/members', auth_middleware_1.authenticate, tenant_middleware_1.resolveTenant, (0, auth_middleware_1.authorize)(client_1.Role.MANAGER, client_1.Role.ADMIN, client_1.Role.SUPER_ADMIN), SocietiesController.getMembers);
// Public read (needed for login page slug resolution) — no sensitive data exposed
router.get('/:slug', SocietiesController.getBySlug);
router.patch('/:tenantId', auth_middleware_1.authenticate, (0, auth_middleware_1.authorize)(client_1.Role.SUPER_ADMIN), (0, validate_middleware_1.validate)(societies_schema_1.updateSocietySchema), SocietiesController.updateSociety);
exports.default = router;
//# sourceMappingURL=societies.routes.js.map