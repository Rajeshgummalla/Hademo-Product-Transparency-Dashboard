import { Response, NextFunction } from 'express';
import { ProductService } from '../services/product.service';
import { AnalyticsService } from '../services/analytics.service';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

export class AnalyticsController {
  public static async getProductAnalytics(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const product = await ProductService.getProductById(id);
      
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
    } catch (error) {
      next(error);
    }
  }

  public static async recalculateScore(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const product = await ProductService.getProductById(id);
      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Product not found'
        });
      }

      // Re-trigger scoring via analytics service
      const aiAnalysis = await AnalyticsService.calculateTransparencyScore(
        product.name,
        product.ingredients,
        product.certifications
      );

      const updated = await ProductService.updateProduct(id, {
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
    } catch (error) {
      next(error);
    }
  }
}
