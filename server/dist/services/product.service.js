"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductService = void 0;
const product_repository_1 = require("../repositories/product.repository");
const analytics_service_1 = require("./analytics.service");
const AuditLog_1 = require("../models/AuditLog");
const mongoose_1 = require("mongoose");
class ProductService {
    static async createProduct(productData, ownerId) {
        // 1. Calculate Score via Analytics Engine
        const aiAnalysis = analytics_service_1.AnalyticsService.calculateTransparencyScore(productData.name, productData.ingredients, productData.certifications || []);
        // 2. Set default status based on score
        const status = productData.status || (aiAnalysis.score >= 60 ? 'published' : 'needs_attention');
        // 3. Create document in DB
        const product = await product_repository_1.ProductRepository.create({
            ...productData,
            score: aiAnalysis.score,
            status,
            aiAnalysis,
            owner: new mongoose_1.Types.ObjectId(ownerId)
        });
        // 4. Log Action in Audit
        await AuditLog_1.AuditLog.create({
            user: new mongoose_1.Types.ObjectId(ownerId),
            action: 'PRODUCT_CREATE',
            entity: 'Product',
            entityId: product._id,
            newData: product.toObject()
        });
        return product;
    }
    static async getProductById(id) {
        return await product_repository_1.ProductRepository.findById(id);
    }
    static async updateProduct(id, updateData, userId) {
        const existing = await product_repository_1.ProductRepository.findById(id);
        if (!existing)
            return null;
        const oldData = existing.toObject();
        // Re-calculate transparency scores if ingredients/name/certifications are edited
        let aiAnalysis = existing.aiAnalysis;
        if (updateData.name || updateData.ingredients || updateData.certifications) {
            aiAnalysis = analytics_service_1.AnalyticsService.calculateTransparencyScore(updateData.name || existing.name, updateData.ingredients || existing.ingredients, updateData.certifications || existing.certifications);
            updateData.score = aiAnalysis.score;
            updateData.aiAnalysis = aiAnalysis;
            if (!updateData.status) {
                updateData.status = aiAnalysis.score >= 60 ? 'published' : 'needs_attention';
            }
        }
        const updated = await product_repository_1.ProductRepository.update(id, updateData);
        if (updated) {
            // Create Audit Log
            await AuditLog_1.AuditLog.create({
                user: new mongoose_1.Types.ObjectId(userId),
                action: 'PRODUCT_UPDATE',
                entity: 'Product',
                entityId: updated._id,
                oldData,
                newData: updated.toObject()
            });
        }
        return updated;
    }
    static async deleteProduct(id, userId) {
        const deleted = await product_repository_1.ProductRepository.delete(id);
        if (!deleted)
            return false;
        // Create Audit Log
        await AuditLog_1.AuditLog.create({
            user: new mongoose_1.Types.ObjectId(userId),
            action: 'PRODUCT_DELETE',
            entity: 'Product',
            entityId: deleted._id,
            oldData: deleted.toObject()
        });
        return true;
    }
    static async getProducts(queryParams) {
        const filter = {};
        // 1. Search Query
        if (queryParams.search) {
            filter.$text = { $search: queryParams.search };
        }
        // 2. Status filter
        if (queryParams.status) {
            filter.status = queryParams.status;
        }
        // 3. Category filter
        if (queryParams.category) {
            filter.category = queryParams.category;
        }
        // 4. Score range filter
        const min = parseInt(queryParams.scoreMin || '0', 10);
        const max = parseInt(queryParams.scoreMax || '100', 10);
        filter.score = { $gte: min, $lte: max };
        // 5. Sorting
        const sortField = queryParams.sortField || 'createdAt';
        const sortDir = queryParams.sortDir === 'asc' ? 1 : -1;
        const sort = { [sortField]: sortDir };
        // 6. Pagination
        const page = Math.max(1, parseInt(queryParams.page || '1', 10));
        const limit = Math.max(1, parseInt(queryParams.limit || '10', 10));
        const skip = (page - 1) * limit;
        const { products, total } = await product_repository_1.ProductRepository.find(filter, sort, skip, limit);
        const pages = Math.ceil(total / limit);
        return { products, total, pages, page };
    }
    static async getDashboardStats() {
        const totalProducts = await product_repository_1.ProductRepository.count({});
        const attentionCount = await product_repository_1.ProductRepository.count({ status: 'needs_attention' });
        const scoreAgg = await product_repository_1.ProductRepository.find({}, {}, 0, totalProducts || 1);
        const sum = scoreAgg.products.reduce((acc, p) => acc + p.score, 0);
        const averageScore = totalProducts > 0 ? Math.round(sum / totalProducts) : 0;
        return { totalProducts, averageScore, attentionCount };
    }
}
exports.ProductService = ProductService;
//# sourceMappingURL=product.service.js.map