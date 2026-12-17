// Service worker: اجرای آفلاین و بارگذاری سریع. برای انتشار نسخه جدید، عدد V را بالا ببرید.
const V="idea-v1";
const SHELL=["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const r=e.request;
  if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return; // Gemini، گوگل و فونت‌ها مستقیم از شبکه
  const net=fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res});
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(hit=>hit||net.catch(()=>caches.match("./index.html"))));
  e.waitUntil(net.catch(()=>{})); // به‌روزرسانی کش در پس‌زمینه
});
