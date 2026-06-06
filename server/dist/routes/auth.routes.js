"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_controller_1 = require("../controllers/auth.controller");
const validation_middleware_1 = require("../middleware/validation.middleware");
const auth_validator_1 = require("../validators/auth.validator");
const auth_middleware_1 = require("../middleware/auth.middleware");
const router = (0, express_1.Router)();
router.post('/register', (0, validation_middleware_1.validateBody)(auth_validator_1.registerSchema), auth_controller_1.AuthController.register);
router.post('/login', (0, validation_middleware_1.validateBody)(auth_validator_1.loginSchema), auth_controller_1.AuthController.login);
router.post('/logout', auth_controller_1.AuthController.logout);
router.post('/refresh', auth_controller_1.AuthController.refresh);
// Protected Auth Routes
router.post('/change-password', auth_middleware_1.authenticateJWT, (0, validation_middleware_1.validateBody)(auth_validator_1.changePasswordSchema), auth_controller_1.AuthController.changePassword);
router.post('/forgot-password', (0, validation_middleware_1.validateBody)(auth_validator_1.forgotPasswordSchema), auth_controller_1.AuthController.forgotPassword);
router.post('/reset-password', (0, validation_middleware_1.validateBody)(auth_validator_1.resetPasswordSchema), auth_controller_1.AuthController.resetPassword);
exports.default = router;
//# sourceMappingURL=auth.routes.js.map