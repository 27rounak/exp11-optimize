// Build script: minifies CSS, JS and HTML, and adds a hash to file names
// so the browser can cache them for a long time.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const esbuild = require("esbuild");

const SRC = "src";
const DIST = "dist";

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, "assets"), { recursive: true });

function hashedName(file, content) {
  const hash = crypto.createHash("md5").update(content).digest("hex").slice(0, 8);
  const ext = path.extname(file);
  return `${path.basename(file, ext)}.${hash}${ext}`;
}

let html = fs.readFileSync(path.join(SRC, "index.html"), "utf8");
const rows = [];

// 1. Minify CSS and JS
for (const [file, loader] of [["style.css", "css"], ["script.js", "js"]]) {
  const original = fs.readFileSync(path.join(SRC, file), "utf8");
  const minified = esbuild.transformSync(original, { loader, minify: true }).code;
  const newName = hashedName(file, minified);

  fs.writeFileSync(path.join(DIST, "assets", newName), minified);
  html = html.replace(file, `assets/${newName}`);
  rows.push([file, Buffer.byteLength(original), Buffer.byteLength(minified)]);
}

// 2. Minify HTML (remove comments and extra spaces)
const originalHtml = fs.readFileSync(path.join(SRC, "index.html"), "utf8");
html = html
  .replace(/<!--[\s\S]*?-->/g, "")
  .replace(/>\s+</g, "><")
  .replace(/\s{2,}/g, " ")
  .trim();
fs.writeFileSync(path.join(DIST, "index.html"), html);
rows.push(["index.html", Buffer.byteLength(originalHtml), Buffer.byteLength(html)]);

// 3. Copy the images
fs.cpSync(path.join(SRC, "images"), path.join(DIST, "images"), { recursive: true });

// 4. Print a size report
console.log("File".padEnd(14) + "Before".padStart(9) + "After".padStart(9) + "Saved".padStart(8));
for (const [name, before, after] of rows) {
  const saved = (((before - after) / before) * 100).toFixed(1) + "%";
  console.log(name.padEnd(14) + String(before).padStart(9) + String(after).padStart(9) + saved.padStart(8));
}
console.log("\nBuild finished. Files are in the dist folder.");
