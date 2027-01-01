'use strict';
/* ---------- resumo do mês ---------- */
function monthData(offset){
  const from_=new Date();from_.setDate(1);from_.setHours(0,0,0,0);from_.setMonth(from_.getMonth()+offset);
  const to=new Date(from_);to.setMonth(to.getMonth()+1);
  const list=S.sessions.filter(s=>s.date>=from_.getTime()&&s.date<to.getTime()),lifts=list.filter(s=>!s.cardio),cardio=list.filter(s=>s.cardio);
  const muscles={},records=[];
  lifts.forEach(s=>{
    s.ex.forEach(e=>{const m=muscleOf(e.name),n=work(e.sets).length;if(n&&MUSCLES.includes(m))muscles[m]=(muscles[m]||0)+n});
    prsOf(s.ex,S.sessions.filter(x=>x.date<s.date)).forEach(p=>records.push(p));
  });
  const sum=(a,f)=>a.reduce((n,s)=>n+f(s),0);
  return{name:from_.toLocaleDateString(LOCALE,{month:'long',year:'numeric'}),key:from_.getFullYear()+'-'+String(from_.getMonth()+1).padStart(2,'0'),
    count:list.length,lifts:lifts.length,days:new Set(list.map(s=>new Date(s.date).toDateString())).size,
    mins:sum(list,mins),volume:sum(lifts,volume),sets:sum(lifts,nsets),cmin:cardioMinutes(cardio),km:Math.round(sum(cardio,s=>s.cardio.dist||0)*10)/10,
    records,muscles:Object.entries(muscles).sort((a,b)=>b[1]-a[1]).slice(0,4)};
}
const hoursText=m=>m<60?m+' min':`${Math.floor(m/60)} h ${m%60} min`;
function drawMonth(d){
  const{c,write,tiles}=poster();
  write('Resumo do mês',80,240,css('--mut'),38);
  write(d.name[0].toUpperCase()+d.name.slice(1),80,320,css('--txt'),72,800);
  tiles([['Treinos',d.count],['Dias ativos',d.days],['Tempo',hoursText(d.mins)],['Volume',fbig(d.volume)+' '+U()],['Séries',d.sets],['Cardio',d.cmin+' min']],370);
  let y=780;
  if(d.muscles.length){
    write('MÚSCULOS MAIS TREINADOS',80,y,css('--acc'),30,800);y+=58;
    const max=d.muscles[0][1];
    d.muscles.forEach(([m,n])=>{write(m,80,y,css('--txt'),36,500,300);const g=c.getContext('2d');g.fillStyle=css('--card');g.fillRect(400,y-24,480,24);g.fillStyle=css('--acc');g.fillRect(400,y-24,480*n/max,24);write(n,1000,y,css('--mut'),34,400,100,'right');y+=62});
  }
  if(d.records.length){
    y+=30;write(d.records.length===1?'1 RECORDE NO MÊS':`${d.records.length} RECORDES NO MÊS`,80,y,css('--gold'),30,800);y+=54;
    d.records.slice(-3).reverse().forEach(([n,t])=>{write('★ '+n+' · '+t,80,y,css('--txt'),34,500);y+=52});
  }
  if(d.km){write('Distância no cardio: '+fmt(d.km)+' km',80,1300,css('--mut'),32)}
  return c;
}
screens.month=()=>{
  const off=Math.min(0,V.mo||0),d=monthData(off);
  return{title:'Resumo do mês',act:backBtn('progress'),html:`<div class="card row">${btn('mstep',ic('left'),'ic','data-n="-1"','Mês anterior')}<h2 class="grow" style="text-align:center">${d.name[0].toUpperCase()+d.name.slice(1)}</h2>${btn('mstep',ic('right'),'ic',`data-n="1"${off?'':' disabled style="opacity:.3"'}`,'Próximo mês')}</div>
  ${d.count?`<img alt="Resumo do mês" src="${drawMonth(d).toDataURL('image/png')}" style="width:100%;border-radius:20px;border:1px solid var(--line)">${btn('mshare','Compartilhar imagem','pri wide')}`:empty('cal','Nenhum treino neste mês')}`};
};
Object.assign(actions,{
  mstep(d){V.mo=Math.min(0,(V.mo||0)+ +d.n);history.replaceState(V,'');render()},
  mshare(){const d=monthData(Math.min(0,V.mo||0));shareImage(drawMonth(d),'carga-resumo-'+d.key+'.png')},
  yt(d){if(navigator.onLine===false){toast('Sem internet. O vídeo precisa de conexão.');return}const x=libFind(d.id);open('https://www.youtube.com/results?search_query='+encodeURIComponent(tr('como fazer')+' '+(x?libName(x):d.id)),'_blank','noopener')}
});
