'use strict';
/* ---------- descanso fora do app: contagem na barra de notificações; som e vibração do app só com ele na tela ---------- */
const NTAG='carga-rest';
const canNotify=()=>'Notification' in window&&'serviceWorker' in navigator;
const notifyOn=()=>canNotify()&&S.restNotify!==false&&Notification.permission==='granted';
let nBeat=null,nLast='',nQueue=Promise.resolve();
/* em fila, para um aviso atrasado não reaparecer depois de fechado */
const nRun=fn=>nQueue=nQueue.then(async()=>fn(await navigator.serviceWorker.ready)).catch(()=>{});
const nShow=(title,o)=>nRun(r=>r.showNotification(title,{tag:NTAG,icon:'assets/icons/icon-192.png',lang:LOCALE,...o}));
const nClose=()=>nRun(async r=>(await r.getNotifications({tag:NTAG})).forEach(n=>n.close()));
/* o relógio de um worker não é atrasado como o da página escondida */
function nHeart(on){
  if(!on){nBeat?.terminate();nBeat=null;return}
  if(nBeat)return;
  const url=URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),500)'],{type:'text/javascript'}));
  nBeat=new Worker(url);URL.revokeObjectURL(url);nBeat.onmessage=()=>tick();
}
/* chamada pelo tick() enquanto o app está escondido ou quando há aviso aberto */
function restNotice(end,left){
  if(!document.hidden||!(left>0)||!notifyOn()){
    nHeart(false);
    // o aviso de fim fica até a pessoa voltar; a contagem some assim que deixa de valer
    if(nLast&&(nLast!=='fim'||!document.hidden)){nLast='';nClose()}
    return;
  }
  nHeart(true);
  const time=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
  if(time===nLast)return;
  nLast=time;
  const at=new Date(end).toLocaleTimeString(LOCALE,{hour:'2-digit',minute:'2-digit',second:'2-digit'});
  nShow(tr('Descanso')+' '+time,{body:tr('Termina às')+' '+at,silent:true,renotify:false});
}
function restOver(){
  if(!notifyOn())return;
  nHeart(false);nLast='fim';
  nShow(tr('Descanso acabou'),{body:tr('Hora da próxima série'),renotify:true,vibrate:[300,150,300]});
}
/* o pedido de permissão só pode sair de um toque */
function askNotify(){
  if(canNotify()&&S.restNotify!==false&&Notification.permission==='default')Notification.requestPermission().then(()=>{if(V.tab==='backup')render()},()=>{});
}
function notifyCard(){
  if(!canNotify())return '';
  const p=Notification.permission,on=notifyOn();
  const text=p==='denied'?'As notificações estão bloqueadas. Libere nas configurações do celular ou do navegador.':'Fora do app ou com a tela bloqueada: contagem na barra de notificações e vibração no fim. No iPhone pode não funcionar.';
  return `<div class="card"><h2>Aviso fora do app</h2><div class="mut">${text}</div>${p==='denied'?'':btn('rnotify',on?'Ligado':'Ativar',on?'pri wide':'wide',`aria-pressed="${on}"`)}</div>`;
}
