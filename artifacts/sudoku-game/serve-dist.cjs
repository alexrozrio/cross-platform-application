const http = require("http");
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "dist", "public");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg", ".ico": "image/x-icon", ".webmanifest": "application/manifest+json" };
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  let file = path.join(root, p);
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    // SPA fallback, but serve prerendered html when present
    const html = path.join(root, p, "index.html");
    file = fs.existsSync(html) ? html : path.join(root, "index.html");
  }
  const ext = path.extname(file);
  res.setHeader("content-type", types[ext] || "application/octet-stream");
  fs.createReadStream(file).pipe(res);
}).listen(4173, () => console.log("serving on http://localhost:4173"));
