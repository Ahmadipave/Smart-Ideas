// Service worker: شبکه‌اول با timeout ۴ ثانیه (اینترنت کند/معلق → فوری از حافظه می‌خواند)؛ نسخه جدید کد بدون نصب مجدد اعمال می‌شود.
const C = "idea-app-v2";
const ASSETS = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];
const NET_TIMEOUT = 4000;

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(C).then(c => Promise.all(ASSETS.map(a => c.add(a).catch(() => {})))));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (FONT_HOSTS.includes(u.hostname)) { e.respondWith(cacheFirst(r)); return; }
  if (u.origin !== location.origin) return;
  e.respondWith(networkFirst(r));
});

async function cacheFirst(r) {
  const c = await caches.open(C), m = await c.match(r);
  if (m) return m;
  try {
    const res = await fetch(r);
    if (res.ok || res.type === "opaque") c.put(r, res.clone());
    return res;
  } catch (err) { return Response.error(); }
}

async function networkFirst(r) {
  const c = await caches.open(C);
  try {
    const res = await Promise.race([
      fetch(r, { cache: "no-cache" }),
      new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), NET_TIMEOUT))
    ]);
    if (res.ok) c.put(r, res.clone());
    return res;
  } catch (err) {
    const m = await c.match(r, { ignoreSearch: true });
    if (m) return m;
    if (r.mode === "navigate") return (await c.match("./")) || (await c.match("index.html")) || Response.error();
    return Response.error();
  }
}

// لمس اعلان یادآور: برنامه را باز/فعال کن
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true })
    .then(l => l.length ? l[0].focus() : self.clients.openWindow("./")));
});
