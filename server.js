const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");

const HOST = process.env.HOST || "127.0.0.1";
const PORT = Number(process.env.PORT || 3000);
const publicDir = path.join(__dirname, "public");

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

async function readSafeFile(urlPath) {
  const requestPath = urlPath === "/" ? "/index.html" : urlPath;
  const normalizedPath = path.normalize(requestPath).replace(/^([.][.][/\\])+/, "");
  const fullPath = path.join(publicDir, normalizedPath);

  if (!fullPath.startsWith(publicDir)) {
    throw new Error("Forbidden");
  }

  const data = await fs.readFile(fullPath);
  const ext = path.extname(fullPath).toLowerCase();
  const contentType = mimeTypes[ext] || "application/octet-stream";
  return { data, contentType };
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://${req.headers.host}`);
    const { data, contentType } = await readSafeFile(url.pathname);
    res.writeHead(200, { "Content-Type": contentType });
    res.end(data);
  } catch (error) {
    if (error.code === "ENOENT") {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }

    if (error.message === "Forbidden") {
      res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Forbidden");
      return;
    }

    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Server error");
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Space Invaders running at http://${HOST}:${PORT}`);
});
