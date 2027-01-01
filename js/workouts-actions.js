'use strict';
/* ---------- menu da série, superséries e aparelho ocupado ---------- */
function afterCheck(i,j){
  const D=S.draft,e=D.ex[i],next=e.sets[j+1],stop=()=>{delete D.restEnd;tick()};
  if(isMini(next)&&!next.ok){
    if(next.k==='d'){if(next.w===''&&!last(e.name)?.sets[j+1]){next.w=fmt(dropLoad(num(e.sets[j].w)||0));if(isUni(e.name))next.w2=fmt(dropLoad(num(e.sets[j].w2??e.sets[j].w)||0))}stop()}
    else if(restOf(e.name))startRest(e.name,MINIREST[next.k]);
    return;
  }
  const b=D.ex[i+1],done=x=>work(x.sets).filter(t=>t.ok).length;
  if(e.ss&&b&&done(b)<done(e)&&work(b.sets).length>=done(e)){stop();toast('Agora: '+b.name);return}
  startRest(e.name);
}
function alternatives(e){
  const base=libFind(e.orig||e.name),main=regionsOf(e.orig||e.name)[0][0];if(!main)return[];
  const used=new Set(S.draft.ex.map(x=>norm(libFind(x.name)?.[0]??x.name))),mine=new Set(exNames().map(n=>norm(libFind(n)?.[0]??n)));
  const word=x=>norm(x).split(' ')[0],eq=base&&equipOf(base),family=word(base?base[0]:e.orig||e.name);
  return LIB.filter(x=>!used.has(norm(x[0]))&&regionsOf(x[0])[0].includes(main))
    .map(x=>[x,(word(x[0])===family?3:0)+(equipOf(x)!==eq?2:0)+(mine.has(norm(x[0]))?1:0)])
    .sort((a,b)=>b[1]-a[1]).slice(0,4).map(a=>a[0]);
}
Object.assign(actions,{
  async setmenu(d){
    pinEx(+d.i);
    const e=S.draft.ex[d.i],j=+d.j,t=e.sets[j],opts=[];
    if(!isMini(t))opts.push([t.k==='f'?'Série normal':'Marcar: até a falha','fail'],['+ Drop set','d'],['+ Cluster','c'],['+ Myo-reps','m'],['+ Rest-pause','r']);
    else opts.push(['Mais uma mini-série',t.k],['Virar série normal','normal']);
    opts.push(['Remover esta série','del'],['Cancelar','']);
    const a=await ask('Opções da série','Drop: menos carga, sem descanso. Cluster: pausas de 20 s. Myo-reps: perto da falha, depois pausas de 15 s. Rest-pause: 20 s e continua.',opts.map(o=>[o[0],o[1]==='del'?'del':'']));
    const what=opts[a.i][1];if(!what||S.draft?.ex[d.i]!==e)return;
    if(what==='fail'){if(t.k==='f')delete t.k;else t.k='f'}
    else if(what==='normal')delete t.k;
    else if(what==='del'){const back=take(e.sets,j);save();render();toast('Série removida',back);return}
    else{
      let at=j+1;while(isMini(e.sets[at]))at++;
      const prev=e.sets[at-1],p=last(e.name)?.sets[at-1],w=prev.w!==''?num(prev.w):p?uw(p.w):0;
      e.sets.splice(at,0,{w:w?fmt(what==='d'?dropLoad(w):w):'',r:'',ok:false,k:what});
    }
    save();render();
  },
  sslink(d){
    const e=S.draft.ex[d.i];e.ss=!e.ss;save();render();
    if(e.ss)toast('Superset: o descanso vem depois do último');
  },
  async busy(d){
    const e=S.draft.ex[d.i],alts=alternatives(e);
    if(!alts.length){await ask('Sem sugestões','Não achei um substituto para este exercício. Use “Trocar exercício” para escolher pelo nome.',[['Ok','pri']]);return}
    const a=await ask('Aparelho ocupado','Mesmo músculo principal. A sua rotina não muda.',alts.map(x=>[tr(x[0])+' · '+tr(equipOf(x))]).concat([['Cancelar']]));
    if(a.i>=alts.length||S.draft?.ex[d.i]!==e)return;
    const name=alts[a.i][0],done=e.sets.filter(t=>t.ok);
    if(!done.length){
      e.orig=e.orig||e.name;e.name=name;if(norm(e.orig)===norm(name))delete e.orig;
      delete e.warm;delete e.up;e.sets.forEach(t=>{t.w=''});
    }else{
      const left=Math.max(1,work(e.sets).length-work(done).length);
      e.planN=e.planN??work(e.sets).length;e.planKinds=e.planKinds??e.sets.map(t=>t.k||'');e.planSS=e.planSS??!!e.ss;
      const next={name,reps:e.reps,sets:mkSets(name,left),n:left,temp:true,ss:e.ss};
      e.sets=done;e.ss=false;S.draft.ex.splice(+d.i+1,0,next);pinEx(+d.i+1);
    }
    save();render();toast(tr(name)+' ✓');
  },
  unbusy(d){const e=S.draft.ex[d.i];e.name=e.orig;delete e.orig;delete e.warm;e.sets.forEach(t=>{if(!t.ok)t.w=''});save();render()},
  dss(d){const e=curDay().ex[d.i];e.ss=!e.ss;save();render()}
});
