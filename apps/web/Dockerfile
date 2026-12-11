# Stage 1: Install dependencies
FROM node:20-alpine AS deps
WORKDIR /app

# Install build dependencies
RUN apk add --no-cache python3 make g++ libc6-compat

COPY package*.json ./
COPY apps/web/package*.json ./
COPY apps/web/next.config.ts ./
COPY apps/web/tsconfig.json ./
COPY apps/web/postcss.config.mjs ./
COPY apps/web/tailwind.config.ts ./

RUN npm ci

# Stage 2: Build
FROM node:20-alpine AS builder
WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=deps /app/node_modules ./node_modules
COPY apps/web ./apps/web
COPY apps/web/.next ./.next
COPY package*.json ./

RUN cd apps/web && npm run build

# Stage 3: Production runner
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nextjs -u 1001

# Copy built artifacts
COPY --from=builder /app/apps/web/.next/standalone ./
COPY --from=builder /app/apps/web/.next/static ./.next/static
COPY --from=builder /app/apps/web/public ./public
COPY --from=deps /app/node_modules ./node_modules

# Set proper ownership
USER nextjs

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/api/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1); })"

# Next.js collects telemetry data about the build. We want to disable that.
# More info here: https://nextjs.org/telemetry
CMD ["node", "server.js"]
