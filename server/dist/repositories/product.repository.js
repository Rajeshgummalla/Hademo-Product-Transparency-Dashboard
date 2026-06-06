"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductRepository = void 0;
const Product_1 = require("../models/Product");
class ProductRepository {
    static async create(productData) {
        const product = new Product_1.Product(productData);
        return await product.save();
    }
    static async findById(id) {
        return await Product_1.Product.findById(id).populate('owner', 'firstName lastName email role');
    }
    static async find(filter, sort, skip, limit) {
        const [products, total] = await Promise.all([
            Product_1.Product.find(filter)
                .sort(sort)
                .skip(skip)
                .limit(limit)
                .populate('owner', 'firstName lastName email role')
                .lean(),
            Product_1.Product.countDocuments(filter)
        ]);
        return { products: products, total };
    }
    static async update(id, updateData) {
        return await Product_1.Product.findByIdAndUpdate(id, updateData, { new: true }).populate('owner', 'firstName lastName email role');
    }
    static async delete(id) {
        return await Product_1.Product.findByIdAndDelete(id);
    }
    static async count(filter = {}) {
        return await Product_1.Product.countDocuments(filter);
    }
}
exports.ProductRepository = ProductRepository;
//# sourceMappingURL=product.repository.js.map