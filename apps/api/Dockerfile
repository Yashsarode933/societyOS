FROM node:20-alpine
RUN apk add --no-cache python3 make g++ libc6-compat openssl

# Mirror the repo layout so "../../packages/..." resolves
WORKDIR /app/apps/api

# Install API dependencies (cached unless package files change)
COPY apps/api/package*.json ./
RUN npm install

# Shared packages + API source
COPY packages /app/packages
COPY apps/api ./

# prebuild runs prisma generate, then tsc
RUN npm run build
RUN ls dist

ENV NODE_ENV=production
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/server.js"]
