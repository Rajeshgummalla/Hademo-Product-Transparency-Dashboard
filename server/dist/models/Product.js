"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Product = void 0;
const mongoose_1 = require("mongoose");
const ProductSchema = new mongoose_1.Schema({
    name: { type: String, required: true, trim: true, index: true },
    category: { type: String, required: true, trim: true, index: true },
    description: { type: String, required: true },
    ingredients: [{
            name: { type: String, required: true },
            percentage: { type: Number, required: true, min: 0, max: 100 },
            sourcing: { type: String, required: true }
        }],
    certifications: [{
            type: { type: String, required: true },
            id: { type: String, required: true },
            issuer: { type: String, required: true }
        }],
    score: { type: Number, required: true, min: 0, max: 100, index: true },
    status: {
        type: String,
        enum: ['published', 'draft', 'needs_attention'],
        default: 'draft',
        index: true
    },
    aiAnalysis: {
        productName: { type: String, required: true },
        score: { type: Number, required: true },
        explanation: { type: String, required: true },
        suggestions: [{ type: String }],
        flags: [{ type: String }]
    },
    owner: { type: mongoose_1.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });
// Create text index for search functionality
ProductSchema.index({ name: 'text', description: 'text', category: 'text' });
exports.Product = (0, mongoose_1.model)('Product', ProductSchema);
//# sourceMappingURL=Product.js.map