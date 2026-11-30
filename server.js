// Small static server that adds caching headers and gzip compression.
const http = require("http");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const crypto = require("crypto");

const ROOT = path.join(__dirname, "dist");
const PORT = process.env.PORT || 3000;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

function cacheControl(urlPath) {
  if (urlPath.startsWith("/assets/")) {
    // File names contain a hash, so they can be cached for one year
    return "public, max-age=31536000, immutable";
  }
  if (urlPath.startsWith("/images/")) {
    return "public, max-age=86400"; // one day
  }
  return "no-cache"; // HTML: always check for a new version
}

http
  .createServer((req, res) => {
    let urlPath = decodeURIComponent(req.url.split("?")[0]);
    if (urlPath === "/") urlPath = "/index.html";

    const filePath = path.join(ROOT, path.normalize(urlPath));
    if (!filePath.startsWith(ROOT)) {
      res.writeHead(403);
      return res.end("Forbidden");
    }

    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(404, { "Content-Type": "text/plain" });
        return res.end("Not found");
      }

      const ext = path.extname(filePath);
      const etag = '"' + crypto.createHash("md5").update(data).digest("hex") + '"';
      const headers = {
        "Content-Type": TYPES[ext] || "application/octet-stream",
        "Cache-Control": cacheControl(urlPath),
        ETag: etag,
        Vary: "Accept-Encoding",
      };

      // The browser already has this version: send an empty 304 response
      if (req.headers["if-none-match"] === etag) {
        res.writeHead(304, headers);
        return res.end();
      }

      // Compress text files with gzip
      const canGzip = /gzip/.test(req.headers["accept-encoding"] || "");
      if (canGzip && [".html", ".css", ".js", ".svg"].includes(ext)) {
        headers["Content-Encoding"] = "gzip";
        res.writeHead(200, headers);
        return res.end(zlib.gzipSync(data));
      }

      res.writeHead(200, headers);
      res.end(data);
    });
  })
  .listen(PORT, () => console.log(`Serving dist/ on http://localhost:${PORT}`));
