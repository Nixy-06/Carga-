'use strict';
/* ---------- movimento ---------- */
const OUT='cubic-bezier(.2,.8,.2,1)',SPRING='cubic-bezier(.3,1.5,.5,1)';
function anim(el,frames,o){if(!el||calm.matches||!el.animate)return null;return el.animate(frames,{duration:300,easing:OUT,...(typeof o==='number'?{duration:o}:o)})}
const from=(el,transform,o,opacity=0)=>anim(el,[{transform,opacity},{transform:'none',opacity:1}],o);
function drawCharts(){
  view.querySelectorAll('svg polyline').forEach(l=>{l.setAttribute('pathLength','1');anim(l,[{strokeDasharray:'1 1',strokeDashoffset:1},{strokeDasharray:'1 1',strokeDashoffset:0}],{duration:800,delay:120,fill:'backwards'})});
  view.querySelectorAll('svg circle').forEach((c,k,a)=>{if(c.closest('[aria-label^="Evolução"]'))anim(c,[{opacity:0},{opacity:1}],{delay:120+k*(700/a.length),fill:'backwards'})});
  view.querySelectorAll('svg rect[rx]').forEach((r,k)=>{if(!r.closest('[aria-label="Últimas 8 semanas"]'))return;r.style.transformBox='fill-box';r.style.transformOrigin='bottom';anim(r,[{transform:'scaleY(0)'},{transform:'none'}],{duration:450,delay:k*40,easing:SPRING,fill:'backwards'})});
}
const STYLES={
  pulso:{screen:x=>`translateX(${x}px)`,card:'translateY(14px)',ms:320,ease:OUT},
  faiscas:{screen:x=>`translate(${x*.3}px,36px) scale(.97)`,card:'translateY(30px)',ms:340,ease:OUT},
  folhas:{screen:x=>`translateX(${x}px) rotate(${x/28}deg)`,card:'translateY(-18px) rotate(-2deg)',ms:460,ease:'cubic-bezier(.3,1.2,.4,1)'},
  neon:{screen:x=>`translateX(${x*2}px) skewX(${-x/9}deg)`,card:'translateX(48px) skewX(-8deg)',ms:280,ease:'cubic-bezier(.1,.9,.2,1)'},
  bolhas:{screen:x=>`translate(${x*.4}px,14px) scale(.92)`,card:'scale(.82)',ms:440,ease:SPRING},
  confete:{screen:x=>`translateX(${x*.5}px) scale(1.04)`,card:'scale(.94) rotate(1.5deg)',ms:380,ease:SPRING},
  ouro:{screen:x=>`translate(${x*.25}px,18px) scale(.985)`,card:'translateY(22px) scale(.98)',ms:480,ease:'cubic-bezier(.16,1,.3,1)'}
};
/* partículas ao marcar séries e ao concluir o treino */
const rand=(a,b)=>a+Math.random()*(b-a),pickOf=a=>a[Math.floor(Math.random()*a.length)];
function particle(x,y,w,h,style,frames,duration,delay=0){
  const el=document.createElement('i');el.className='p';el.setAttribute('aria-hidden','true');
  Object.assign(el.style,{width:w+'px',height:h+'px',margin:`${y-h/2}px 0 0 ${x-w/2}px`},style);document.body.appendChild(el);
  const a=anim(el,frames,{duration,delay,easing:'cubic-bezier(.2,.7,.4,1)',fill:'both'});
  a?a.onfinish=()=>el.remove():el.remove();
}
const at=(x,y,s=1,r=0)=>`translate(${x}px,${y}px) rotate(${r}deg) scale(${s})`;
function burst(x,y,big){
  if(calm.matches||document.querySelectorAll('.p').length>120)return;
  const kind=fxId(),n=big?26:12,k=big?1.7:1;
  if(kind==='pulso'){
    for(let i=0;i<(big?3:2);i++)particle(x,y,44,44,{borderRadius:'50%',border:'2px solid var(--acc)'},[{transform:'scale(.4)',opacity:1},{transform:`scale(${2.2*k})`,opacity:0}],550,i*120);
    return;
  }
  if(kind==='ouro'){
    particle(x,y,46,46,{borderRadius:'50%',border:'1.5px solid #f0d27a',boxShadow:'0 0 14px #d4af37aa'},[{transform:'scale(.3)',opacity:1},{transform:`scale(${2.1*k})`,opacity:0}],650);
    for(let i=0;i<(big?22:10);i++){const a=rand(0,Math.PI*2),d=rand(26,70)*k,cx=Math.cos(a)*d,cy=Math.sin(a)*d,s=rand(7,15);
      particle(x,y,s,s,{background:pickOf(['#f7e29a','#d4af37','#b8902c','#fff6d5']),clipPath:'polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%)'},[{transform:at(0,0,.2),opacity:1},{transform:at(cx,cy-18,1,90),opacity:1,offset:.5},{transform:at(cx*1.15,cy-d*.7,.2,200),opacity:0}],rand(750,1200),rand(0,110))}
    return;
  }
  for(let i=0;i<n;i++){
    const a=rand(0,Math.PI*2),d=rand(30,75)*k,cx=Math.cos(a)*d,cy=Math.sin(a)*d;
    if(kind==='faiscas'){const s=rand(3,7),c=pickOf(['#ffb02e','#ff7a33','#ffe59a']);particle(x,y,s,s,{borderRadius:'50%',background:c,boxShadow:`0 0 8px ${c}`},[{transform:at(0,0),opacity:1},{transform:at(cx*.8,-d*1.1),opacity:1,offset:.55},{transform:at(cx*1.1,-d*.4,.2),opacity:0}],rand(500,850))}
    else if(kind==='folhas'){const s=rand(9,15),r=rand(-180,180);particle(x,y,s,s*.65,{borderRadius:'0 100% 0 100%',background:pickOf(['#3ddc84','#9be15d','#1fa463'])},[{transform:at(0,0,.4),opacity:1},{transform:at(cx,-d*.5,1,r),opacity:1,offset:.35},{transform:at(cx+rand(-25,25),d*1.3,1,r*2.4),opacity:0}],rand(900,1400))}
    else if(kind==='neon'){const s=rand(4,8),c=pickOf(['#e65cff','#53e8ff','#fff']);particle(x,y,s,s,{background:c,boxShadow:`0 0 10px 2px ${c}`},[{transform:at(0,0),opacity:1},{transform:at(cx*1.5,cy*1.5,.3,90),opacity:0}],rand(350,620))}
    else if(kind==='bolhas'){const s=rand(7,18);particle(x,y,s,s,{borderRadius:'50%',border:'1.5px solid var(--acc)',background:'var(--soft)'},[{transform:at(0,0,.3),opacity:1},{transform:at(cx*.5+rand(-12,12),-d*.8),opacity:1,offset:.5},{transform:at(cx*.7,-d*1.8,1.25),opacity:0}],rand(800,1300),rand(0,120))}
    else{const r=rand(-200,200);particle(x,y,6,11,{borderRadius:'2px',background:pickOf(['#0a84ff','#ff453a','#ffd60a','#30d158','#bf5af2'])},[{transform:at(0,0),opacity:1},{transform:at(cx,cy-d*.6,1,r),opacity:1,offset:.45},{transform:at(cx*1.2,cy+d*.9,1,r*2),opacity:0}],rand(700,1100))}
  }
}
const burstAt=(el,big)=>{if(!el)return;const r=el.getBoundingClientRect();burst(r.left+r.width/2,r.top+r.height/2,big)};
function shine(el,delay){
  if(calm.matches||!el.animate)return;
  const glint=document.createElement('i');glint.setAttribute('aria-hidden','true');
  Object.assign(glint.style,{position:'absolute',inset:'0',borderRadius:'inherit',pointerEvents:'none',background:'linear-gradient(105deg,transparent 40%,#f7e29a38 50%,transparent 60%) no-repeat',backgroundSize:'300% 100%',backgroundPosition:'100% 0'});
  el.style.position='relative';el.appendChild(glint);
  const a=anim(glint,[{backgroundPosition:'100% 0'},{backgroundPosition:'0% 0'}],{duration:900,delay,easing:'ease-in-out',fill:'both'});
  a?a.onfinish=()=>glint.remove():glint.remove();
}
/* entrada de tela: abas deslizam para o lado da aba; avançar vem da direita; voltar, da esquerda */
function enter(old,now,back){
  const a=ROOTS.indexOf(old.tab),b=ROOTS.indexOf(now.tab);
  const dx=a>=0&&b>=0?Math.sign(b-a)*36:(back||(now.n||0)<(old.n||0))?-44:44;
  const st=STYLES[fxId()];
  if(old.tab!==now.tab||old.id!==now.id||old.ex!==now.ex){from(view,st.screen(dx),{duration:st.ms,easing:st.ease});from(title,'translateY(8px)',260)}
  [...view.children].slice(0,7).forEach((el,k)=>from(el,st.card,{duration:st.ms+20,delay:40+k*40,easing:st.ease,fill:'backwards'}));
  if(fxId()==='ouro')[...view.children].slice(0,7).forEach((el,k)=>{if(el.classList.contains('card'))shine(el,120+k*70)});
  if(now.tab==='summary'&&old.tab!=='summary')[[.5,.22],[.2,.4],[.8,.36]].forEach(([x,y],k)=>setTimeout(()=>burst(innerWidth*x,innerHeight*y,true),250+k*230));
  view.querySelectorAll('.pr').forEach((el,k)=>anim(el.querySelector('svg'),[{transform:'scale(0) rotate(-90deg)'},{transform:'none'}],{duration:500,delay:250+k*120,easing:SPRING,fill:'backwards'}));
  drawCharts();
}
const wrap=(name,fn)=>{const o=actions[name];actions[name]=d=>fn(o,d)};
const q=(a,d)=>view.querySelector(`[data-a="${a}"]`+['i','j','id'].filter(k=>d[k]!==undefined).map(k=>`[data-${k}="${CSS.escape(d[k])}"]`).join(''));
const top_=el=>el.getBoundingClientRect().top;
/* reordenar: os dois cartões trocam de lugar à vista */
for(const a of ['smove','emove','dup_'])wrap(a,(o,d)=>{
  const list=()=>[...new Set([...view.querySelectorAll(a==='smove'?'[data-a=xmenu],[data-a=xopen]':`[data-a="${a}"]`)].map(b=>b.closest('.card')))];
  const i=+d.i,j=i+ +d.n,before=list().map(top_);o(d);
  const after=list();if(!after[j])return;
  const x=before[i]-top_(after[j]),y=before[j]-top_(after[i]);
  after[j].style.position='relative';after[j].style.zIndex=1;
  anim(after[j],[{transform:`translateY(${x}px) scale(1)`},{transform:`translateY(${x/2}px) scale(1.03)`},{transform:'none'}],380);
  anim(after[i],[{transform:`translateY(${y}px)`},{transform:'none'}],380);
});
/* excluir: o cartão sai deslizando e os de baixo sobem */
for(const a of ['xdel','edel','ddel','spdel','mdel','hdel'])wrap(a,(o,d)=>{
  const card=(q(a,d)||(a==='xdel'&&q('xmenu',d)))?.closest('.card');if(!card)return o(d);
  const r=card.getBoundingClientRect(),k=[...view.children].indexOf(card),ghost=card.cloneNode(true);
  [ghost,...ghost.querySelectorAll('*')].forEach(el=>[...el.attributes].forEach(t=>{if(t.name==='id'||t.name.startsWith('data-'))el.removeAttribute(t.name)}));
  o(d);
  if(calm.matches)return;
  Object.assign(ghost.style,{position:'fixed',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',margin:0,overflow:'hidden',zIndex:4,pointerEvents:'none'});
  ghost.setAttribute('aria-hidden','true');ghost.inert=true;document.body.appendChild(ghost);
  const out=anim(ghost,[{opacity:1,transform:'none'},{opacity:0,transform:'translateX(-70%) scale(.96)'}],{duration:260,easing:'ease-in',fill:'forwards'});
  out?out.onfinish=()=>ghost.remove():ghost.remove();
  if(k>=0)[...view.children].slice(k).forEach(el=>anim(el,[{transform:`translateY(${r.height+12}px)`},{transform:'none'}],{duration:320,delay:100,fill:'backwards'}));
});
wrap('check',(o,d)=>{
  o(d);const b=q('check',d);
  if(!b){const c=view.querySelector(`[data-a=xopen][data-i="${d.i}"]`);if(c)burstAt(c);return}
  if(!b.classList.contains('done'))return;
  anim(b,[{transform:'scale(.7)'},{transform:'scale(1.28)'},{transform:'scale(1)'}],380);
  anim(b.querySelector('path'),[{strokeDasharray:'24',strokeDashoffset:24},{strokeDasharray:'24',strokeDashoffset:0}],320);
  burstAt(b);
  view.querySelectorAll(`input[data-i="${d.i}"][data-j="${d.j}"]`).forEach(x=>anim(x,[{transform:'scale(1)'},{transform:'scale(1.07)'},{transform:'scale(1)'}],300));
});
wrap('sadd',(o,d)=>{o(d);const g=q('sadd',d).closest('.card').querySelector('.sets');[...g.children].slice(-5).forEach((el,k)=>from(el,'translateY(-10px) scale(.9)',{delay:k*25,fill:'backwards'}))});
wrap('useup',(o,d)=>{o(d);view.querySelectorAll(`input[data-f=w][data-i="${d.i}"]`).forEach((x,k)=>anim(x,[{transform:'scale(1)',backgroundColor:css('--acc')+'66'},{transform:'scale(1.1)'},{transform:'scale(1)'}],{duration:420,delay:k*60}))});
for(const [a,last] of [['enew','edel']])wrap(a,async(o,d)=>{
  const count=()=>view.querySelectorAll(`[data-a="${last}"]`).length,n=count();await o(d);
  if(count()>n){const c=[...view.querySelectorAll(`[data-a="${last}"]`)].pop().closest('.card');c.scrollIntoView({block:'center',behavior:calm.matches?'auto':'smooth'});from(c,'scale(.9)',{duration:380,easing:SPRING})}
});
wrap('xadd',async(o,d)=>{
  const n=S.draft?.ex.length;await o(d);
  const c=view.querySelector('[data-a=xmenu]')?.closest('.card');
  if(c&&S.draft.ex.length>n){c.scrollIntoView({block:'center',behavior:calm.matches?'auto':'smooth'});from(c,'scale(.9)',{duration:380,easing:SPRING})}
});
/* abrir e fechar um treino do histórico */
wrap('toggle',(o,d)=>{
  const h0=q('toggle',d).closest('.card').offsetHeight;o(d);
  const c=q('toggle',d).closest('.card');c.style.overflow='hidden';
  const x=anim(c,[{height:h0+'px'},{height:c.offsetHeight+'px'}],300);if(x)x.onfinish=()=>c.style.overflow='';
});
wrap('wcheck',(o,d)=>{o(d);const b=q('wcheck',d);if(b?.classList.contains('done'))burstAt(b)});
wrap('metric',(o,d)=>{o(d);drawCharts()});
wrap('month',(o,d)=>{o(d);from(view.querySelector('.cal'),`translateX(${30*d.n}px)`,280)});
wrap('pick',(o,d)=>{o(d);anim(q('pick',d),[{transform:'scale(.7)'},{transform:'scale(1)'}],{duration:320,easing:SPRING})});
