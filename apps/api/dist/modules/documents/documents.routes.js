"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const apiResponse_1 = require("../../utils/apiResponse");
const router = (0, express_1.Router)();
router.get('/', (_req, res) => {
    res.json((0, apiResponse_1.successResponse)('Documents module will be implemented in Phase 5', []));
});
exports.default = router;
//# sourceMappingURL=documents.routes.js.map