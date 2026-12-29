// Giữ vỏ app để mở nhanh. Luôn kiểm tra bản mới trên mạng; không đụng tới video.
const CACHE = "tivi-v4";
const SHELL = ["./", "styles.css", "app.js", "channels.js", "vendor/hls.light.min.js", "manifest.webmanifest", "icons/icon-192.png"];
self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "no-cache" })))));
});
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  const net = fetch(e.request, { cache: "no-cache" }).then((r) => {
    if (r.ok) {
      const copy = r.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
    }
    return r;
  });
  e.respondWith(net.catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || Response.error())));
});
