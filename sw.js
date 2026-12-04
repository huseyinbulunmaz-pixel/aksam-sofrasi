// Akşam Sofrası servis çalışanı: çevrimdışı açılış için uygulama dosyalarını önbellekte tutar.
const CACHE = "aksam-sofrasi-v3";
const FILES = ["./", "index.html", "app.js", "manifest.webmanifest", "data/malzeme.json", "data/tarifler.json", "icons/icon-192.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match("index.html"))));
});

// Bildirimler (Firebase Cloud Messaging üzerinden gelen web push)
self.addEventListener("push", e => {
  let p = {};
  try { p = e.data ? e.data.json() : {}; } catch (_) { p = { data: { body: e.data ? e.data.text() : "" } }; }
  const d = p.data || {}, n = p.notification || {};
  const title = d.title || n.title || "Akşam Sofrası";
  const body = d.body || n.body || "";
  e.waitUntil(self.registration.showNotification(title, { body, icon: "icons/icon-192.png", badge: "icons/icon-192.png", data: { url: d.url || "./", title, body }, tag: d.tag || "aksam-sofrasi" }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const d = e.notification.data || {};
  const u = new URL(d.url || "./", self.registration.scope);
  u.searchParams.set("bt", d.title || e.notification.title || "");
  u.searchParams.set("bm", d.body || e.notification.body || "");
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => {
    for (const c of cs) if (c.url.startsWith(self.registration.scope)) {
      c.postMessage({ type: "bildirim", title: d.title || e.notification.title, body: d.body || e.notification.body });
      return c.focus();
    }
    return clients.openWindow(u.href);
  }));
});
