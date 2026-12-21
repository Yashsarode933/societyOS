FROM node:20-alpine
RUN apk add --no-cache python3 make g++ libc6-compat openssl

WORKDIR /app/apps/api

COPY apps/api/package*.json ./
RUN npm install

COPY packages /app/packages
COPY apps/api ./
RUN mkdir -p logs uploads tmp

# Make "@societyos/types" resolvable (workspace link normally done by npm)
RUN mkdir -p node_modules/@societyos \
 && ln -s /app/packages/types node_modules/@societyos/types

# Build the shared package first, if it has a build script
RUN cd /app/packages/types \
 && if grep -q '"build"' package.json; then npm install && npm run build; fi

# prebuild runs prisma generate, then tsc
RUN npm run build
RUN ls dist

ENV NODE_ENV=production
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/server.js"]
