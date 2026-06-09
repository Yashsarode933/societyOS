"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const ioredis_1 = __importDefault(require("ioredis"));
const logger_1 = __importDefault(require("./logger"));
const redis = new ioredis_1.default(process.env.REDIS_URL || 'redis://localhost:6379', {
    retryStrategy: (times) => Math.min(times * 50, 2000),
    enableOfflineQueue: false,
    maxRetriesPerRequest: 3,
});
redis.on('connect', () => logger_1.default.info('Redis connected'));
redis.on('error', (err) => logger_1.default.error('Redis error:', err));
exports.default = redis;
//# sourceMappingURL=redis.js.map