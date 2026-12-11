#!/bin/bash
# Production deployment script for Render
# This script runs during the build phase to ensure the database is up-to-date

set -e

echo "🚀 Starting production deployment..."

# Check required environment variables
if [ -z "$DATABASE_URL" ]; then
  echo "❌ DATABASE_URL is required"
  exit 1
fi

if [ -z "$REDIS_URL" ]; then
  echo "❌ REDIS_URL is required"
  exit 1
fi

# Generate Prisma client
echo "🔧 Generating Prisma client..."
npx prisma generate

# Run database migrations
echo "📦 Running database migrations..."
npx prisma migrate deploy

# Seed database if needed (only on first deployment)
# Uncomment the following line if you want to seed on every deploy:
# npx prisma db seed

echo "✅ Database ready!"
echo "🎉 Deployment complete!"
