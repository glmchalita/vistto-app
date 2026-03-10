#!/bin/sh
set -e

echo "Running database migrations..."
npx prisma db push --schema=./packages/db/schema.prisma --accept-data-loss

echo "Starting Vistto API..."
exec node dist/server.js
