// rede primeiro (para receber atualizações), cache quando estiver sem internet
const C='carga-v2',F=['./','index.html','manifest.json','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('carga-')&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return;
  e.respondWith(fetch(r.mode==='navigate'?r.url:r,{cache:'no-cache'}).then(res=>{if(res.ok&&!new URL(r.url).search){const k=res.clone();caches.open(C).then(c=>c.put(r,k))}return res})
    .catch(()=>caches.open(C).then(c=>c.match(r,{ignoreSearch:true}).then(m=>m||c.match('index.html')))));
});
