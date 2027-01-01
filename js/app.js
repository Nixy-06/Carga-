'use strict';
/* texto compartilhado de outro app */
const shared=new URLSearchParams(location.search).get('text');
if(shared){IMP.text=shared.slice(0,20000);IMP.shared=true;V={tab:'importer'};history.replaceState(V,'',location.pathname);render()}
startI18n();
try{const t=sessionStorage.getItem('carga.tab');sessionStorage.removeItem('carga.tab');if(t==='backup'){V={tab:t,id:'geral'};history.replaceState(V,'');render()}}catch(e){}
const splash=document.getElementById('splash');
let hidden=false;
const hide=()=>{if(hidden)return;hidden=true;splash.classList.add('out');enter({tab:V.tab},V);setTimeout(()=>splash.remove(),350)};
splash.onclick=hide;
setTimeout(hide,1400);
/* botão voltar do Android */
history.replaceState(V,'');
addEventListener('popstate',e=>{
  if(modal.classList.contains('on')){const b=mbody.querySelectorAll('button[data-i]');b[b.length-1].click();history.pushState(V,'');return}
  const old=V;V=e.state||{tab:'home'};render();enter(old,V);
});
navigator.storage?.persist?.();
if('serviceWorker' in navigator){
  const SW=navigator.serviceWorker,bar=document.getElementById('update');
  let asked=false;
  const ready=w=>{bar.hidden=false;bar.onclick=()=>{asked=true;bar.hidden=true;w.postMessage('apply')}};
  SW.addEventListener('controllerchange',()=>{if(asked)location.reload()});
  SW.register('sw.js',{updateViaCache:'none'}).then(reg=>{
    if(reg.waiting&&SW.controller)ready(reg.waiting);
    reg.addEventListener('updatefound',()=>{const w=reg.installing;w?.addEventListener('statechange',()=>{if(w.state==='installed'&&SW.controller&&reg.waiting===w)ready(w)})});
    /* app instalado fica aberto por dias: procura versão nova ao voltar para ele */
    document.addEventListener('visibilitychange',()=>{if(!document.hidden&&navigator.onLine)reg.update().catch(()=>{})});
  }).catch(()=>{});
}
setInterval(()=>{const c=document.getElementById('clock');if(c&&S.draft)c.textContent=Math.floor((Date.now()-S.draft.date)/60000)},15000);
if(S.draft&&!IMP.shared)V={tab:'session'};
render();
