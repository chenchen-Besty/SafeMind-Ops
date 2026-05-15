/**
 * 纯 Node 内置模块静态服务，用于交付包内「零依赖 npm 包」预览 dist。
 * 与 dist 目录放在同一文件夹下运行：node serve-dist.mjs
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "dist");
const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || "0.0.0.0";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".map": "application/json",
};

function safeFilePath(root, pathname) {
  const clean = pathname.split("?")[0].split("#")[0];
  const rel = clean.replace(/^\//, "") || "index.html";
  const filepath = path.resolve(root, rel);
  const rootR = path.resolve(root);
  const relative = path.relative(rootR, filepath);
  if (relative.startsWith("..") || path.isAbsolute(relative)) return null;
  return filepath;
}

const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    let pathname = decodeURIComponent(u.pathname);
    if (pathname === "/") pathname = "/index.html";

    const filePath = safeFilePath(ROOT, pathname);
    if (!filePath) {
      res.writeHead(403).end("Forbidden");
      return;
    }

    fs.stat(filePath, (err, st) => {
      if (err || !st.isFile()) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Not Found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      const type = MIME[ext] || "application/octet-stream";
      res.writeHead(200, { "Content-Type": type });
      fs.createReadStream(filePath).pipe(res);
    });
  } catch {
    res.writeHead(500).end();
  }
});

server.listen(PORT, HOST, () => {
  const local = `http://127.0.0.1:${PORT}`;
  const lanHint = HOST === "0.0.0.0" ? "（局域网访问请将 127.0.0.1 换成本机 IP）" : "";
  console.log(`\n企业安全生产智能管理系统 — 静态站点已启动`);
  console.log(`本机访问: ${local}${lanHint}`);
  console.log(`按 Ctrl+C 停止服务\n`);
});
