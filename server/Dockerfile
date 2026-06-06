# Use official lightweight Node.js 20 image
FROM node:20-alpine AS builder

WORKDIR /usr/src/app

# Copy dependency manifests
COPY package*.json ./

# Install development dependencies for building TypeScript
RUN npm ci

# Copy configuration and source files
COPY tsconfig.json ./
COPY src/ ./src/

# Compile TypeScript to JavaScript
RUN npm run build

# Production image stage
FROM node:20-alpine AS runner

WORKDIR /usr/src/app

# Copy production manifests
COPY package*.json ./

# Install only production dependencies
RUN npm ci --only=production

# Copy compiled build output from the builder stage
COPY --from=builder /usr/src/app/dist ./dist

# Expose default port
EXPOSE 5000

ENV NODE_ENV=production

# Start the Node.js application
CMD ["node", "dist/server.js"]
