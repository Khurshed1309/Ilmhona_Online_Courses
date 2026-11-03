# Production Dockerfile for Ilmhona C++ Educational Platform
FROM node:20-bookworm-slim

# Install C++ GCC compiler (g++), make, and basic tools
RUN apt-get update && apt-get install -y --no-install-recommends \
    g++ \
    make \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Default environment (Render will inject real DATABASE_URL at runtime)
ENV NODE_ENV=production
ENV PORT=3000
ENV CPP_COMPILER_PATH=g++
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

EXPOSE 3000

# Start production server
CMD ["npm", "run", "start"]
