import bcrypt from 'bcryptjs';
import { User } from '../models/User';
import { Product } from '../models/Product';
import { mockProducts } from './mockProducts';
import { AnalyticsService } from '../services/analytics.service';

export const seedDatabase = async () => {
  try {
    // 1. Check if database has users
    const userCount = await User.countDocuments();
    if (userCount > 0) {
      console.log('Database already has users, skipping seed...');
      return;
    }

    console.log('Seeding database with default user profiles...');
    const salt = await bcrypt.genSalt(10);
    const passSuper = await bcrypt.hash('SuperAdmin123!', salt);
    const passManager = await bcrypt.hash('ManagerPass123!', salt);
    const passOfficer = await bcrypt.hash('OfficerPass123!', salt);
    const passViewer = await bcrypt.hash('ViewerPass123!', salt);

    // Create users
    const superAdmin = await User.create({
      firstName: 'Super',
      lastName: 'Admin',
      email: 'super.admin@hedamo.com',
      passwordHash: passSuper,
      role: 'super_admin',
      status: 'active'
    });

    const manager = await User.create({
      firstName: 'Product',
      lastName: 'Manager',
      email: 'product.manager@hedamo.com',
      passwordHash: passManager,
      role: 'product_manager',
      status: 'active'
    });

    const officer = await User.create({
      firstName: 'Compliance',
      lastName: 'Officer',
      email: 'compliance.officer@hedamo.com',
      passwordHash: passOfficer,
      role: 'compliance_officer',
      status: 'active'
    });

    const viewer = await User.create({
      firstName: 'Guest',
      lastName: 'Viewer',
      email: 'viewer@hedamo.com',
      passwordHash: passViewer,
      role: 'viewer',
      status: 'active'
    });

    console.log('Users seeded successfully.');

    // 2. Seed products
    const productCount = await Product.countDocuments();
    if (productCount > 0) {
      console.log('Database already has products, skipping product seed...');
      return;
    }

    console.log('Seeding database with default products...');

    for (const p of mockProducts) {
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

      // Use the fast rule-based scorer during seeding to avoid OpenAI calls on startup
      const aiAnalysis = AnalyticsService.ruleBasedScore(p.name, ingredients, certifications);

      await Product.create({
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
  } catch (error) {
    console.error('Seeding database failed:', error);
  }
};
