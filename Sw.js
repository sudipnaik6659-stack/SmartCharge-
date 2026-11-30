const CACHE_NAME = "smartcharge-app-v2";
const ASSETS_TO_CACHE = [
  "/SmartCharge-/",
  "/SmartCharge-/index.html",
  "/SmartCharge-/style.css",
  "/SmartCharge-/script.js",
  "/SmartCharge-/pairing.js",
  "/SmartCharge-/manifest.json",
  "https://cloudflare.com",
  "https://unpkg.com"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      return cachedResponse || fetch(event.request).then((networkResponse) => {
        return caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, networkResponse.clone());
          return networkResponse;
        });
      });
    }).catch(() => caches.match("/SmartCharge-/index.html"))
  );
});
