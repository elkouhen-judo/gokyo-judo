// Gokyo service worker. The build replaces the two placeholders below.
// Everything the app needs (shell, data, icons) is precached so it works offline at the dojo;
// only YouTube videos still need the network.
const VERSION = "__VERSION__";
const PRECACHE = __PRECACHE__;
const SHELL = `gokyo-shell-${VERSION}`;
const RUNTIME = "gokyo-runtime";
const FONT_HOSTS = new Set(["fonts.googleapis.com", "fonts.gstatic.com"]);

// A redirected response cannot answer a navigation, so store its body under the requested URL.
async function storable(response) {
  return response.redirected
    ? new Response(await response.blob(), { headers: response.headers })
    : response;
}

async function precache() {
  const cache = await caches.open(SHELL);
  await Promise.all(
    PRECACHE.map(async (url) => {
      // Bypass the HTTP cache: assets are cached for a week and could be stale.
      const response = await fetch(url, { cache: "reload" });
      if (!response.ok) throw new Error(`Precache failed for ${url}: ${response.status}`);
      await cache.put(url, await storable(response));
    })
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("gokyo-shell-") && k !== SHELL)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

async function fromCacheThenNetwork(request) {
  // This version's precache first: an older copy kept at runtime must not hide new data.
  const cached =
    (await (await caches.open(SHELL)).match(request, { ignoreSearch: true })) ||
    (await caches.match(request, { ignoreSearch: true }));
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) (await caches.open(RUNTIME)).put(request, await storable(response.clone()));
  return response;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(RUNTIME);
  const cached = await cache.match(request);
  const fresh = fetch(request)
    .then((response) => {
      if (response.ok || response.type === "opaque") cache.put(request, response.clone());
      return response;
    })
    .catch(() => cached);
  return cached || fresh;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    // Every page is the same single-page app: answer navigations with the cached shell.
    if (request.mode === "navigate") {
      event.respondWith(caches.match("/").then((shell) => shell || fetch(request)));
      return;
    }
    event.respondWith(fromCacheThenNetwork(request));
    return;
  }
  if (FONT_HOSTS.has(url.hostname)) event.respondWith(staleWhileRevalidate(request));
  // YouTube and its thumbnails go straight to the network.
});
