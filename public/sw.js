/**
 * NEXA Leads service worker — hand-written (no Workbox/next-pwa), same
 * strategy as zoom.nekkha.com/public/sw.js.
 *
 * Strategy:
 * - App-shell assets (icons, manifest, offline page): cache-first.
 * - Everything else (pages, API routes): network-first, falling back to
 *   cache only if the network genuinely fails (e.g. offline) — this app is
 *   auth-gated and data-sensitive, so serving stale API data instead of a
 *   network error would be actively misleading. The only offline fallback
 *   is a static "you're offline" page for navigation requests.
 */

const CACHE_VERSION = "leads-v1";
const APP_SHELL_CACHE = `app-shell-${CACHE_VERSION}`;
const RUNTIME_CACHE = `runtime-${CACHE_VERSION}`;

const APP_SHELL_URLS = [
  "/manifest.json",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-192.png",
  "/icons/icon-maskable-512.png",
  "/apple-touch-icon.png",
  "/offline.html",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(APP_SHELL_CACHE).then((cache) => cache.addAll(APP_SHELL_URLS)),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== APP_SHELL_CACHE && key !== RUNTIME_CACHE)
          .map((key) => caches.delete(key)),
      ),
    ),
  );
  self.clients.claim();
});

function isAppShellRequest(url) {
  return APP_SHELL_URLS.some((shellPath) => url.pathname === shellPath);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return; // never intercept mutating requests

  const url = new URL(request.url);

  // Never intercept Next.js build output (`/_next/...`). These files are
  // content-hashed and change on every build/deploy. Caching them here
  // causes the browser to receive a stale or missing chunk after the hash
  // changes, which surfaces as "Failed to load chunk" runtime errors. Let
  // the browser's own HTTP cache handle these immutable assets instead.
  if (url.pathname.startsWith("/_next/")) {
    return;
  }

  // Never intercept Next.js App Router data requests. Client-side
  // navigation and <Link> prefetch fetch the page's RSC payload from the
  // SAME URL as the document — if we answer them from the runtime cache,
  // the router receives the stored navigation HTML instead of the
  // text/x-component stream and the page transition stalls until a hard
  // refresh. (Request.mode is "cors"/"same-origin" for these, not
  // "navigate", so they must be detected by headers.)
  if (
    request.headers.get("RSC") ||
    (request.headers.get("accept") || "").includes("text/x-component") ||
    url.searchParams.has("_rsc")
  ) {
    return;
  }

  // Cache-first for the fixed app-shell asset list.
  if (isAppShellRequest(url)) {
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request)),
    );
    return;
  }

  // Never cache API responses — always hit the network. If it fails
  // (offline), let the request fail naturally; the UI already shows
  // loading/error states for failed fetches.
  if (url.pathname.startsWith("/api/")) {
    return;
  }

  // Network-first for page navigations, with an offline fallback page.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const clone = response.clone();
          caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, clone));
          return response;
        })
        .catch(
          () =>
            caches.match(request).then((cached) => cached) ||
            caches.match("/offline.html"),
        ),
    );
    return;
  }

  // Everything else (fonts, etc.): stale-while-revalidate.
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          const clone = response.clone();
          caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, clone));
          return response;
        })
        .catch(() => cached);
      return cached || networkFetch;
    }),
  );
});
