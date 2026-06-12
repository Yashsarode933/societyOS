"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const cors_1 = __importDefault(require("cors"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const express_1 = __importDefault(require("express"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const auth_middleware_1 = require("./middleware/auth.middleware");
const errorHandler_1 = require("./middleware/errorHandler");
const rateLimit_middleware_1 = require("./middleware/rateLimit.middleware");
const tenant_middleware_1 = require("./middleware/tenant.middleware");
const amenities_routes_1 = __importDefault(require("./modules/amenities/amenities.routes"));
const analytics_routes_1 = __importDefault(require("./modules/analytics/analytics.routes"));
const auth_routes_1 = __importDefault(require("./modules/auth/auth.routes"));
const billing_routes_1 = __importDefault(require("./modules/billing/billing.routes"));
const webhook_handler_1 = require("./modules/billing/webhook.handler");
const complaints_routes_1 = __importDefault(require("./modules/complaints/complaints.routes"));
const documents_routes_1 = __importDefault(require("./modules/documents/documents.routes"));
const announcements_routes_1 = __importDefault(require("./modules/announcements/announcements.routes"));
const notifications_routes_1 = __importDefault(require("./modules/notifications/notifications.routes"));
const societies_routes_1 = __importDefault(require("./modules/societies/societies.routes"));
const uploads_routes_1 = __importDefault(require("./modules/uploads/uploads.routes"));
const app = (0, express_1.default)();
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
}));
app.use(rateLimit_middleware_1.globalRateLimit);
app.use((0, cookie_parser_1.default)());
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ extended: true }));
app.use((0, morgan_1.default)('combined'));
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});
app.use('/api/auth', auth_routes_1.default);
app.use('/api/societies', societies_routes_1.default);
app.use('/api/complaints', auth_middleware_1.authenticate, tenant_middleware_1.resolveTenant, complaints_routes_1.default);
app.use('/api/amenities', auth_middleware_1.authenticate, tenant_middleware_1.resolveTenant, amenities_routes_1.default);
app.use('/api/billing', auth_middleware_1.authenticate, tenant_middleware_1.resolveTenant, billing_routes_1.default);
app.use('/api/documents', auth_middleware_1.authenticate, tenant_middleware_1.resolveTenant, documents_routes_1.default);
app.use('/api/announcements', auth_middleware_1.authenticate, tenant_middleware_1.resolveTenant, announcements_routes_1.default);
app.use('/api/notifications', auth_middleware_1.authenticate, tenant_middleware_1.resolveTenant, notifications_routes_1.default);
app.use('/api/analytics', auth_middleware_1.authenticate, tenant_middleware_1.resolveTenant, analytics_routes_1.default);
app.use('/api/uploads', auth_middleware_1.authenticate, uploads_routes_1.default);
app.post('/api/webhooks/razorpay', webhook_handler_1.handleRazorpayWebhook);
app.use(errorHandler_1.errorHandler);
exports.default = app;
//# sourceMappingURL=app.js.map