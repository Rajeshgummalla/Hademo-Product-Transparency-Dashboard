import { ProductRepository } from '../repositories/product.repository';
import { IProduct } from '../models/Product';
import { AnalyticsService } from './analytics.service';
import { OpenAIService } from './openai.service';
import { AuditLog } from '../models/AuditLog';
import { Types } from 'mongoose';

export class ProductService {
  public static async createProduct(productData: any, ownerId: string): Promise<IProduct> {
    // 1. Calculate Score via OpenAI-powered Analytics Engine
    const aiAnalysis = await AnalyticsService.calculateTransparencyScore(
      productData.name,
      productData.ingredients,
      productData.certifications || []
    );

    // 2. Set default status based on score
    const status = productData.status || (aiAnalysis.score >= 60 ? 'published' : 'needs_attention');

    // 3. Create document in DB
    const product = await ProductRepository.create({
      ...productData,
      score: aiAnalysis.score,
      status,
      aiAnalysis,
      owner: new Types.ObjectId(ownerId)
    });

    // 4. Log Action in Audit
    await AuditLog.create({
      user: new Types.ObjectId(ownerId),
      action: 'PRODUCT_CREATE',
      entity: 'Product',
      entityId: product._id,
      newData: product.toObject()
    });

    return product;
  }

  public static async getProductById(id: string): Promise<IProduct | null> {
    return await ProductRepository.findById(id);
  }

  public static async updateProduct(id: string, updateData: any, userId: string): Promise<IProduct | null> {
    const existing = await ProductRepository.findById(id);
    if (!existing) return null;

    const oldData = existing.toObject();

    // Re-calculate transparency scores via OpenAI if key fields changed
    let aiAnalysis = existing.aiAnalysis;
    if (updateData.name || updateData.ingredients || updateData.certifications) {
      aiAnalysis = await AnalyticsService.calculateTransparencyScore(
        updateData.name || existing.name,
        updateData.ingredients || existing.ingredients,
        updateData.certifications || existing.certifications
      );
      updateData.score = aiAnalysis.score;
      updateData.aiAnalysis = aiAnalysis;
      if (!updateData.status) {
        updateData.status = aiAnalysis.score >= 60 ? 'published' : 'needs_attention';
      }
    }

    const updated = await ProductRepository.update(id, updateData);

    if (updated) {
      // Create Audit Log
      await AuditLog.create({
        user: new Types.ObjectId(userId),
        action: 'PRODUCT_UPDATE',
        entity: 'Product',
        entityId: updated._id,
        oldData,
        newData: updated.toObject()
      });
    }

    return updated;
  }

  public static async deleteProduct(id: string, userId: string): Promise<boolean> {
    const deleted = await ProductRepository.delete(id);
    if (!deleted) return false;

    // Create Audit Log
    await AuditLog.create({
      user: new Types.ObjectId(userId),
      action: 'PRODUCT_DELETE',
      entity: 'Product',
      entityId: deleted._id,
      oldData: deleted.toObject()
    });

    return true;
  }

  public static async getProducts(queryParams: {
    search?: string;
    status?: string;
    category?: string;
    scoreMin?: string;
    scoreMax?: string;
    sortField?: string;
    sortDir?: string;
    page?: string;
    limit?: string;
  }): Promise<{ products: IProduct[]; total: number; pages: number; page: number }> {
    const filter: any = {};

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
    const sort: Record<string, any> = { [sortField]: sortDir };

    // 6. Pagination
    const page = Math.max(1, parseInt(queryParams.page || '1', 10));
    const limit = Math.max(1, parseInt(queryParams.limit || '10', 10));
    const skip = (page - 1) * limit;

    const { products, total } = await ProductRepository.find(filter, sort, skip, limit);
    const pages = Math.ceil(total / limit);

    return { products, total, pages, page };
  }

  public static async getDashboardStats(): Promise<{ totalProducts: number; averageScore: number; attentionCount: number }> {
    const totalProducts = await ProductRepository.count({});
    const attentionCount = await ProductRepository.count({ status: 'needs_attention' });

    const scoreAgg = await ProductRepository.find({}, {}, 0, totalProducts || 1);
    const sum = scoreAgg.products.reduce((acc, p) => acc + p.score, 0);
    const averageScore = totalProducts > 0 ? Math.round(sum / totalProducts) : 0;

    return { totalProducts, averageScore, attentionCount };
  }

  public static async bulkGenerateProducts(count: number, ownerId: string): Promise<IProduct[]> {
    const rawProducts = await OpenAIService.generateBulkProducts(count);
    const createdProducts: IProduct[] = [];

    for (const p of rawProducts) {
      try {
        const aiAnalysis = await AnalyticsService.calculateTransparencyScore(
          p.name,
          p.ingredients,
          p.certifications || []
        );

        const status = aiAnalysis.score >= 60 ? 'published' : 'needs_attention';

        const product = await ProductRepository.create({
          name: p.name,
          category: p.category,
          description: p.description || 'No description provided.',
          ingredients: p.ingredients || [],
          certifications: p.certifications || [],
          score: aiAnalysis.score,
          status,
          aiAnalysis,
          owner: new Types.ObjectId(ownerId)
        });

        await AuditLog.create({
          user: new Types.ObjectId(ownerId),
          action: 'PRODUCT_CREATE',
          entity: 'Product',
          entityId: product._id,
          newData: product.toObject()
        });

        createdProducts.push(product);
      } catch (err: any) {
        console.error(`[ProductService] Failed to create generated product: ${p.name}`, err?.message ?? err);
      }
    }

    return createdProducts;
  }
}
