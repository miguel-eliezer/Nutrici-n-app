const fs = require("fs");
const sharp = require("sharp");
const path = require("path");

const outputDir = "public/plan-assets";
if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

const html = fs.readFileSync("Plan nutricional.html", "utf-8");

const regex = /src="data:image\/svg\+xml,(.*?)"/g;
const matches = [];
let m;
while ((m = regex.exec(html)) !== null) {
  matches.push(m[1]);
}

console.log("Found", matches.length, "SVGs");

const results = [];
for (let i = 0; i < matches.length; i++) {
  try {
    const svg = decodeURIComponent(matches[i]);
    const svgPath = path.join(outputDir, "page_" + (i + 1) + ".svg");
    fs.writeFileSync(svgPath, svg);
    results.push({ index: i + 1, svg, svgPath });
  } catch (e) {
    console.log("Page", i + 1, "extract error:", e.message);
  }
}

console.log("Extracted", results.length, "SVGs, converting to PNG...");

(async () => {
  for (const r of results) {
    try {
      const pngPath = path.join(outputDir, "page_" + r.index + ".png");
      await sharp(Buffer.from(r.svg)).png().toFile(pngPath);
      console.log("Page", r.index, ":", fs.statSync(pngPath).size, "bytes");
    } catch (e) {
      console.log("Page", r.index, "error:", e.message.substring(0, 80));
    }
  }
  console.log("Done!");
})();
