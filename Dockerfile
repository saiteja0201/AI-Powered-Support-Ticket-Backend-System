# Base Node.js image
FROM node:20-alpine AS base

# Install openssl and other prisma dependencies
RUN apk add --no-cache openssl libc6-compat

WORKDIR /usr/src/app

# Install dependencies first for caching
COPY package.json ./
RUN npm install

# Copy source code and Prisma configuration
COPY tsconfig.json ./
COPY prisma ./prisma/
COPY src ./src/

# Generate Prisma Client
RUN npx prisma generate

# Build TypeScript
RUN npm run build

# Prune dev dependencies (optional but clean)
# RUN npm prune --production

# Expose port
EXPOSE 5000

# Set default env variables
ENV PORT=5000
ENV NODE_ENV=production

# Start script
CMD ["sh", "-c", "npx prisma db push && npm run start"]
