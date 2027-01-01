'use strict';
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');if(!b||modal.contains(b))return;
  actions[b.dataset.a](b.dataset);
});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('[role=button][data-a]')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
/* digitação: atualiza o estado sem redesenhar a tela */
document.addEventListener('input',e=>{
  const t=e.target,d=t.dataset;
  if(d.rv!==undefined){
    const R=IMP.review;if(!R)return;
    if(d.rv==='split')R.name=t.value;else if(d.rv==='use')R.use=t.checked;else if(d.rv==='day')R.days[d.i].name=t.value;
    else{R.days[d.i].ex[d.j][d.rv]=t.value;if(d.rv==='reps')t.closest('.card').querySelectorAll('[data-a=rvreps]').forEach(b=>b.classList.toggle('pri',b.dataset.v===t.value))}
  }
  else if(t.id==='lsearch'){V.q=t.value;history.replaceState(V,'');document.getElementById('liblist').innerHTML=libList()}
  else if(t.id==='iname'){IMP.name=t.value}
  else if(t.id==='itext'){IMP.text=t.value;document.getElementById('prev').innerHTML=preview()}
  else if(t.id==='iuse'){IMP.use=t.checked}
  else if(d.f){
    const s=S.draft.ex[d.i].sets[d.j];s[d.f]=t.value.trim();
    if(s.ok){s.ok=false;delete s.rir;delete s.ask;t.parentNode.querySelectorAll('.rir').forEach(x=>{if(x.querySelector(`[data-i="${d.i}"][data-j="${d.j}"]`))x.remove()});t.parentNode.querySelectorAll(`[data-i="${d.i}"][data-j="${d.j}"]`).forEach(x=>x.classList.remove('done'))}
    save();
  }else if(d.note!==undefined){S.notes[norm(S.draft.ex[d.note].name)]=t.value;save()}
  else if(d.sname!==undefined){if(t.value.trim()){curSplit().name=t.value.trim();save()}}
  else if(d.dname!==undefined){if(t.value.trim()){curDay().name=t.value.trim();title.textContent=t.value;save()}}
  else if(d.inc!==undefined){const n=num(t.value);if(n!=null&&n<=50){if(isLb())S.incLb=n;else S.inc=n;save()}}
  else if(d.rsecs!==undefined){const n=parseInt(t.value,10);if(n>=0&&n<=900){S.restSecs=n;save()}}
  else if(d.wstep!==undefined){const n=parseInt(t.value,10),k=+d.k;if(k?n>=1&&n<=30:n>=0&&n<=95){const a=warmSteps().map(x=>[...x]);a[d.wstep][k]=n;S.warmSteps=a;save()}}
  else if(d.ex==='sets'){const n=parseInt(t.value,10);if(n>=1&&n<=20){const x=curDay().ex[d.i];if(x.kinds)x.kinds=deriveKinds(techOf(x.kinds),n);x.sets=n;save()}}
  else if(d.ex==='reps'){curDay().ex[d.i].reps=t.value.trim();save()}
});
document.addEventListener('change',async e=>{
  const t=e.target,d=t.dataset;
  if(d.tech!==undefined){const x=curDay().ex[d.tech];if(t.value)x.kinds=deriveKinds(t.value,x.sets);else delete x.kinds;save();return}
  if(d.muscle!==undefined){S.muscles[norm(d.muscle)]=t.value;save();render();return}
  if(d.wd!==undefined){const s=curSplit();s.week=Array.from({length:7},(_,i)=>s.week?.[i]||'');s.week[d.wd]=t.value;save();return}
  if(d.ex==='name'){
    const x=curDay().ex[d.i],n=t.value.trim(),old=x.name;
    if(!n){t.value=old;return}
    x.name=n;await rename(old,n);save();
  }else if(d.ex==='sets'){t.value=curDay().ex[d.i].sets}
  else if(d.h){
    const s=S.sessions.find(s=>s.id===d.id),set=s.ex[d.i].sets[d.j],n=num(t.value);
    const isW=d.h[0]==='w';
    if(n==null||(!isW&&(n<1||!Number.isInteger(n)))){t.value=isW?fw(set[d.h]):fmt(set[d.h]);return}
    set[d.h]=isW?toKg(n):n;s.mod=Date.now();save();pushSession(s);
  }
});
document.getElementById('photo').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{
    const img=await createImageBitmap(f),c=document.createElement('canvas'),m=Math.min(img.width,img.height);c.width=c.height=192;
    c.getContext('2d').drawImage(img,(img.width-m)/2,(img.height-m)/2,m,m,0,0,192,192);
    S.profile={...S.profile,photo:c.toDataURL('image/jpeg',.82)};save();render();
  }catch(err){ask('Não deu para abrir a foto','Tente outra imagem.',[['Ok','pri']])}
};
for(const id of ['cam','pics'])document.getElementById(id).onchange=e=>{const f=[...e.target.files];e.target.value='';scanFiles(f)};
document.getElementById('txt').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  if(f.size>100000){ask('Arquivo grande demais','Escolha um arquivo de texto só com o treino.',[['Ok','pri']]);return}
  IMP.text=await f.text();if(!IMP.name)IMP.name=f.name.replace(/\.txt$/i,'').slice(0,60);render();
};
