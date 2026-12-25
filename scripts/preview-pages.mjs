import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const out =
  process.env.OUT_DIR ??
  join(dirname(fileURLToPath(import.meta.url)), "..", "out");
const basePath = process.env.BASE_PATH ?? "/chesslab";
const port = Number(process.env.PORT ?? 3200);

const TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".wasm": "application/wasm",
  ".webmanifest": "application/manifest+json",
  ".woff2": "font/woff2",
};

const kindOf = (path) => {
  const info = statSync(path, { throwIfNoEntry: false });
  if (!info) return null;
  return info.isDirectory() ? "directory" : "file";
};

const send = (response, status, path) => {
  response.writeHead(status, {
    "Content-Type": TYPES[extname(path)] ?? "application/octet-stream",
    "Cache-Control": "max-age=600",
  });
  createReadStream(path).pipe(response);
};

createServer((request, response) => {
  const { pathname, search } = new URL(request.url, "http://localhost");
  const missing = () => send(response, 404, join(out, "404.html"));
  if (pathname !== basePath && !pathname.startsWith(`${basePath}/`)) {
    missing();
    return;
  }
  const path = join(
    out,
    normalize(decodeURIComponent(pathname.slice(basePath.length) || "/")),
  );
  if (!path.startsWith(out)) {
    missing();
    return;
  }
  const kind = kindOf(path);
  if (kind === "file") send(response, 200, path);
  else if (kind === "directory" && !pathname.endsWith("/")) {
    response.writeHead(301, { Location: `${pathname}/${search}` });
    response.end();
  } else if (kind === "directory" && kindOf(join(path, "index.html"))) {
    send(response, 200, join(path, "index.html"));
  } else missing();
}).listen(port, "localhost", () => {
  console.log(`http://localhost:${port}${basePath}/`);
});
