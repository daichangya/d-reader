@echo off
echo 🚀 Building D-Reader Chrome Extension...

REM Clean previous build
echo 🧹 Cleaning previous build...
if exist dist rmdir /s /q dist

REM Install dependencies if needed
if not exist node_modules (
    echo 📦 Installing dependencies...
    npm install
)

REM Build the extension
echo 🔨 Building extension...
npm run build

REM Copy manifest.json to dist
echo 📋 Copying manifest...
copy src\manifest.json dist\

REM Copy icons to dist
echo 🎨 Copying icons...
if not exist dist\icons mkdir dist\icons
copy src\icons\*.svg dist\icons\

echo ✅ Build completed!
echo 📁 Extension files are in the 'dist' directory
echo 🔧 To load in Chrome:
echo    1. Open chrome://extensions/
echo    2. Enable 'Developer mode'
echo    3. Click 'Load unpacked'
echo    4. Select the 'dist' directory
echo.
echo 📝 Note: Icons are in SVG format. Chrome recommends PNG format.
echo    You can convert them using online tools if needed.
pause