import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app';
import { User } from '../src/models/User';
import { RefreshToken } from '../src/models/RefreshToken';

const TEST_MONGO_URI = 'mongodb://127.0.0.1:27017/hedamo_test_auth';

beforeAll(async () => {
  // Override environment MONGODB_URI for testing
  process.env.MONGODB_URI = TEST_MONGO_URI;
  await mongoose.connect(TEST_MONGO_URI);
});

afterAll(async () => {
  if (mongoose.connection.db) {
    await mongoose.connection.db.dropDatabase();
  }
  await mongoose.disconnect();
});

beforeEach(async () => {
  await User.deleteMany({});
  await RefreshToken.deleteMany({});
});

describe('Authentication API Endpoints', () => {
  const registerPayload = {
    firstName: 'Test',
    lastName: 'User',
    email: 'test@hedamo.com',
    password: 'Password123!',
    role: 'product_manager'
  };

  it('should register a new user successfully', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(registerPayload);

    expect(res.statusCode).toEqual(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.email).toEqual(registerPayload.email);
    expect(res.body.data.role).toEqual(registerPayload.role);
    expect(res.body.data.id).toBeDefined();
  });

  it('should not register user with an existing email', async () => {
    await request(app).post('/api/auth/register').send(registerPayload);
    const res = await request(app).post('/api/auth/register').send(registerPayload);

    expect(res.statusCode).toEqual(400);
    expect(res.body.success).toBe(false);
  });

  it('should login an active user and return access token & set refresh cookie', async () => {
    // 1. Register user
    await request(app).post('/api/auth/register').send(registerPayload);

    // 2. Login
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: registerPayload.email,
        password: registerPayload.password
      });

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.user.email).toEqual(registerPayload.email);

    // Verify cookie contains refresh token
    const cookieHeader = res.headers['set-cookie']?.[0] || '';
    expect(cookieHeader).toContain('refreshToken');
  });

  it('should fail login with invalid password', async () => {
    await request(app).post('/api/auth/register').send(registerPayload);

    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: registerPayload.email,
        password: 'WrongPassword'
      });

    expect(res.statusCode).toEqual(401);
    expect(res.body.success).toBe(false);
  });

  it('should refresh access token using cookies', async () => {
    await request(app).post('/api/auth/register').send(registerPayload);
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: registerPayload.email,
        password: registerPayload.password
      });

    const cookie = loginRes.headers['set-cookie']?.[0].split(';')[0] || '';

    const refreshRes = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', [cookie]);

    expect(refreshRes.statusCode).toEqual(200);
    expect(refreshRes.body.success).toBe(true);
    expect(refreshRes.body.data.accessToken).toBeDefined();
  });

  it('should log out successfully and clear refresh cookie', async () => {
    await request(app).post('/api/auth/register').send(registerPayload);
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: registerPayload.email,
        password: registerPayload.password
      });

    const cookie = loginRes.headers['set-cookie']?.[0].split(';')[0] || '';

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', [cookie]);

    expect(logoutRes.statusCode).toEqual(200);
    expect(logoutRes.body.success).toBe(true);

    const checkRefreshRes = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', [cookie]);

    expect(checkRefreshRes.statusCode).toEqual(403);
  });
});
