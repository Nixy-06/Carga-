'use strict';
/* ---------- músculos: palpite pelo nome; a pessoa pode corrigir ---------- */
const MUSCLES=['Peito','Costas','Ombros','Bíceps','Tríceps','Quadríceps','Posterior','Glúteos','Adutores','Panturrilha','Abdômen','Antebraço','Outros'];
const GUESS=[
  [/antebra|punho|wrist|rosca inversa/,'Antebraço'],[/lombar|hiperextens|extens[ãa]o de tronco/,'Costas'],
  [/panturr|g[eê]meos|calf/,'Panturrilha'],[/abdutor/,'Glúteos'],[/adutor/,'Adutores'],
  [/gl[uú]te|hip thrust|p[eé]lvica|coice/,'Glúteos'],
  [/flexora|leg curl|stiff|rdl|romeno|good morning|nordic|terra|deadlift/,'Posterior'],
  [/extensora|leg press|agachamento|squat|hack|afundo|avan[çc]o|passada|b[uú]lgaro/,'Quadríceps'],
  [/abdom|prancha|crunch|infra/,'Abdômen'],
  [/tr[ií]ceps|testa|franc[eê]s|mergulho|paralela/,'Tríceps'],
  [/rosca|curl|preacher|scott|martelo|b[ií]ceps/,'Bíceps'],
  [/reverse|inverso|face ?pull|eleva[çc][ãa]o (lateral|frontal)|desenvolvimento|militar|arnold|ombro|remada alta|shoulder/,'Ombros'],
  [/remada|puxada|pulldown|pull[- ]?up|barra fixa|serrote|pull ?over|encolhimento|row|costas|graviton/,'Costas'],
  [/supino|crucifixo|peck|cross ?over|flex[ãa]o|chest|voador|peito/,'Peito']
];
const muscleOf=name=>{const n=norm(name),k=norm(libFind(name)?.[0]??name);return S.muscles[n]||GUESS.find(([re])=>re.test(k))?.[1]||'Outros'};
function weekMuscles(back){
  const start=shift(weekStart(Date.now()),-7*back).getTime(),m={};
  S.sessions.filter(s=>weekStart(s.date).getTime()===start).forEach(s=>s.ex.forEach(e=>{const k=muscleOf(e.name);m[k]=(m[k]||0)+work(e.sets).length}));
  return m;
}
/* ---------- estagnação: 3 treinos seguidos sem passar o melhor anterior, há 2 semanas ou mais ---------- */
function stall(name){
  const p=points(name).filter(x=>!x.deload);if(p.length<4)return null;
  const byW=p.some(x=>x.w>0),val=x=>byW?x.rm:x.r,last=p[p.length-1];
  const best=Math.max(...p.map(val)),first=p.findIndex(x=>val(x)>=best-0.001);
  if(p.length-1-first<3||Date.now()-last.date>45*864e5)return null;
  const weeks=Math.floor((last.date-p[first].date)/(7*864e5));
  return weeks>=2?{weeks,byW}:null;
}
const stallTip=s=>s.byW?'Tente uma repetição a mais, ou reduza cerca de 10% da carga e suba de novo.':'Tente uma série a mais ou uma variação mais difícil.';
/* ---------- marcos: o volume em coisas do dia a dia (pesos aproximados) ---------- */
const THINGS=[[150000,'baleia-azul','baleias-azuis'],[30000,'baleia jubarte','baleias jubarte'],[12000,'ônibus','ônibus'],[5000,'elefante','elefantes'],[1000,'carro popular','carros populares'],[500,'boi','bois'],[150,'moto','motos'],[70,'pessoa adulta','pessoas adultas']];
function asThing(kg){
  const t=THINGS.find(x=>kg>=x[0]);if(!t)return '';
  const n=Math.floor(kg/t[0]*10)/10;
  return `${fmt(n)} ${n<2?t[1]:t[2]}`;
}
function milestoneCard(){
  const m=new Date();m.setDate(1);m.setHours(0,0,0,0);
  const month=S.sessions.filter(s=>s.date>=m.getTime()).reduce((a,s)=>a+volume(s),0),all=S.sessions.reduce((a,s)=>a+volume(s),0);
  if(!asThing(all))return '';
  const next=[...THINGS].reverse().find(x=>x[0]>all);
  return `<div class="card"><div class="mut">Neste mês você levantou</div><h2 style="font-size:24px">${fbig(month)} ${U()}</h2>${asThing(month)?`<div>Cerca de ${asThing(month)}.</div>`:''}<div class="mut" style="margin-top:6px">No total: ${fbig(all)} ${U()}, cerca de ${asThing(all)}.</div>${next?`<div class="bar"><i style="width:${all/next[0]*100}%"></i></div><div class="mut">Próximo marco: 1 ${next[1]}</div>`:''}</div>`;
}
/* ---------- mapa do corpo: regiões; série direta conta 1 e indireta 0,5 (contagem fracionada) ---------- */
const REGIONS={chestUp:'Peitoral superior',chest:'Peitoral médio e inferior',deltF:'Ombro anterior',deltS:'Ombro lateral',deltR:'Ombro posterior',traps:'Trapézio superior',trapsMid:'Trapézio médio e inferior',upperBack:'Romboides',infra:'Infraespinal',teres:'Redondo maior',lats:'Dorsais',lowBack:'Lombar',biceps:'Bíceps',triceps:'Tríceps',forearm:'Antebraço',abs:'Abdômen',obliques:'Oblíquos',glutes:'Glúteos',quads:'Quadríceps',adductors:'Adutores',hams:'Posterior de coxa',calves:'Panturrilha'};
/* [regiões principais, regiões auxiliares] a partir do músculo do exercício (respeita a correção manual) e do nome */
function regionsOf(name){
  const n=norm(libFind(name)?.[0]??name),has=re=>re.test(n);
  switch(muscleOf(name)){
    case 'Peito':return [[has(/inclinad|incline/)?'chestUp':'chest'],[has(/inclinad|incline/)?'chest':'chestUp','deltF',...(has(/crucifixo|peck|cross|voador/)?[]:['triceps'])]];
    case 'Ombros':
      if(has(/reverse|inverso|face ?pull|posterior/))return [['deltR'],['upperBack','trapsMid',...(has(/face ?pull/)?['infra']:[])]];
      if(has(/lateral|remada alta/))return [['deltS'],['traps']];
      if(has(/frontal/))return [['deltF'],[]];
      if(has(/desenvolvimento|militar|arnold|press/))return [['deltF'],['deltS','triceps']];
      return [['deltS'],[]];
    case 'Costas':
      if(has(/lombar|hiperextens|extens[ãa]o de tronco/))return [['lowBack'],['glutes','hams']];
      if(has(/encolhimento|shrug/))return [['traps'],['forearm']];
      if(has(/pull ?over/))return [['lats'],['chest','teres']];
      if(has(/puxada|pulldown|pull[- ]?up|barra fixa|graviton/))return [['lats'],['teres','upperBack','biceps']];
      return [['upperBack','lats'],['biceps','deltR','trapsMid','teres']];
    case 'Bíceps':return [['biceps'],['forearm']];
    case 'Tríceps':return [['triceps'],has(/mergulho|paralela/)?['chest','deltF']:[]];
    case 'Antebraço':return [['forearm'],[]];
    case 'Quadríceps':return [['quads'],has(/extensora/)?[]:['glutes','adductors']];
    case 'Posterior':
      if(has(/terra|deadlift/)&&!has(/stiff|rdl|romeno/))return [['hams','glutes'],['lowBack','quads','traps']];
      return [['hams'],has(/flexora|leg curl|nordic/)?[]:['glutes','lowBack']];
    case 'Glúteos':return [['glutes'],has(/abdutor|coice/)?[]:['hams']];
    case 'Adutores':return [['adductors'],[]];
    case 'Panturrilha':return [['calves'],[]];
    case 'Abdômen':return has(/obliqu|russ|lateral|woodchop|lenhador/)?[['obliques'],['abs']]:[['abs'],['obliques']];
  }
  return [[],[]];
}
/* por região: séries da semana, exercícios que contaram e o último dia em que foi treinada */
function regionData(){
  const out={},from_=weekStart(Date.now()).getTime();
  Object.keys(REGIONS).forEach(k=>out[k]={sets:0,ex:{},last:0});
  S.sessions.forEach(s=>s.ex.forEach(e=>{
    if(!e.sets.length)return;
    regionsOf(e.name).forEach((list,i)=>list.forEach(k=>{
      const r=out[k],v=work(e.sets).length*(i?.5:1);r.last=Math.max(r.last,s.date);
      if(weekStart(s.date).getTime()===from_){r.sets+=v;r.ex[e.name]=(r.ex[e.name]||0)+v}
    }));
  }));
  return out;
}
const setsText=n=>`${fmt(n)} ${n===1?'série':'séries'}`;
const daysAgo=t=>Math.max(0,Math.round((new Date().setHours(0,0,0,0)-new Date(t).setHours(0,0,0,0))/864e5));
const agoText=t=>!t?'ainda não treinado':daysAgo(t)===0?'treinado hoje':daysAgo(t)===1?'treinado ontem':`treinado há ${daysAgo(t)} dias`;
const SHAPES={
  body:'M60 34 L53 34 C52 40 46 42 38 43 C30 45 26 51 26 60 C25 70 22 80 21 90 C17 100 15 115 12 128 C9 134 9 142 13 143 C17 143 19 136 20 130 C24 118 29 106 30 96 C33 86 35 76 37 70 C40 80 45 88 45 97 C44 105 41 110 41 120 C39 135 42 156 46 170 C43 180 42 192 45 205 C47 215 49 222 49 230 C46 235 44 240 49 240 L56 240 C58 236 56 232 56 228 C57 215 59 200 57 185 C56 178 56 173 57 168 C59 150 59 135 60 122 Z',
  front:{
    traps:['M53 35 C52 39 49 41 43 42.5 L54 42 Z'],
    chestUp:['M59 43.5 L47 43.5 C43 45 40 47 39 51 C46 50 53 51 59 53 Z'],
    chest:['M59 54.5 C52 52 45 52 38.5 53 C38 60 41 65 46 66.5 C52 68 57 66 59 64 Z'],
    deltF:['M45 43 C39 45 36 49 35 55 C34.5 59 35.5 61 37 60 C38 54 40 49 45 43 Z'],
    deltS:['M38 44 C31 45 27 51 27 59 C27 63 29 65 30.5 63 C32 55 34 49 38 44 Z'],
    biceps:['M31 65 C27 71 25 80 25 87 C27 91 31 90 32.5 86 C35 79 36 71 35.5 64 C34 62.5 32 63 31 65 Z'],
    forearm:['M24 92 C20 100 17 113 15 126 L19 128.5 C23 117 28 106 30 95 C28 91 26 90 24 92 Z'],
    abs:['M51.5 68 H58.8 V76 H51.5 Z','M51.5 78 H58.8 V86 H51.5 Z','M51.5 88 H58.8 V96 H51.5 Z','M52 98 H58.8 V113 C55 111 53 105 52 98 Z'],
    obliques:['M40 70 C43 70 47 69 49.5 68 C49 80 49.5 95 51 110 L45.5 108 C45 104 46.5 100 46 95 C45 86 41.5 79 40 70 Z'],
    quads:['M43 114 C40 130 42 150 47 164 C49.5 155 49 135 48.5 120 Z','M49.5 119 C51 133 51.5 150 49.5 165 C52 170 55.5 168 56 161 C56 147 53 130 49.5 119 Z'],
    adductors:['M51.5 116 L59 122 C59 133 57.5 143 55.8 150 C55.5 138 54 127 51.5 116 Z'],
    calves:['M46 177 C43 187 44 200 48 213 C49.5 201 49 188 48 177 Z','M51.5 177 C55.5 185 57 197 54 210 C51.5 199 50.5 188 51.5 177 Z']},
  back:{
    traps:['M59 30 C56 38 50 42 40 44 C46 45.5 52 46.5 59 46.5 Z'],
    trapsMid:['M59 48 L48 46.8 C52 53 56 64 59 78 Z'],
    deltR:['M39 45.5 C32 46 29 51 28.5 58 C28.5 63 30 65 32 63 C34 57 38 53 43 49.5 Z'],
    deltS:['M36 44.5 C30 46 26.5 52 26.5 60 L27.5 63 C27.5 55 30 49 36 44.5 Z'],
    upperBack:['M45.5 47.5 C50 54 54.5 63 57.5 73 L52.5 67 C51.5 60 49.5 53 45.5 47.5 Z'],
    infra:['M44 49.5 C41 51.5 38 54 37.5 58 C41.5 59.5 46 60 50 59.5 C48.8 55.5 47 52 44 49.5 Z'],
    teres:['M37.5 59.8 C39 63.5 44 66.5 51.5 68 L50.5 61 C46 61.5 41.5 61 37.5 59.8 Z'],
    lats:['M37.3 63.5 C38 73 42 84 48.5 93 L58 84 C58.5 78 57.5 74 56.5 70.5 C50 69.5 42 67 37.3 63.5 Z'],
    lowBack:['M52 91 L59 84.500 L59 107 L50 105 C49 100 50 95 52 91 Z'],
    triceps:['M31.500 64 C27 70 24 81 24 89 C26.500 93 30 92 32 87 C35 80 36.500 72 36 64 C34.500 62.500 32.500 62.500 31.500 64 Z'],
    forearm:['M24 93 C20 101 17 114 15 126 L19 128.500 C23 117 28 106 30 96 C28 92 26 91 24 93 Z'],
    glutes:['M59 110 C50 105 43 111 42 120 C42 130 50 134 59 129 Z'],
    hams:['M43 134 C41 146 43.500 158 47 168 C50 158 50 145 49 134.500 Z','M50.500 134.500 C51 146 52 158 55 167 C57 156 58.500 145 57.500 133.500 Z'],
    calves:['M46.500 175 C42 184 43 197 49 205 C50.500 195 50.500 184 49.500 175 Z','M51.500 175 C56 182 57.500 195 51.500 205 C50.500 195 50.500 184 51.500 175 Z']}
};
/* dias treinados seguidos; descanso planejado não quebra, e o dia de hoje ainda está em aberto */
function streak(){
  const t=trainedSet(),w=sched();if(!t.size)return 0;
  const first=new Date(Math.min(...S.sessions.map(s=>s.date)));first.setHours(0,0,0,0);
  let d=new Date();d.setHours(12,0,0,0);if(!t.has(d.toDateString()))d=shift(d,-1);
  let n=0;
  for(;d>=first;d=shift(d,-1)){
    if(t.has(d.toDateString()))n++;
    else if(!(w&&!w[wd(d)]))break;
  }
  return n;
}
const flame='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 7 6.500 7 12.500a7 7 0 0 1-14 0c0-3 1.500-5 3-6 0 2 1 3 2 3.500C9.500 8 10 4.500 12 2z"/></svg>';
const fireBtn=()=>{const n=streak();return btn('tab',flame+n,'fire'+(n?'':' off'),'data-id="calendar"',`Sequência: ${n} ${n===1?'dia':'dias'}. Ver dias treinados`)};
function upcoming(){
  const w=sched(),done=S.sessions.some(s=>!s.cardio&&same(s.date,Date.now()));
  for(let k=done?1:0;k<=7;k++){
    const i=wd(shift(new Date(),k));if(!w[i])continue;
    const day=w[i]==='*'?nextDay():split().days.find(x=>x.id===w[i]);
    if(day)return{k,i,day,done};
  }
  return null;
}
/* duração média dos últimos treinos deste dia; sem histórico, não mostra */
function dayMins(d){const l=S.sessions.filter(x=>x.dayId===d.id&&!x.imported).slice(-5);return l.length?Math.round(l.reduce((a,x)=>a+mins(x),0)/l.length):0}
/* números do Início: o usuário escolhe até 3 em Configurações */
const HSTATS={count:['Treinos','treinos'],time:['Tempo','tempo'],weight:['Peso','peso atual'],goal:['Meta da semana','meta da semana'],sets:['Séries','séries'],missing:['Músculo em falta','músculo em falta'],cardio:['Cardio','cardio'],volume:['Volume','volume'],prs:['Recordes','recordes']};
const homeStats=()=>(Array.isArray(S.homeStats)?S.homeStats:['count','time','weight']).filter(k=>Object.hasOwn(HSTATS,k)).slice(0,3);
const hm=m=>m<60?m+' min':Math.floor(m/60)+'h '+String(m%60).padStart(2,'0');
function statValue(k){
  const since=new Date();since.setHours(0,0,0,0);
  const list=S.sessions.filter(x=>x.date>=shift(since,-6).getTime()&&x.date<=Date.now());
  switch(k){
    case 'count':return String(list.length);
    case 'time':return hm(list.reduce((a,x)=>a+mins(x),0));
    case 'weight':{const w=weights().at(-1);return w?fw(w.v)+' '+U():'–'}
    case 'goal':{
      const w=sched(),n=w?w.filter(Boolean).length:0;if(!n)return '–';
      const start=weekStart(Date.now()).getTime(),done=new Set(S.sessions.filter(x=>!x.cardio&&x.date>=start).map(x=>new Date(x.date).toDateString())).size;
      return done+'/'+n;
    }
    case 'sets':return String(list.reduce((a,x)=>a+nsets(x),0));
    case 'missing':{
      if(!list.some(x=>x.ex.length))return '–';
      const c={};list.forEach(x=>x.ex.forEach(e=>{const g=muscleOf(e.name);c[g]=(c[g]||0)+work(e.sets).length}));
      return ['Peito','Costas','Ombros','Quadríceps','Posterior','Glúteos','Bíceps','Tríceps','Panturrilha','Abdômen'].reduce((a,g)=>(c[g]||0)<(c[a]||0)?g:a);
    }
    case 'cardio':return hm(Math.round(list.reduce((a,x)=>a+(x.cardio?.secs||0),0)/60));
    case 'volume':return fbig(list.reduce((a,x)=>a+volume(x),0))+' '+U();
    case 'prs':return String(list.reduce((a,x)=>a+prsOf(x.ex,S.sessions.filter(y=>y.date<x.date)).length,0));
  }
}
const ONE={count:'treino',sets:'série',prs:'recorde'};
function weekly(){
  const m=V.metric||'dur',f={dur:mins,vol:volume,reps}[m],unit={dur:'min',vol:U(),reps:'reps'}[m];
  const pills=`<div class="pills">${[['dur','Duração'],['vol','Volume'],['reps','Repetições']].map(([k,l])=>btn('metric',l,m===k?'on':'',`data-id="${k}"`)).join('')}</div>`;
  if(!S.sessions.length)return empty('bars','Ainda sem dados')+pills;
  const now=weekStart(Date.now());
  const w=Array.from({length:8},(_,i)=>{const d=shift(now,(i-7)*7);return{d,v:S.sessions.filter(s=>weekStart(s.date).getTime()===d.getTime()).reduce((a,s)=>a+f(s),0)}});
  const max=Math.max(...w.map(x=>x.v),1);
  return `<div class="card"><div class="mut">Esta semana</div><h2 style="font-size:24px">${m==='vol'?fbig(w[7].v):fmt(w[7].v)} ${unit}</h2>
  <svg viewBox="0 0 320 130" width="100%" role="img" aria-label="Últimas 8 semanas">${w.map((x,i)=>{const hh=x.v?Math.max(8,x.v/max*100):4;return `<rect x="${i*40+9}" y="${108-hh}" width="22" height="${hh}" rx="${Math.min(8,hh/2)}" style="fill:var(${x.v?'--acc':'--line'})"/><text x="${i*40+20}" y="126" text-anchor="middle">${String(x.d.getDate()).padStart(2,'0')}/${String(x.d.getMonth()+1).padStart(2,'0')}</text>`}).join('')}</svg></div>`+pills;
}
const allNames=()=>{
  const m=new Map();
  S.splits.forEach(s=>s.days.forEach(d=>d.ex.forEach(e=>m.set(norm(e.name),e.name))));
  exNames().forEach(n=>m.set(norm(n),n));
  return [...m.values()].sort((a,b)=>a.localeCompare(b,'pt'));
};
const measLabel=(k,l)=>k==='weight'?`Peso corporal (${U()})`:l;
const MEAS=[['weight','Peso corporal (kg)'],['waist','Cintura (cm)'],['chest','Peito (cm)'],['arm','Braço (cm)'],['thigh','Coxa (cm)']];
const weights=()=>[...new Map(S.measures.filter(m=>m.vals.weight!=null).sort((a,b)=>a.date-b.date).map(m=>[new Date(m.date).toDateString(),{date:m.date,v:m.vals.weight}])).values()];
function logWeight(v){
  const m=S.measures.find(m=>same(m.date,Date.now())&&m.vals.weight!=null);
  if(m)m.vals={...m.vals,weight:v};else S.measures.push({id:uid(),date:Date.now(),vals:{weight:v}});
}
const okWeight=v=>v!=null&&v>=20&&v<=400;
