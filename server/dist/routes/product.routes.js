"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const product_controller_1 = require("../controllers/product.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const role_middleware_1 = require("../middleware/role.middleware");
const validation_middleware_1 = require("../middleware/validation.middleware");
const product_validator_1 = require("../validators/product.validator");
const router = (0, express_1.Router)();
// Apply auth to all product routes
router.use(auth_middleware_1.authenticateJWT);
router.get('/', product_controller_1.ProductController.getAll);
router.get('/stats', product_controller_1.ProductController.getStats);
router.get('/:id', product_controller_1.ProductController.getById);
// Protected mutation routes
router.post('/', (0, role_middleware_1.requireRole)(['super_admin', 'product_manager']), (0, validation_middleware_1.validateBody)(product_validator_1.createProductSchema), product_controller_1.ProductController.create);
router.put('/:id', (0, role_middleware_1.requireRole)(['super_admin', 'product_manager', 'compliance_officer']), (0, validation_middleware_1.validateBody)(product_validator_1.updateProductSchema), product_controller_1.ProductController.update);
router.delete('/:id', (0, role_middleware_1.requireRole)(['super_admin']), product_controller_1.ProductController.delete);
exports.default = router;
//# sourceMappingURL=product.routes.js.map