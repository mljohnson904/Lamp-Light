// Caches the app so it opens without internet.
const C = "ll-v32";
const FILES = ["./","index.html","app.js","cloud.js","data.js","studies.js","guides.js","guides-chapters.js","guides-themes.js","guides-added.js","manifest.json","privacy.html","start.html","terms.html","icon-180.png","icon-192.png","icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return; // ESV API etc. go to the network
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request, {ignoreSearch:true})));
});
