"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateProductSchema = exports.createProductSchema = void 0;
const zod_1 = require("zod");
const certificationIdRegex = /^(?=.*[0-9])(?=.*[a-zA-Z])[a-zA-Z0-9\s\-]+$/; // Accepts alphanumeric, spaces, and hyphens
const ingredientSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(1, 'Ingredient name is required'),
    percentage: zod_1.z.number().min(0, 'Percentage must be >= 0').max(100, 'Percentage must be <= 100'),
    sourcing: zod_1.z.string().trim().min(1, 'Sourcing details are required')
});
const certificationSchema = zod_1.z.object({
    type: zod_1.z.enum(['organic', 'fair_trade', 'cruelty_free', 'vegan', 'non_gmo', 'sustainable', 'other']),
    id: zod_1.z.string().trim().min(1, 'Certification ID is required').refine((val) => certificationIdRegex.test(val), { message: 'ID must contain both letters and numbers, and only alphanumeric/spaces/hyphens' }),
    issuer: zod_1.z.string().trim().min(1, 'Issuer is required')
});
exports.createProductSchema = zod_1.z.object({
    name: zod_1.z.string().trim().min(1, 'Product name is required'),
    category: zod_1.z.string().trim().min(1, 'Category is required'),
    description: zod_1.z.string().trim().min(1, 'Description is required'),
    ingredients: zod_1.z.array(ingredientSchema).min(1, 'At least one ingredient is required'),
    certifications: zod_1.z.array(certificationSchema).optional(),
    status: zod_1.z.enum(['published', 'draft', 'needs_attention']).optional()
});
exports.updateProductSchema = exports.createProductSchema.partial();
//# sourceMappingURL=product.validator.js.map