"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnalyticsController = void 0;
const product_service_1 = require("../services/product.service");
const analytics_service_1 = require("../services/analytics.service");
class AnalyticsController {
    static async getProductAnalytics(req, res, next) {
        try {
            const { id } = req.params;
            const product = await product_service_1.ProductService.getProductById(id);
            if (!product) {
                return res.status(404).json({
                    success: false,
                    message: 'Product not found'
                });
            }
            return res.status(200).json({
                success: true,
                data: {
                    analytics: product.aiAnalysis
                }
            });
        }
        catch (error) {
            next(error);
        }
    }
    static async recalculateScore(req, res, next) {
        try {
            const { id } = req.params;
            const userId = req.user?.id;
            if (!userId) {
                return res.status(401).json({ success: false, message: 'Unauthorized' });
            }
            const product = await product_service_1.ProductService.getProductById(id);
            if (!product) {
                return res.status(404).json({
                    success: false,
                    message: 'Product not found'
                });
            }
            // Re-trigger scoring via analytics service
            const aiAnalysis = analytics_service_1.AnalyticsService.calculateTransparencyScore(product.name, product.ingredients, product.certifications);
            const updated = await product_service_1.ProductService.updateProduct(id, {
                score: aiAnalysis.score,
                aiAnalysis
            }, userId);
            return res.status(200).json({
                success: true,
                message: 'Transparency score recalculated successfully',
                data: {
                    product: updated
                }
            });
        }
        catch (error) {
            next(error);
        }
    }
}
exports.AnalyticsController = AnalyticsController;
//# sourceMappingURL=analytics.controller.js.map