// offline primeiro: o app abre do aparelho; versão nova é baixada ao fundo e aplicada quando o usuário tocar
const C='carga-48a5a1c929',LIBS='libs-carga',CDN='https://cdn.jsdelivr.net/npm/';
const MODEL='assets/models/musculos-v1.glb';
const F=['./','index.html','manifest.json','assets/icons/icon-192.png','assets/icons/icon-512.png','css/base.css','css/components.css','css/themes.css','js/data/dictionary.js','js/i18n.js','js/utils.js','js/data/library.js','js/storage.js','js/ui/theme.js','js/ui/dialogs.js','js/ui/install.js','js/workouts.js','js/statistics.js','js/ui/body3d.js','js/import-export.js','js/ui/components.js','js/ui/screens.js','js/ui/navigation.js','js/ui/actions.js','js/ui/events.js','js/goals.js','js/workouts-actions.js','js/history-import.js','js/storage-actions.js','js/unilateral.js','js/cardio.js','js/ui/share.js','js/month.js','js/ui/rest-notify.js','js/ui/timer.js','js/ui/motion.js','js/ui/gestures.js','js/app.js'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(C);
  await c.addAll(F.map(f=>new Request(f,{cache:'reload'})));
  // modelo 3D: guardado já na instalação; se falhar, a atualização segue e ele é baixado ao abrir o 3D
  try{const l=await caches.open(LIBS);if(!await l.match(new URL(MODEL,self.registration.scope).href))await l.add(new URL(MODEL,self.registration.scope).href)}catch(err){}
  // vindo da versão antiga (rede primeiro), não há aviso para tocar: assume direto
  if(await caches.has('carga-v2'))await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('carga-')&&n!==C).map(n=>caches.delete(n)))).then(()=>caches.open(LIBS)).then(c=>c.delete(new URL('musculos-v1.glb',self.registration.scope).href)).then(()=>self.clients.claim())));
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
// tocar no aviso do descanso volta para o app
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>l[0]?l[0].focus():self.clients.openWindow('./')));
});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  if(r.url.startsWith(CDN)||r.url===new URL(MODEL,self.registration.scope).href)e.respondWith(lib(r));
  else if(r.url.startsWith(self.registration.scope))e.respondWith(app(r));
});
