'use strict';
/* ---------- exercícios unilaterais: w/r é o lado esquerdo, w2/r2 o direito ---------- */
const isUni=name=>!!S.uni?.[norm(name)];
/* cada lado vira uma "série" para volume, recordes e gráficos */
const sides=t=>t.r2!=null?[t,{...t,w:t.w2,r:t.r2}]:[t];
/* para sugerir carga vale o lado que fez menos */
const weaker=t=>t.r2!=null?{...t,w:Math.max(t.w||0,t.w2||0),r:Math.min(t.r,t.r2)}:t;
const sideText=t=>t.r2!=null?`${fw(t.w)} × ${t.r} / ${fw(t.w2)} × ${t.r2}`:`${fw(t.w)} × ${t.r}`;
Object.assign(actions,{
  uni(d){
    const inSession=V.tab==='session',e=inSession?S.draft.ex[d.i]:curDay().ex[d.i],k=norm(e.name);
    S.uni=S.uni||{};
    if(S.uni[k])delete S.uni[k];
    else{
      S.uni[k]=true;
      S.draft?.ex.filter(x=>norm(x.name)===k).forEach(x=>x.sets.forEach(t=>{if(t.ok||t.w!==''||t.r!==''){t.w2=t.w;t.r2=t.r}}));
    }
    save();render();
  }
});
