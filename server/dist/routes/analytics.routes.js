"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const analytics_controller_1 = require("../controllers/analytics.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const role_middleware_1 = require("../middleware/role.middleware");
const router = (0, express_1.Router)();
// Apply auth to all analytics routes
router.use(auth_middleware_1.authenticateJWT);
router.get('/:id', analytics_controller_1.AnalyticsController.getProductAnalytics);
router.post('/:id/recalculate', (0, role_middleware_1.requireRole)(['super_admin', 'product_manager', 'compliance_officer']), analytics_controller_1.AnalyticsController.recalculateScore);
exports.default = router;
//# sourceMappingURL=analytics.routes.js.map