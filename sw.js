// offline primeiro: o app abre do aparelho; versão nova é baixada ao fundo e aplicada quando o usuário tocar
const C='carga-2b993b447b',LIBS='libs-carga',CDN='https://cdn.jsdelivr.net/npm/';
const MODEL='musculos-v1.glb';
const F=['./','index.html','manifest.json','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(C);
  await c.addAll(F.map(f=>new Request(f,{cache:'reload'})));
  // modelo 3D: guardado já na instalação; se falhar, a atualização segue e ele é baixado ao abrir o 3D
  try{const l=await caches.open(LIBS);if(!await l.match(new URL(MODEL,self.registration.scope).href))await l.add(new URL(MODEL,self.registration.scope).href)}catch(err){}
  // vindo da versão antiga (rede primeiro), não há aviso para tocar: assume direto
  if(await caches.has('carga-v2'))await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('carga-')&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data==='apply')self.skipWaiting()});
async function lib(r){
  const c=await caches.open(LIBS),hit=await c.match(r.url);if(hit)return hit;
  // pede com CORS: resposta "opaca" ocuparia muito mais espaço e não serve para todos os usos
  const res=await fetch(r.url,{mode:'cors',credentials:'omit'});
  if(res.ok)await c.put(r.url,res.clone()).catch(()=>{});
  return res;
}
async function app(r){
  const c=await caches.open(C);
  const hit=await c.match(r.mode==='navigate'?'index.html':r,{ignoreSearch:true});
  return hit||fetch(r);
}
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  if(r.url.startsWith(CDN)||r.url===new URL(MODEL,self.registration.scope).href)e.respondWith(lib(r));
  else if(r.url.startsWith(self.registration.scope))e.respondWith(app(r));
});
