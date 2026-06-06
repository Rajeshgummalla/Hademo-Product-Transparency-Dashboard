# Hedamo Platform - Production Readiness & Deployment Guide

This document describes the enterprise architecture, deployment strategies, monitoring guidelines, and data maintenance policies designed for the Hedamo Product Transparency dashboard.

---

## 1. Directory Structure

The backend refactoring achieves a modular, clean, repository-service-controller pattern:

```
server/
├── src/
│   ├── config/             # Environment, Database, and Swagger/OpenAPI setup
│   │   ├── db.ts
│   │   ├── env.ts
│   │   └── swagger.ts
│   ├── controllers/        # REST route controllers (express request/response)
│   │   ├── auth.controller.ts
│   │   ├── product.controller.ts
│   │   └── analytics.controller.ts
│   ├── services/           # Business logic & AI Score calculations
│   │   ├── product.service.ts
│   │   ├── analytics.service.ts
│   │   └── certification.service.ts
│   ├── repositories/       # Database query abstraction layer
│   │   └── product.repository.ts
│   ├── middleware/         # Security headers, JWT, rate limiters & role gates
│   │   ├── auth.middleware.ts
│   │   ├── error.middleware.ts
│   │   ├── role.middleware.ts
│   │   └── validation.middleware.ts
│   ├── validators/         # Request body validation (Zod schemas)
│   │   ├── auth.validator.ts
│   │   └── product.validator.ts
│   ├── models/             # Mongoose schemas & TypeScript type interfaces
│   │   ├── User.ts
│   │   ├── Product.ts
│   │   ├── AuditLog.ts
│   │   └── RefreshToken.ts
│   ├── routes/             # Express routing mapping
│   │   ├── auth.routes.ts
│   │   ├── product.routes.ts
│   │   └── analytics.routes.ts
│   ├── seed/               # Default database profiles (seeder.ts)
│   ├── app.ts              # App configurations and middleware binding
│   └── server.ts           # DB connection & listener boot
└── tests/                  # Integration test suites (Jest/Supertest)
```

---

## 2. API Contracts & Swagger Spec

The API is fully documented using OpenAPI v3 standards and exposed locally via `/api-docs`.

### Authentication Endpoints

* **POST `/api/auth/register`**: Registers a new user account.
* **POST `/api/auth/login`**: Authenticates user credentials, sets HTTPOnly refresh token cookie, and returns a JSON access token.
* **POST `/api/auth/logout`**: Clears authentication cookies and deletes refresh token from DB.
* **POST `/api/auth/refresh`**: Generates a new short-lived access token using the HTTPOnly refresh cookie.
* **POST `/api/auth/forgot-password`**: Generates a simulated recovery JWT token.
* **POST `/api/auth/reset-password`**: Replaces user password with a hashed copy using a recovery token.
* **POST `/api/auth/change-password`** *(Protected)*: Updates active user password.

### Product & Analytics Endpoints

* **GET `/api/products`** *(Protected)*: Fetches paginated products with searching, sorting, and category/status/score range filters.
* **GET `/api/products/stats`** *(Protected)*: Returns aggregate dashboard stats (Total, Average Score, Needs Attention count).
* **GET `/api/products/:id`** *(Protected)*: Fetches details for a single product.
* **POST `/api/products`** *(Protected - Manager/Admin)*: Validates and creates a product formula, running it through the AI score calculator.
* **PUT `/api/products/:id`** *(Protected - Manager/Admin/Officer)*: Updates and recalculates the transparency score.
* **DELETE `/api/products/:id`** *(Protected - Admin Only)*: Deletes a product catalog entry.
* **GET `/api/analytics/:id`** *(Protected)*: Retrieves detailed AI compliance flags and suggestions.
* **POST `/api/analytics/:id/recalculate`** *(Protected - Manager/Admin/Officer)*: Forces a recalculation of the transparency score.

---

## 3. Production Strategies

### A. Error Handling Strategy
- Catch all async errors via controller try/catch wrappers or routing frameworks.
- Pipe uncaught exceptions to the global `errorHandler` middleware.
- Never output stack traces in production (NODE_ENV === 'production').
- Sanitize output: Return standardized API responses: `{ success: false, message: "Standardized error message" }`.

### B. Logging Strategy
- Use the **Winston** logging library configured in `middleware/error.middleware.ts`.
- Log levels: `error`, `warn`, `info`, `http`, `debug`.
- Stream logs to `stdout`/`stderr` for Docker/Kubernetes aggregation.
- In production cloud platforms, configure Winston to output JSON for seamless parsing by Logstash, Datadog, or AWS CloudWatch.

### C. Monitoring Recommendations
- **Liveness & Readiness Probes**: Hook the `/health` endpoint into orchestration platforms (Kubernetes/ECS) to automate container restarts.
- **Application Metrics (APM)**: Instrument the server with Prometheus metrics (`express-prom-bundle`) or Datadog APM to track response latency (p95/p99), request rate, and error percentages.
- **Database Profiling**: Utilize MongoDB Atlas Profiler to detect slow queries (exceeding 100ms) and establish indexes accordingly.

### D. Backup Strategy
- **MongoDB Backups**:
  - For standalone environments, schedule a nightly cron job running `mongodump` to backup schemas, compressing and uploading them to secure object storage (e.g. AWS S3 with KMS encryption).
  - For cloud enterprise setups, use MongoDB Atlas Continuous Backups with point-in-time recovery (PITR).
- **Retention Policy**: Maintain daily backups for 7 days, weekly backups for 4 weeks, and monthly backups for 1 year.

### E. Deployment Strategy
- **Containerization**: Deploy using the multi-stage `Dockerfile` and `docker-compose.yml` specs, ensuring image sizes remain minimal and secure by avoiding build dependencies in runtime containers.
- **Zero-Downtime Releases**: Implement rolling updates in production clusters. Start new containers, verify their health via `/health` readiness checks, and only then route traffic, avoiding deployment gaps.
- **HTTPS & TLS**: Terminate TLS at the load balancer (ALB / Nginx / Cloudflare) and secure traffic using TLS 1.3.

---

## 4. Database Optimization & Indexes

To ensure fast queries on large datasets, MongoDB indexes are defined on frequently filtered/sorted fields:

1. **Text Index**: Configured on `name`, `description`, and `category` in the Product schema for quick keyword searching.
   - `ProductSchema.index({ name: 'text', description: 'text', category: 'text' })`
2. **Compound Index**: Configured on `status` and `score` for analytics categorization query performance.
3. **Unique Index**: On User `email` to guarantee account uniqueness.
4. **TTL Index**: Configured on the RefreshToken `expiresAt` field to automatically clean up expired refresh tokens from the database.
   - `RefreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })`
