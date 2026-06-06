# Build stage
FROM node:20-alpine AS builder

WORKDIR /usr/src/app

# Copy dependency manifests
COPY package*.json ./

# Install dependencies (ignoring engine constraints if any)
RUN npm ci

# Copy configurations and source files
COPY tsconfig.json postcss.config.mjs next.config.ts next-env.d.ts ./
COPY public/ ./public/
COPY src/ ./src/

# Disable Next.js telemetry during build
ENV NEXT_TELEMETRY_DISABLED=1

# Compile Next.js build bundle
RUN npm run build

# Runner stage
FROM node:20-alpine AS runner

WORKDIR /usr/src/app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Copy dependency manifests
COPY package*.json ./

# Install only production dependencies (Next.js needs them)
RUN npm ci --only=production

# Copy built public files and compilation artifacts
COPY --from=builder /usr/src/app/public ./public
COPY --from=builder /usr/src/app/.next ./.next
COPY --from=builder /usr/src/app/next.config.ts ./

# Expose Next.js default port
EXPOSE 3000

# Start Next.js server
CMD ["npm", "run", "start"]
