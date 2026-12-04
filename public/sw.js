// Minimal offline shell for the grocery-store app. This does NOT queue mutations
// made while offline (checkout, adding stock, etc. all need a live connection to
// the database) — it only lets already-visited pages and static assets open
// without a network round-trip, and shows a clear offline notice for anything
// that was never cached. A full offline-first POS (with a local write queue) is
// a bigger project left for later.
// Bumped from v1, which served in-app (RSC) page data cache-first and could show stale
// pages; activating v2 deletes that cache.
const CACHE_NAME = "shop-shell-v2";
const OFFLINE_URL = "/offline.html";
const PRECACHE = [OFFLINE_URL, "/manifest.webmanifest", "/icon-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never cache API/server-action calls — always require a live network round-trip —
  // nor the platform admin pages.
  if (url.pathname.startsWith("/api/")) return;
  if (url.pathname === "/admin" || url.pathname.startsWith("/admin/")) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match(OFFLINE_URL)))
    );
    return;
  }

  // Cache-first only for files that never change at a given URL (hashed build output,
  // icons). Everything else — notably the page data Next.js fetches on in-app
  // navigation — goes to the network so it's never stale or another account's.
  if (!url.pathname.startsWith("/_next/static/") && !/.(png|svg|ico|webmanifest|woff2?)$/.test(url.pathname)) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
