"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedDatabase = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const User_1 = require("../models/User");
const Product_1 = require("../models/Product");
const mockProducts_1 = require("./mockProducts");
const analytics_service_1 = require("../services/analytics.service");
const seedDatabase = async () => {
    try {
        // 1. Check if database has users
        const userCount = await User_1.User.countDocuments();
        if (userCount > 0) {
            console.log('Database already has users, skipping seed...');
            return;
        }
        console.log('Seeding database with default user profiles...');
        const salt = await bcryptjs_1.default.genSalt(10);
        const passSuper = await bcryptjs_1.default.hash('SuperAdmin123!', salt);
        const passManager = await bcryptjs_1.default.hash('ManagerPass123!', salt);
        const passOfficer = await bcryptjs_1.default.hash('OfficerPass123!', salt);
        const passViewer = await bcryptjs_1.default.hash('ViewerPass123!', salt);
        // Create users
        const superAdmin = await User_1.User.create({
            firstName: 'Super',
            lastName: 'Admin',
            email: 'super.admin@hedamo.com',
            passwordHash: passSuper,
            role: 'super_admin',
            status: 'active'
        });
        const manager = await User_1.User.create({
            firstName: 'Product',
            lastName: 'Manager',
            email: 'product.manager@hedamo.com',
            passwordHash: passManager,
            role: 'product_manager',
            status: 'active'
        });
        const officer = await User_1.User.create({
            firstName: 'Compliance',
            lastName: 'Officer',
            email: 'compliance.officer@hedamo.com',
            passwordHash: passOfficer,
            role: 'compliance_officer',
            status: 'active'
        });
        const viewer = await User_1.User.create({
            firstName: 'Guest',
            lastName: 'Viewer',
            email: 'viewer@hedamo.com',
            passwordHash: passViewer,
            role: 'viewer',
            status: 'active'
        });
        console.log('Users seeded successfully.');
        // 2. Seed products
        const productCount = await Product_1.Product.countDocuments();
        if (productCount > 0) {
            console.log('Database already has products, skipping product seed...');
            return;
        }
        console.log('Seeding database with default products...');
        for (const p of mockProducts_1.mockProducts) {
            // Map mock products into database model schemas
            const certifications = (p.aiAnalysis.certifications || []).map(c => ({
                type: c.type,
                id: c.id,
                issuer: c.issuer
            }));
            // Set ingredients as mock array
            const ingredients = [
                { name: 'Organic Green Tea Leaves', percentage: 70, sourcing: 'Local Cooperative' },
                { name: 'Organic Herbal Roots', percentage: 25, sourcing: 'Fair Trade Certified Farm' },
                { name: 'Natural Flavouring', percentage: 5, sourcing: 'Imported Extract' }
            ];
            // Calculate initial analysis report
            const aiAnalysis = analytics_service_1.AnalyticsService.calculateTransparencyScore(p.name, ingredients, certifications);
            await Product_1.Product.create({
                name: p.name,
                category: p.category,
                description: p.description || 'No description provided.',
                ingredients,
                certifications,
                score: aiAnalysis.score,
                status: p.status,
                aiAnalysis,
                owner: manager._id
            });
        }
        console.log('Products seeded successfully.');
    }
    catch (error) {
        console.error('Seeding database failed:', error);
    }
};
exports.seedDatabase = seedDatabase;
//# sourceMappingURL=seeder.js.map