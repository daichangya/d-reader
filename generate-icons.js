// Icon generator script
const fs = require('fs');
const path = require('path');

// Simple SVG to PNG conversion using canvas (requires canvas package)
// For now, we'll create placeholder PNG files

const sizes = [16, 32, 48, 128];

// Create a simple base64 encoded PNG (1x1 transparent pixel)
const transparentPixel = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

sizes.forEach(size => {
  // Create a simple colored square as placeholder
  const canvas = `
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#667eea;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#764ba2;stop-opacity:1" />
        </linearGradient>
      </defs>
      
      <circle cx="${size/2}" cy="${size/2}" r="${size/2 - 2}" fill="url(#gradient)" stroke="#fff" stroke-width="2"/>
      
      <rect x="${size*0.2}" y="${size*0.25}" width="${size*0.6}" height="${size*0.5}" rx="${size*0.05}" fill="#fff" opacity="0.9"/>
      
      <rect x="${size*0.25}" y="${size*0.3}" width="${size*0.5}" height="${size*0.4}" rx="${size*0.02}" fill="none" stroke="#667eea" stroke-width="${Math.max(1, size/32)}"/>
      
      <line x1="${size*0.3}" y1="${size*0.4}" x2="${size*0.7}" y2="${size*0.4}" stroke="#667eea" stroke-width="${Math.max(1, size/32)}" stroke-linecap="round"/>
      <line x1="${size*0.3}" y1="${size*0.45}" x2="${size*0.65}" y2="${size*0.45}" stroke="#667eea" stroke-width="${Math.max(1, size/32)}" stroke-linecap="round"/>
      <line x1="${size*0.3}" y1="${size*0.5}" x2="${size*0.6}" y2="${size*0.5}" stroke="#667eea" stroke-width="${Math.max(1, size/32)}" stroke-linecap="round"/>
      
      <circle cx="${size*0.4}" cy="${size*0.7}" r="${size*0.08}" fill="none" stroke="#fff" stroke-width="${Math.max(1, size/32)}"/>
      <circle cx="${size*0.6}" cy="${size*0.7}" r="${size*0.08}" fill="none" stroke="#fff" stroke-width="${Math.max(1, size/32)}"/>
      <line x1="${size*0.48}" y1="${size*0.7}" x2="${size*0.52}" y2="${size*0.7}" stroke="#fff" stroke-width="${Math.max(1, size/32)}" stroke-linecap="round"/>
    </svg>
  `;
  
  fs.writeFileSync(path.join(__dirname, 'src', 'icons', `icon${size}.svg`), canvas);
});

console.log('Icons generated successfully!');
console.log('Note: You may need to convert SVG files to PNG format for Chrome extension compatibility.');
console.log('You can use online converters or tools like Inkscape to convert SVG to PNG.');
