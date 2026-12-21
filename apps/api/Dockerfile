# Stage 1: install all dependencies (dev included, needed for build + prisma CLI)
FROM node:20-alpine AS deps
WORKDIR /app
RUN apk add --no-cache python3 make g++ libc6-compat openssl
COPY package*.json ./
COPY prisma ./prisma
RUN npm install

# Stage 2: build (prebuild runs prisma generate)
FROM node:20-alpine AS builder
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# Stage 3: runner
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN apk add --no-cache libc6-compat openssl
RUN addgroup -g 1001 -S nodejs && adduser -S appuser -u 1001 -G nodejs

# node_modules comes from the BUILDER so it includes the generated Prisma client
COPY --from=builder --chown=appuser:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=appuser:nodejs /app/dist ./dist
COPY --from=builder --chown=appuser:nodejs /app/prisma ./prisma
COPY --from=builder --chown=appuser:nodejs /app/package*.json ./

RUN mkdir -p /app/logs && chown -R appuser:nodejs /app/logs
USER appuser

# Apply migrations, then start. Render injects PORT.
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/server.js"]
