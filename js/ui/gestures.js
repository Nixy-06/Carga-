'use strict';
/* arrastar para o lado troca de aba; a tela acompanha o dedo */
let drag=null;
view.addEventListener('touchstart',e=>{
  const t=e.touches[0],edge=t.clientX<28||t.clientX>innerWidth-28;
  drag=e.touches.length===1&&!edge&&S.profile.done&&ROOTS.includes(V.tab)&&!e.target.closest('input,textarea,select')?{x:t.clientX,y:t.clientY,dx:0,axis:''}:null;
},{passive:true});
view.addEventListener('touchmove',e=>{
  if(!drag)return;const t=e.touches[0],dx=t.clientX-drag.x,dy=t.clientY-drag.y;
  if(!drag.axis&&Math.hypot(dx,dy)>12)drag.axis=Math.abs(dx)>Math.abs(dy)*1.6?'x':'y';
  if(drag.axis!=='x')return;
  const next=ROOTS[ROOTS.indexOf(V.tab)+(dx<0?1:-1)];drag.dx=dx;
  view.style.transform=`translateX(${dx*(next?.45:.12)}px)`;
},{passive:true});
function release(cancel){
  if(!drag)return;const{dx,axis}=drag;drag=null;if(axis!=='x')return;
  const next=ROOTS[ROOTS.indexOf(V.tab)+(dx<0?1:-1)],now=view.style.transform;view.style.transform='';
  if(!cancel&&next&&Math.abs(dx)>80)go(next);else anim(view,[{transform:now},{transform:'none'}],{duration:320,easing:SPRING});
}
view.addEventListener('touchend',()=>release(false));
view.addEventListener('touchcancel',()=>release(true));
/* arrastar a janela para baixo fecha (mesmo efeito de cancelar) */
let pull=null;
mbody.addEventListener('touchstart',e=>{pull=mbody.scrollTop<=0&&!e.target.closest('input,textarea')?{y:e.touches[0].clientY,d:0}:null},{passive:true});
mbody.addEventListener('touchmove',e=>{if(!pull)return;pull.d=Math.max(0,e.touches[0].clientY-pull.y);if(pull.d){mbody.style.animation='none';mbody.style.transform=`translateY(${pull.d}px)`}},{passive:true});
const letGo=cancel=>{
  if(!pull)return;const d=pull.d;pull=null;
  if(!cancel&&d>90){const b=mbody.querySelectorAll('button[data-i]');mbody.style.animation='';b[b.length-1].click()}
  else if(d){const now=mbody.style.transform;mbody.style.transform='';anim(mbody,[{transform:now},{transform:'none'}],{duration:300,easing:SPRING})}
};
mbody.addEventListener('touchend',()=>letGo(false));
mbody.addEventListener('touchcancel',()=>letGo(true));
/* arrastar o aviso para o lado dispensa */
let swipe=null;
toastBox.addEventListener('touchstart',e=>{swipe={x:e.touches[0].clientX,d:0}},{passive:true});
toastBox.addEventListener('touchmove',e=>{if(!swipe)return;swipe.d=e.touches[0].clientX-swipe.x;toastBox.style.translate=swipe.d+'px 0'},{passive:true});
toastBox.addEventListener('touchend',()=>{if(!swipe)return;const d=swipe.d;swipe=null;toastBox.style.translate='';if(Math.abs(d)>90)hideToast()});
reduceQ.addEventListener?.('change',()=>render());
/* o Safari do iPhone só mostra o efeito de toque (:active) com um ouvinte de toque */
document.addEventListener('touchstart',()=>{},{passive:true});
