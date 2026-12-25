const { version, engineVersion, scope, core, engine } = self.BUILD;

const CORE = `chesslab-core-${version}`;
const OPENINGS = `chesslab-openings-${version}`;
const ENGINE = `chesslab-engine-${engineVersion}`;
const PATIENCE_MS = 4000;

const saved = async (path) => {
  for (const cacheName of [CORE, OPENINGS, ENGINE]) {
    const hit = await caches.match(path, { cacheName, ignoreVary: true });
    if (hit) return hit;
  }
  return undefined;
};

const saveMissing = async (cacheName, paths) => {
  const cache = await caches.open(cacheName);
  const present = new Set(
    (await cache.keys()).map(({ url }) => new URL(url).pathname),
  );
  await cache.addAll(
    paths
      .filter((path) => !present.has(path))
      .map((path) => new Request(path, { cache: "no-cache" })),
  );
};

self.addEventListener("install", (event) =>
  event.waitUntil(
    Promise.all([saveMissing(CORE, core), saveMissing(ENGINE, engine)]),
  ),
);

const dropOldCaches = async () => {
  const keep = [CORE, OPENINGS, ENGINE];
  const names = await caches.keys();
  await Promise.all(
    names
      .filter((name) => name.startsWith("chesslab-") && !keep.includes(name))
      .map((name) => caches.delete(name)),
  );
};

self.addEventListener("activate", (event) =>
  event.waitUntil(dropOldCaches().then(() => self.clients.claim())),
);

const isolate = (response) => {
  if (response.status === 0) return response;
  const headers = new Headers(response.headers);
  headers.set("Cross-Origin-Opener-Policy", "same-origin");
  headers.set("Cross-Origin-Embedder-Policy", "require-corp");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};

const savedFirst = async (event, path) => {
  const hit = await saved(path);
  if (hit) return hit;
  const response = await fetch(event.request);
  if (response.ok && path.startsWith(`${scope}engine/`)) {
    const copy = response.clone();
    event.waitUntil(
      caches
        .open(ENGINE)
        .then((cache) => cache.put(path, copy))
        .catch(() => undefined),
    );
  }
  return response;
};

const networkFirst = async ({ request }, path) => {
  const hit = await saved(path);
  if (!hit) {
    return fetch(request).catch(async (error) => {
      const notice =
        request.mode === "navigate" && (await saved(`${scope}offline/`));
      if (notice) return notice;
      throw error;
    });
  }
  if (!navigator.onLine) return hit;
  const network = fetch(request).then((response) =>
    response.status >= 500 ? hit : response,
  );
  const timeout = new Promise((resolve) =>
    setTimeout(resolve, PATIENCE_MS, hit),
  );
  return Promise.race([network, timeout]).catch(() => hit);
};

const pathOf = (request, pathname) =>
  request.mode === "navigate" && !/\/$|\.[a-z0-9]+$/i.test(pathname)
    ? `${pathname}/`
    : pathname;

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (origin !== self.location.origin || !pathname.startsWith(scope)) return;
  if (request.method !== "GET") return;
  if (request.cache === "only-if-cached" && request.mode !== "same-origin") {
    return;
  }
  const path = pathOf(request, pathname);
  const permanent =
    path.startsWith(`${scope}_next/static/`) ||
    path.startsWith(`${scope}engine/`);
  event.respondWith(
    (permanent ? savedFirst(event, path) : networkFirst(event, path)).then(
      isolate,
    ),
  );
});
