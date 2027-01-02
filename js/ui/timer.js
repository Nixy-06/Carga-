'use strict';
const restBox=document.getElementById('rest');
let audio=null,lock=null;
function startRest(name,secs=restOf(name)){
  if(!secs)return;
  try{audio=audio||new AudioContext();audio.resume()}catch(e){}
  S.draft.restEnd=Date.now()+secs*1000;S.draft.restTotal=secs;askNotify();tick();
}
function alarm(){
  if(document.hidden)return;
  navigator.vibrate?.([300,150,300]);
  try{const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=880;g.gain.value=.15;o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+.4)}catch(e){}
}
/* a pergunta de reps na reserva da última série marcada */
function pendingRir(){
  if(!S.rirOn||!S.draft)return null;
  for(const[i,e]of S.draft.ex.entries()){const j=e.sets.findIndex(t=>t.ask&&t.ok);if(j>=0)return{i,j}}
  return null;
}
/* acabou ou pulou o descanso sem responder: segue sem a reserva */
function dropRir(){
  const q=pendingRir();if(!q)return;
  delete S.draft.ex[q.i].sets[q.j].ask;
  const next=advanceEx(q.i);local();
  if(next){render();showOpen()}
}
function tick(){
  const end=S.draft?.restEnd,left=end?Math.ceil((end-Date.now())/1000):0;
  if(end&&left<=0){
    delete S.draft.restEnd;local();
    if(!document.hidden){if(Date.now()-end<5000)alarm()}else if(Date.now()-end<60000)restOver();
  }
  restNotice(end,left);
  const q=left>0?pendingRir():null;
  if(q)S.draft.askBar=true;else if(!(left>0)&&S.draft?.askBar){delete S.draft.askBar;dropRir()}
  document.getElementById('restrir').hidden=!q;document.body.classList.toggle('rirask',!!q);
  restBox.hidden=!(left>0);document.body.classList.toggle('resting',left>0);
  if(left>0)document.getElementById('restbar').style.transform=`scaleX(${Math.min(1,left/(S.draft.restTotal||S.restSecs||left))})`;
  if(left>0)document.getElementById('restt').textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
}
restBox.onclick=e=>{
  const n=e.target.dataset.rir;
  if(n!==undefined){const q=pendingRir();if(q){delete S.draft.askBar;actions.rir({...q,n});tick()}return}
  const v=e.target.dataset.rest;if(!v||!S.draft?.restEnd)return;
  if(v==='skip')delete S.draft.restEnd;else{S.draft.restEnd+=v*1000;S.draft.restTotal=Math.max(1,(S.draft.restTotal||S.restSecs)+ +v)}
  local();tick();
};
setInterval(tick,250);
async function wake(){
  try{
    const want=S.awake&&(S.draft||S.cardio?.since)&&!document.hidden;
    if(want&&(!lock||lock.released))lock=await navigator.wakeLock.request('screen');
    else if(!want&&lock){await lock.release();lock=null}
  }catch(e){}
}
addEventListener('visibilitychange',()=>{tick();wake()});
document.addEventListener('click',()=>setTimeout(wake,100));
