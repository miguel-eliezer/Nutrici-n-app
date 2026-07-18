const fs = require('fs');
const html = fs.readFileSync('public/Plan nutricional.html', 'utf8');

// Find page 13 SVG
const pg13Start = html.indexOf('aria-label="Page 13"');
const svgStart = html.indexOf('data:image/svg+xml,', pg13Start);
const svgDataStart = svgStart + 'data:image/svg+xml,'.length;
let svgDataEnd = svgDataStart;
while (svgDataEnd < html.length && html[svgDataEnd] !== '"') svgDataEnd++;
const decoded = decodeURIComponent(html.substring(svgDataStart, svgDataEnd));

// Show all CSS classes
const styleMatch = decoded.match(/<style>([\s\S]*?)<\/style>/);
if (styleMatch) {
  console.log('=== CSS CLASSES ===');
  console.log(styleMatch[1]);
}

// Find ALL paths with their class and approximate position
const paths = [...decoded.matchAll(/<path[^>]*?(?:class='([^']*)')[^>]*?(?:d='([^']{0,60})[^']*')[^>]*\/>/g)];
console.log('\n=== ALL CLASSIFIED PATHS ===');
paths.forEach((m, i) => {
  const cls = m[1];
  const dStart = m[2];
  console.log(`Path ${i}: class=${cls} d=${dStart}...`);
});

// Also find paths where class comes after d
const paths2 = [...decoded.matchAll(/<path[^>]*?(?:d='([^']{0,60})[^']*')[^>]*?(?:class='([^']*)')[^>]*\/>/g)];
console.log('\n=== PATHS (d before class) ===');
paths2.forEach((m, i) => {
  const dStart = m[1];
  const cls = m[2];
  console.log(`Path ${i}: class=${cls} d=${dStart}...`);
});

// Find any rect elements
const rects = decoded.match(/<rect[^>]*\/>/g);
if (rects) {
  console.log('\n=== RECT ELEMENTS ===');
  rects.forEach(r => console.log(r.substring(0, 150)));
}

// Find the AZÚCAR label position
const azucarMatch = decoded.match(/AZ[UÚ]CAR/);
if (azucarMatch) {
  const before = decoded.lastIndexOf('<', azucarMatch.index);
  const after = decoded.indexOf('>', azucarMatch.index) + 1;
  console.log('\n=== AZÚCAR text element ===');
  console.log(decoded.substring(before, after));
}
