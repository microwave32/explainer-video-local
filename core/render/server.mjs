#!/usr/bin/env node
/**
 * explainer-video · core/render/server.mjs
 * Zero-dependency static HTTP server for deterministic headless rendering & local live preview.
 */

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(__dirname, "../..");

export function isDirectCliRun(importMetaUrl) {
  if (!process.argv[1]) return false;
  const selfAbs = path.resolve(fileURLToPath(importMetaUrl));
  const argAbs = path.resolve(process.argv[1]);
  try {
    return fs.realpathSync(selfAbs) === fs.realpathSync(argAbs);
  } catch {
    return process.platform === "win32"
      ? selfAbs.toLowerCase() === argAbs.toLowerCase()
      : selfAbs === argAbs;
  }
}

let cachedPythonAll = null;
let cachedPythonImaging = null;

export function resolvePythonBin({ imaging = false } = {}) {
  const envBin = process.env.EXPLAINER_PYTHON || process.env.PYTHON;
  if (envBin) return envBin;
  if (imaging && cachedPythonImaging) return cachedPythonImaging;
  if (!imaging && cachedPythonAll) return cachedPythonAll;

  const candidates =
    process.platform === "win32" ? ["python", "python3", "py"] : ["python3", "python"];

  for (const bin of candidates) {
    const check = imaging
      ? "import sys, numpy, PIL; assert sys.version_info[0] >= 3"
      : "import sys; assert sys.version_info[0] >= 3";
    const res = spawnSync(bin, ["-c", check], { stdio: "ignore", windowsHide: true });
    if (res.status === 0) {
      if (imaging) cachedPythonImaging = bin;
      else cachedPythonAll = bin;
      return bin;
    }
  }
  return imaging ? resolvePythonBin({ imaging: false }) : (process.platform === "win32" ? "python" : "python3");
}

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".md": "text/markdown; charset=utf-8",
};

export function startStaticServer({ rootDir = REPO_ROOT, extraMount = null, port = 0, host = "127.0.0.1" } = {}) {
  if (host !== "127.0.0.1" || extraMount) throw Error("Only local project assets allowed");
  const root = fs.realpathSync(rootDir);
  const server = http.createServer((req, res) => {
    const deny = () => { res.writeHead(403); res.end("Forbidden"); };
    try {
      const expected = host + ":" + server.address().port;
      if (req.method !== "GET" || req.headers.host !== expected ||
          (req.headers.origin && req.headers.origin !== "http://" + expected) ||
          ["cross-site","same-site"].includes(req.headers["sec-fetch-site"])) return deny();
      const file = decodeURIComponent(req.url.split("?")[0]).slice(1);
      if (!/^(styles\/[\w-]+\/demo|core\/runtime|node_modules\/three\/(build|examples\/jsm)|scenes)\//.test(file)
          || file.split("/").some(part => !/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(part) || part.endsWith("."))) return deny();
      const ext = path.extname(file).toLowerCase();
      if (!Object.hasOwn(MIME_TYPES,ext) || ext === ".md") return deny();
      const target = path.join(root,file);
      if (fs.realpathSync(target) !== target || !fs.statSync(target).isFile()) return deny();
      res.writeHead(200, {
        "Content-Type": MIME_TYPES[ext], "Cache-Control":"no-store",
        "X-Content-Type-Options":"nosniff", "Cross-Origin-Resource-Policy":"same-origin",
        "Content-Security-Policy":"default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
      });
      fs.createReadStream(target).on("error",()=>res.destroy()).pipe(res);
    } catch { deny(); }
  });

  return new Promise((resolve, reject) => {
    server.on("error", reject);
    server.listen(port, host, () => {
      const addr = server.address();
      const actualPort = typeof addr === "object" && addr ? addr.port : port;
      resolve({
        server,
        port: actualPort,
        baseUrl: `http://${host}:${actualPort}`,
        close: () => new Promise((r) => server.close(() => r())),
      });
    });
  });
}

