import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import swaggerUi from 'swagger-ui-express';
import { swaggerDocument } from './config/swagger';
import { env } from './config/env';
import { errorHandler } from './middleware/error.middleware';
import authRoutes from './routes/auth.routes';
import productRoutes from './routes/product.routes';
import analyticsRoutes from './routes/analytics.routes';

const app = express();

// 1. Helmet Security Headers
app.use(helmet());

// 2. CORS setup
app.use(cors({
  origin: [env.CLIENT_URL, 'http://localhost:3000', 'http://localhost:3001'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// 3. Request parsers & limiting payload size
app.use(express.json({ limit: '10kb' }));

// 4. Custom Cookie Parser Middleware (Zero-dependency inline implementation)
app.use((req: any, res, next) => {
  const cookies: Record<string, string> = {};
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    cookieHeader.split(';').forEach((cookie: string) => {
      const [name, ...rest] = cookie.split('=');
      if (name) {
        const value = rest.join('=');
        try {
          cookies[name.trim()] = decodeURIComponent(value);
        } catch {
          cookies[name.trim()] = value;
        }
      }
    });
  }
  req.cookies = cookies;
  next();
});

// 5. Mongo Injection Prevention
app.use(mongoSanitize());

// 6. Rate Limiting
const rateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // Limit each IP to 200 requests per 15 minutes
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again after 15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false
});
app.use('/api/', rateLimiter);

// 7. Swagger Documentation Endpoint
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// 8. Register Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/analytics', analyticsRoutes);

// 9. Root health check
app.get('/health', (req, res) => {
  res.status(200).json({ success: true, status: 'healthy', env: env.NODE_ENV });
});

// 10. Global Error Handler
app.use(errorHandler);

export default app;
