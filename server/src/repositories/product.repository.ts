import { Product, IProduct } from '../models/Product';
import { FilterQuery } from 'mongoose';

export class ProductRepository {
  public static async create(productData: Partial<IProduct>): Promise<IProduct> {
    const product = new Product(productData);
    return await product.save();
  }

  public static async findById(id: string): Promise<IProduct | null> {
    return await Product.findById(id).populate('owner', 'firstName lastName email role');
  }

  public static async find(
    filter: FilterQuery<IProduct>,
    sort: Record<string, any>,
    skip: number,
    limit: number
  ): Promise<{ products: IProduct[]; total: number }> {
    const [products, total] = await Promise.all([
      Product.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .populate('owner', 'firstName lastName email role')
        .lean(),
      Product.countDocuments(filter)
    ]);
    return { products: products as unknown as IProduct[], total };
  }

  public static async update(id: string, updateData: Partial<IProduct>): Promise<IProduct | null> {
    return await Product.findByIdAndUpdate(id, updateData, { new: true }).populate('owner', 'firstName lastName email role');
  }

  public static async delete(id: string): Promise<IProduct | null> {
    return await Product.findByIdAndDelete(id);
  }

  public static async count(filter: FilterQuery<IProduct> = {}): Promise<number> {
    return await Product.countDocuments(filter);
  }
}
