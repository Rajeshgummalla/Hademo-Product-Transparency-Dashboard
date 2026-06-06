import { Response, NextFunction } from 'express';
import { ProductService } from '../services/product.service';
import { OpenAIService } from '../services/openai.service';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

export class ProductController {
  public static async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const ownerId = req.user?.id;
      if (!ownerId) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const product = await ProductService.createProduct(req.body, ownerId);
      
      return res.status(201).json({
        success: true,
        message: 'Product created successfully',
        data: { product }
      });
    } catch (error) {
      next(error);
    }
  }

  public static async getById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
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
        data: { product }
      });
    } catch (error) {
      next(error);
    }
  }

  public static async getAll(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const result = await ProductService.getProducts(req.query);
      return res.status(200).json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  public static async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const product = await ProductService.updateProduct(id, req.body, userId);
      
      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Product not found'
        });
      }

      return res.status(200).json({
        success: true,
        message: 'Product updated successfully',
        data: { product }
      });
    } catch (error) {
      next(error);
    }
  }

  public static async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const success = await ProductService.deleteProduct(id, userId);
      
      if (!success) {
        return res.status(404).json({
          success: false,
          message: 'Product not found'
        });
      }

      return res.status(200).json({
        success: true,
        message: 'Product deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  public static async getStats(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const stats = await ProductService.getDashboardStats();
      return res.status(200).json({
        success: true,
        data: stats
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /products/:id/explain
   * Uses GPT-4o to generate a consumer-friendly plain-English explanation of the AI analysis.
   */
  public static async explainAnalysis(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const product = await ProductService.getProductById(id);

      if (!product) {
        return res.status(404).json({ success: false, message: 'Product not found' });
      }

      const explanation = await OpenAIService.explainAnalysis(product.name, product.aiAnalysis);

      return res.status(200).json({
        success: true,
        data: { productId: id, explanation }
      });
    } catch (error) {
      next(error);
    }
  }

  public static async bulkGenerate(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const ownerId = req.user?.id;
      if (!ownerId) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const count = Math.min(20, Math.max(1, Number(req.body.count || 10)));
      const products = await ProductService.bulkGenerateProducts(count, ownerId);

      return res.status(201).json({
        success: true,
        message: `Successfully bulk-generated ${products.length} products using AI`,
        data: { products }
      });
    } catch (error) {
      next(error);
    }
  }
}

