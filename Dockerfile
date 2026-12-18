# Production Dockerfile for Ilmhona
FROM node:22-bookworm-slim

# The C++ runner uses its bundled WASI compiler; no native build tools at runtime.
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Default environment (Render will inject real DATABASE_URL at runtime)
ENV NODE_ENV=production
ENV PORT=3000
ENV DATABASE_URL="postgresql://placeholder:placeholder@localhost:5432/neondb"
ENV DATABASE_URL_UNPOOLED="postgresql://placeholder:placeholder@localhost:5432/neondb"

# Copy dependencies
COPY package*.json ./
COPY prisma ./prisma/

# Install dependencies and generate Prisma client
RUN npm ci --include=dev && npx prisma generate

# Copy source files
COPY . .

# Build Next.js
RUN npm run build

# Keep the application image read-only to its unprivileged runtime user.
RUN mkdir -p /app/.next/cache && chown node:node /app/.next/cache
USER node

EXPOSE 3000

# Start production server
CMD ["npm", "run", "start:production"]
