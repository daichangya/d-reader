#!/bin/bash

echo "🚀 Building D-Reader Chrome Extension..."

# Clean previous build
echo "🧹 Cleaning previous build..."
rm -rf dist/

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Build the extension
echo "🔨 Building extension..."
npm run build

# Copy manifest.json to dist
echo "📋 Copying manifest..."
cp src/manifest.json dist/

# Copy icons to dist
echo "🎨 Copying icons..."
mkdir -p dist/icons
cp src/icons/*.svg dist/icons/

# Convert SVG icons to PNG (placeholder - you'll need to do this manually or with a tool)
echo "⚠️  Note: You need to convert SVG icons to PNG format for Chrome extension compatibility"
echo "   You can use online converters or tools like Inkscape"

echo "✅ Build completed!"
echo "📁 Extension files are in the 'dist' directory"
echo "🔧 To load in Chrome:"
echo "   1. Open chrome://extensions/"
echo "   2. Enable 'Developer mode'"
echo "   3. Click 'Load unpacked'"
echo "   4. Select the 'dist' directory"
