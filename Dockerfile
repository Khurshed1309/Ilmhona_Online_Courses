# Production Dockerfile for Ilmhona C++ Educational Platform
FROM node:20-bookworm-slim

# Install C++ GCC compiler (g++), make, and basic tools
RUN apt-get update && apt-get install -y --no-install-recommends \
    g++ \
    make \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Set environment
ENV NODE_ENV=production
ENV PORT=3000
ENV CPP_COMPILER_PATH=g++

# Copy dependencies
COPY package*.json ./
COPY prisma ./prisma/

# Install dependencies and generate Prisma client
RUN npm ci --include=dev && npx prisma generate

# Copy source files
COPY . .

# Build Next.js
RUN npm run build

# Volume for SQLite database persistence
VOLUME ["/app/prisma"]

EXPOSE 3000

# Start production server
CMD ["npm", "run", "start"]

