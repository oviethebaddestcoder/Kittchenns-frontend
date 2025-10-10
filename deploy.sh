#!/bin/bash
APP_DIR=~/kittchens-frontend

echo "🚀 Deploying latest version of kittchens-frontend..."

cd $APP_DIR
git fetch origin main
git reset --hard origin/main

echo "📦 Installing dependencies..."
npm install --production

echo "🏗️ Rebuilding app..."
npm run build

echo "♻️ Restarting app..."
pm2 restart kittchens-frontend

echo "✅ Deployment complete!"
