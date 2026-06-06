import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app';
import { User } from '../src/models/User';
import { Product } from '../src/models/Product';
import { AuditLog } from '../src/models/AuditLog';

const TEST_MONGO_URI = 'mongodb://127.0.0.1:27017/hedamo_test_products';

let adminToken: string;
let managerToken: string;
let viewerToken: string;

beforeAll(async () => {
  process.env.MONGODB_URI = TEST_MONGO_URI;
  await mongoose.connect(TEST_MONGO_URI);

  // Clear DB
  await User.deleteMany({});
  await Product.deleteMany({});
  await AuditLog.deleteMany({});

  // Create test user profiles
  const adminRes = await request(app).post('/api/auth/register').send({
    firstName: 'Super',
    lastName: 'Admin',
    email: 'admin@test.com',
    password: 'Password123!',
    role: 'super_admin'
  });
  
  const managerRes = await request(app).post('/api/auth/register').send({
    firstName: 'Product',
    lastName: 'Manager',
    email: 'manager@test.com',
    password: 'Password123!',
    role: 'product_manager'
  });

  const viewerRes = await request(app).post('/api/auth/register').send({
    firstName: 'Guest',
    lastName: 'Viewer',
    email: 'viewer@test.com',
    password: 'Password123!',
    role: 'viewer'
  });

  // Log in to retrieve JWT access tokens
  const loginAdmin = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'Password123!' });
  adminToken = loginAdmin.body.data.accessToken;

  const loginManager = await request(app).post('/api/auth/login').send({ email: 'manager@test.com', password: 'Password123!' });
  managerToken = loginManager.body.data.accessToken;

  const loginViewer = await request(app).post('/api/auth/login').send({ email: 'viewer@test.com', password: 'Password123!' });
  viewerToken = loginViewer.body.data.accessToken;
});

afterAll(async () => {
  if (mongoose.connection.db) {
    await mongoose.connection.db.dropDatabase();
  }
  await mongoose.disconnect();
});

describe('Product & Analytics API Integration with RBAC & Audit Log', () => {
  const sampleProduct = {
    name: 'Organic Fruit Blend',
    category: 'Beverages',
    description: '100% natural fruit blend with organic certifications.',
    ingredients: [
      { name: 'Organic Strawberry', percentage: 60, sourcing: 'Local Cooperative' },
      { name: 'Organic Banana', percentage: 35, sourcing: 'Fair Trade Cooperative' },
      { name: 'Organic Apple Fiber', percentage: 5, sourcing: 'Imported Extract' }
    ],
    certifications: [
      { type: 'organic', id: 'CERT-1234a', issuer: 'USDA Organic' }
    ]
  };

  let createdProductId: string;

  it('should prevent Viewers from creating products', async () => {
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send(sampleProduct);

    expect(res.statusCode).toEqual(403);
    expect(res.body.success).toBe(false);
  });

  it('should allow Product Managers to create a product and verify score logic + audit log', async () => {
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${managerToken}`)
      .send(sampleProduct);

    expect(res.statusCode).toEqual(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.product._id).toBeDefined();
    expect(res.body.data.product.score).toBeGreaterThanOrEqual(90); // 100% ingredients and verified organic
    expect(res.body.data.product.aiAnalysis.flags.length).toBe(0);

    createdProductId = res.body.data.product._id;

    // Verify Audit Log entry exists
    const logs = await AuditLog.find({ action: 'PRODUCT_CREATE' });
    expect(logs.length).toBe(1);
    expect(logs[0].entityId.toString()).toEqual(createdProductId);
  });

  it('should allow fetching products with filters & pagination', async () => {
    const res = await request(app)
      .get('/api/products')
      .set('Authorization', `Bearer ${viewerToken}`)
      .query({ search: 'Fruit', page: 1, limit: 10 });

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.products.length).toBeGreaterThan(0);
    expect(res.body.data.total).toBe(1);
  });

  it('should restrict product deletion to Super Admins', async () => {
    // 1. Try delete as Manager (forbidden)
    const deleteManager = await request(app)
      .delete(`/api/products/${createdProductId}`)
      .set('Authorization', `Bearer ${managerToken}`);
    
    expect(deleteManager.statusCode).toEqual(403);

    // 2. Try delete as Super Admin (success)
    const deleteAdmin = await request(app)
      .delete(`/api/products/${createdProductId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    
    expect(deleteAdmin.statusCode).toEqual(200);

    // Verify audit log has PRODUCT_DELETE
    const deleteLog = await AuditLog.findOne({ action: 'PRODUCT_DELETE' });
    expect(deleteLog).toBeDefined();
  });
});
