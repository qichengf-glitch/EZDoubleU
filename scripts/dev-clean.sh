#!/usr/bin/env bash
set -e

echo "Stopping any process on port 3000..."
lsof -ti :3000 | xargs kill -9 2>/dev/null || true
sleep 1

echo "Clearing .next and webpack cache..."
rm -rf .next
rm -rf node_modules/.cache 2>/dev/null || true

echo "Starting Next.js dev server..."
exec npx next dev --turbopack
