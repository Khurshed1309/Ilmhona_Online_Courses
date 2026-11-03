# Production Dockerfile for Ilmhona C++ Educational Platform (Hugging Face Spaces & Docker)
FROM node:20-bookworm-slim

# Install C++ GCC compiler (g++), make, and basic tools
RUN apt-get update && apt-get install -y --no-install-recommends \
    g++ \
    make \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Hugging Face Spaces runs as user ID 1000
RUN useradd -m -u 1000 user 2>/dev/null || true

WORKDIR /app

# Set environment (7860 is default Hugging Face Spaces port)
ENV NODE_ENV=production
ENV PORT=7860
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

# Ensure user 1000 has full read/write permissions for SQLite DB and C++ temp execution
RUN chown -R 1000:1000 /app && chmod -R 777 /app/prisma && chmod -R 777 /tmp

USER 1000

EXPOSE 7860

# Start production server
CMD ["npm", "run", "start"]
