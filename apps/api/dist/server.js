"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const http_1 = __importDefault(require("http"));
const logger_1 = __importDefault(require("./config/logger"));
const app_1 = __importDefault(require("./app"));
const db_1 = require("./config/db");
const billing_cron_1 = require("./jobs/billing.cron");
const socket_manager_1 = require("./sockets/socket.manager");
const REQUIRED_ENV = ['DATABASE_URL', 'REDIS_URL', 'JWT_SECRET', 'REFRESH_TOKEN_SECRET'];
const missing = REQUIRED_ENV.filter((k) => !process.env[k]);
if (missing.length > 0) {
    console.error(`[startup] Missing required environment variables: ${missing.join(', ')}`);
    process.exit(1);
}
const PORT = process.env.PORT || 5000;
const httpServer = http_1.default.createServer(app_1.default);
(0, socket_manager_1.initSocket)(httpServer);
(0, db_1.connectDB)().then(() => {
    (0, billing_cron_1.startBillingCron)();
    httpServer.listen(PORT, () => {
        logger_1.default.info(`SocietyOS API running on port ${PORT}`);
    });
});
process.on('unhandledRejection', (reason) => {
    logger_1.default.error('Unhandled Rejection:', reason);
    process.exit(1);
});
//# sourceMappingURL=server.js.map