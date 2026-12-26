// Keeps the page opening without signal. build.js sets the version.
const C='trip-b84825554d',F=['./','index.html','app.js','trip.enc','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET')return;
  const font=/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(u.origin!==location.origin&&!font)return;
  const put=r=>{if(r.ok||r.type==='opaque'){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r};
  if(font)e.respondWith(caches.match(e.request).then(m=>m||fetch(e.request).then(put)));
  else e.respondWith(Promise.race([fetch(e.request,{cache:'no-cache'}).then(put),new Promise((_,n)=>setTimeout(n,3000))]).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(m=>m||caches.match('index.html'))));
});
