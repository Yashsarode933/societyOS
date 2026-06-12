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
const DocumentsController = __importStar(require("./documents.controller"));
const documents_schema_1 = require("./documents.schema");
const router = (0, express_1.Router)();
// GET /api/documents - list
router.get('/', (0, validate_middleware_1.validate)(documents_schema_1.listDocumentsSchema), DocumentsController.listDocuments);
// POST /api/documents - create (manager+)
router.post('/', (0, auth_middleware_1.authorize)(client_1.Role.MANAGER, client_1.Role.ADMIN, client_1.Role.SUPER_ADMIN), (0, validate_middleware_1.validate)(documents_schema_1.createDocumentSchema), DocumentsController.createDocument);
// GET /api/documents/:id - get single (public or authorized)
router.get('/:id', DocumentsController.getDocument);
// PATCH /api/documents/:id - update (manager+)
router.patch('/:id', (0, auth_middleware_1.authorize)(client_1.Role.MANAGER, client_1.Role.ADMIN, client_1.Role.SUPER_ADMIN), (0, validate_middleware_1.validate)(documents_schema_1.updateDocumentSchema), DocumentsController.updateDocument);
// DELETE /api/documents/:id - delete (manager+)
router.delete('/:id', (0, auth_middleware_1.authorize)(client_1.Role.MANAGER, client_1.Role.ADMIN, client_1.Role.SUPER_ADMIN), DocumentsController.deleteDocument);
exports.default = router;
//# sourceMappingURL=documents.routes.js.map