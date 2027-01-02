'use strict';
/* ---------- unidade de peso: o que fica guardado é sempre em kg; a conversão é só na tela ---------- */
const LB=2.2046226218;
const isLb=()=>S.unit==='lb';
const U=()=>isLb()?'lb':'kg';
const uw=kg=>kg==null?kg:isLb()?Math.round(kg*LB*10)/10:kg;
const toKg=v=>v==null?v:isLb()?Math.round(v/LB*10000)/10000:v;
const fw=kg=>fmt(uw(kg));
const fbig=kg=>fmt(Math.round(isLb()?kg*LB:kg));
const loadStep=()=>isLb()?5:2.5;
const roundLoad=v=>Math.round(v/loadStep())*loadStep();
const barKg=()=>isLb()?toKg(S.barLb||45):S.bar||20;
const incNow=()=>isLb()?S.incLb??5:S.inc;
/* ---------- tipos de série: mini-séries (drop, cluster, myo-reps, rest-pause) continuam a série anterior ---------- */
const MINI={d:'D',c:'C',m:'M',r:'R'},MINIREST={c:20,m:15,r:20};
const TECHS=[['','Nenhuma'],['d','Drop set'],['c','Cluster set'],['m','Myo-reps'],['r','Rest-pause'],['f','Até a falha']];
const isMini=t=>!!t&&!!MINI[t.k];
const work=list=>list.filter(t=>!isMini(t));
const rowLabels=sets=>{let n=0;return sets.map(t=>isMini(t)?MINI[t.k]:(n++,t.k==='f'?'F':String(n)))};
const kindsOf=e=>Array.isArray(e.kinds)&&e.kinds.filter(k=>!MINI[k]).length===e.sets?e.kinds:Array(e.sets).fill('');
const techOf=k=>(k||[]).find(x=>x)||'';
function deriveKinds(tech,n){
  const base=Array(n).fill('');
  if(tech==='d')return[...base,'d','d'];
  if(tech==='m')return[...base,'m','m','m'];
  if(tech==='r')return[...base,'r','r'];
  if(tech==='c')return base.flatMap(()=>['','c','c']);
  if(tech==='f')base[n-1]='f';
  return base;
}
const dropLoad=shown=>roundLoad(shown*.8)||shown;
/* superséries: e.ss quer dizer "unido com o exercício de baixo" */
function ssLabels(list){
  const out=[];let g=0,n=0;
  list.forEach((e,i)=>{
    const prev=i>0&&list[i-1].ss,next=e.ss&&i<list.length-1;
    if(!prev&&!next){out.push('');return}
    if(!prev){g++;n=0}
    out.push('SUPERSET '+String.fromCharCode(64+g)+(++n));
  });
  return out;
}
/* ---------- consultas ---------- */
const split=()=>S.splits.find(s=>s.id===S.activeSplitId)||S.splits[0];
function nextDay(){
  const s=split();if(!s||!s.days.length)return null;
  for(let i=S.sessions.length-1;i>=0;i--){
    const x=S.sessions[i];if(x.splitId!==s.id)continue;
    const k=s.days.findIndex(d=>d.id===x.dayId);
    if(k>=0)return s.days[(k+1)%s.days.length];
  }
  return s.days[0];
}
function last(name){
  let light=null;
  for(let i=S.sessions.length-1;i>=0;i--){
    const e=S.sessions[i].ex.filter(e=>norm(e.name)===norm(name)).flatMap(e=>e.sets);
    if(!e.length)continue;
    const found={date:S.sessions[i].date,sets:e};
    if(!S.sessions[i].deload)return found;
    light=light||found;
  }
  return light;
}
const volume=s=>s.ex.reduce((a,e)=>a+e.sets.flatMap(sides).reduce((b,t)=>b+(t.w||0)*t.r,0),0);
const nsets=s=>s.ex.reduce((a,e)=>a+work(e.sets).length,0);
const rm=t=>t.r===1?t.w:t.w*(1+t.r/30);
function exNames(){
  const m=new Map();S.sessions.forEach(s=>s.ex.forEach(e=>m.set(norm(e.name),e.name)));
  return [...m.values()].sort((a,b)=>a.localeCompare(b,'pt'));
}
function points(name){
  return S.sessions.map(s=>{
    const t=work(s.ex.filter(e=>norm(e.name)===norm(name)).flatMap(e=>e.sets)).flatMap(sides);
    return t.length?{date:s.date,deload:!!s.deload,w:Math.max(...t.map(x=>x.w||0)),r:Math.max(...t.map(x=>x.r)),rm:Math.max(...t.map(x=>rm({w:x.w||0,r:x.r}))),sets:t}:null;
  }).filter(Boolean);
}
/* ---------- sessão ---------- */
function mkSets(name,n){return Array.from({length:n},()=>({w:'',r:'',ok:false}))}
async function start(dayId){
  if(S.draft){
    if(!await sure('Há um treino em andamento',`Descartar "${S.draft.dayName}" e começar outro?`,'Descartar e começar'))return;
  }
  const s=split(),d=dayId?s.days.find(d=>d.id===dayId):{id:null,name:'Treino livre',ex:[]};if(!d)return;
  S.draft={date:Date.now(),splitId:dayId?s.id:null,splitName:dayId?s.name:'',dayId:d.id,dayName:d.name,
    deload:inDeload(),ex:d.ex.map(e=>{const n=inDeload()?Math.max(1,Math.ceil(e.sets*2/3)):e.sets,kinds=inDeload()?Array(n).fill(''):kindsOf(e);return{rid:e.id,name:e.name,reps:e.reps,n,...(e.ss?{ss:true}:{}),sets:kinds.map(k=>({w:'',r:'',ok:false,...(k?{k}:{})}))}})};
  if(S.autoWarm)(S.warmAll?S.draft.ex:S.draft.ex.slice(0,1)).forEach(f=>{const w=warmSets(workWeight(f),f.name);if(w.length)f.warm=w});
  save();go('session');
}
async function finish(){
  const D=S.draft;
  const has=e=>!!e&&e.sets.some(t=>t.ok);
  const done=D.ex.map((e,i)=>({name:e.name,...(e.ss&&has(D.ex[i+1])?{ss:true}:{}),sets:e.sets.filter(t=>t.ok).map(t=>({w:toKg(num(t.w)||0),r:num(t.r),...(t.rir!=null?{rir:t.rir}:{}),...(t.k?{k:t.k}:{}),...(isUni(e.name)?{w2:toKg(num(t.w2??t.w)||0),r2:num(t.r2??t.r)}:{})}))})).filter(e=>e.sets.length);
  if(!done.length){await ask('Nenhuma série marcada','Toque no ✓ das séries feitas antes de finalizar.',[['Voltar ao treino','pri']]);return}
  const d=S.splits.find(s=>s.id===D.splitId)?.days.find(d=>d.id===D.dayId);
  /* o que vale para a rotina: trocas por aparelho ocupado não mudam nada */
  const plan=D.ex.filter(e=>!e.temp).map(e=>({rid:e.rid,name:e.orig||e.name,reps:e.reps,sets:e.planN??work(e.sets).length,kinds:e.planKinds??e.sets.map(t=>t.k||''),ss:e.planSS??!!e.ss}));
  const sig=l=>JSON.stringify(l.map(x=>[norm(x.name),x.sets,x.kinds.join(),!!x.ss]));
  const changed=d&&!D.deload&&sig(d.ex.map(e=>({name:e.name,sets:e.sets,kinds:kindsOf(e),ss:e.ss})))!==sig(plan);
  const open=D.ex.reduce((a,e)=>a+e.sets.filter(t=>!t.ok&&(t.w!==''||t.r!=='')).length,0);
  const r=await ask('Finalizar treino?',open?`${open} série(s) preenchida(s) sem ✓ não serão salvas.`:'Só as séries marcadas com ✓ entram no histórico.',
    [['Finalizar','pri'],['Voltar ao treino']],changed?'<label><input type="checkbox" id="chk"> Aplicar as mudanças de exercícios/séries à rotina</label>':'');
  if(r.i!==0)return;
  const prs=prsOf(done,S.sessions);
  if(r.check&&changed)d.ex=plan.filter(x=>x.sets).map(x=>({id:x.rid||uid(),name:x.name,sets:x.sets,reps:x.reps||'',...(x.kinds.some(k=>k)?{kinds:x.kinds}:{}),...(x.ss?{ss:true}:{})}));
  const now=Date.now(),s={id:uid(),date:D.date,end:D.lastAt&&now-D.lastAt>45*60000?D.lastAt:now,...(D.deload?{deload:true}:{}),mod:Date.now(),splitId:D.splitId,splitName:D.splitName,dayId:D.dayId,dayName:D.dayName,ex:done};
  S.sessions.push(s);S.sessions.sort((a,b)=>a.date-b.date);S.draft=null;
  const goals=checkGoals();
  save();pushSession(s);push();navigator.vibrate?.([60,60,120]);go('summary',{sid:s.id,prs,goals:goals.map(g=>g.id)});
}
function prsOf(done,prior){
  const prs=[];
  const merged=new Map();done.forEach(e=>{const k=norm(e.name),m=merged.get(k);if(m)m.sets=m.sets.concat(work(e.sets).flatMap(sides));else merged.set(k,{name:e.name,sets:work(e.sets).flatMap(sides)})});
  merged.forEach(e=>{
    const oldSets=work(prior.flatMap(s=>s.ex.filter(x=>norm(x.name)===norm(e.name)).flatMap(x=>x.sets))).flatMap(sides);if(!oldSets.length||!e.sets.length)return;
    const sets=e.sets;
    const w=Math.max(...sets.map(t=>t.w)),ow=Math.max(...oldSets.map(t=>t.w||0));
    const one=Math.max(...sets.map(rm)),oone=Math.max(...oldSets.map(t=>rm({w:t.w||0,r:t.r})));
    const r=Math.max(...sets.map(t=>t.r)),or=Math.max(...oldSets.map(t=>t.r));
    if(w>ow)prs.push([e.name,'Maior carga: '+fw(w)+' '+U()]);
    else if(one>oone+0.001)prs.push([e.name,'Melhor 1RM estimado: '+fw(Math.round(one*10)/10)+' '+U()]);
    else if(!w&&!ow&&r>or)prs.push([e.name,'Mais repetições: '+r]);
  });
  return prs;
}
async function rename(oldName,newName){
  if(!newName||norm(oldName)===norm(newName)||!S.sessions.some(s=>s.ex.some(e=>norm(e.name)===norm(oldName))))return;
  const r=await ask('Levar o histórico junto?',`"${oldName}" tem registros. "${newName}" é o mesmo exercício com outro nome?`,[['Sim, levar o histórico','pri'],['Não, é outro exercício']]);
  if(r.i!==0)return;
  const o=norm(oldName);
  S.sessions.forEach(s=>{let c=false;s.ex.forEach(e=>{if(norm(e.name)===o){e.name=newName;c=true}});if(c){s.mod=Date.now();pushSession(s)}});
  S.splits.forEach(s=>s.days.forEach(d=>d.ex.forEach(e=>{if(norm(e.name)===o)e.name=newName})));
  S.draft?.ex.forEach(e=>{if(norm(e.name)===o)e.name=newName});
  if(S.notes[o]){S.notes[norm(newName)]=S.notes[o];delete S.notes[o]}
  if(S.rest?.[o]!=null){S.rest[norm(newName)]=S.rest[o];delete S.rest[o]}
  if(S.muscles[o]){S.muscles[norm(newName)]=S.muscles[o];delete S.muscles[o]}
  if(S.uni?.[o]){S.uni[norm(newName)]=true;delete S.uni[o]}
  (S.goals||[]).forEach(g=>{if(g.ex&&norm(g.ex)===o)g.ex=newName});
}
/* ---------- aquecimento: 50% × 10, 70% × 6, 85% × 3 da carga de trabalho ---------- */
function workWeight(e){
  const typed=num(e.sets[0]?.w);if(typed)return toKg(typed);
  const l=last(e.name),w=l?Math.max(...l.sets.flatMap(sides).map(t=>t.w||0)):0;return lightNow()?lighter(w):suggestion(e)?.w||w;
}
const WARM_PRESETS={curto:['Curto',[[50,8],[75,4]]],padrao:['Padrão',[[50,10],[70,6],[85,3]]],completo:['Completo',[[0,10],[40,8],[60,5],[80,3]]]};
const warmSteps=()=>Array.isArray(S.warmSteps)&&S.warmSteps.length?S.warmSteps:WARM_PRESETS.padrao[1];
const warmScope=()=>!S.autoWarm?'off':S.warmAll?'all':'first';
/* 0% = só a barra */
function warmSets(w,name){
  const out=[],top=uw(w),bar=name&&usesBar(name)?uw(barKg()):0;
  for(const [pct,r] of [...warmSteps()].sort((a,b)=>a[0]-b[0])){
    const v=pct?Math.max(bar,roundLoad(top*pct/100)):bar;
    if(v>0&&v<top&&!out.some(x=>x.shown===v))out.push({shown:v,w:toKg(v),r,ok:false});
  }
  return out;
}
function warmCard(){
  const chips=(a,list,on)=>`<div class="chips">${list.map(([k,n])=>btn(a,n,on===k?'pri':'',`data-id="${k}" aria-pressed="${on===k}"`)).join('')}</div>`;
  const steps=warmSteps(),preset=Object.keys(WARM_PRESETS).find(k=>JSON.stringify(WARM_PRESETS[k][1])===JSON.stringify(steps));
  return `<div class="card"><h2>Aquecimento</h2><div class="mut">Gerar ao iniciar o treino</div>${chips('wscope',[['off','Desligado'],['first','1º exercício'],['all','Todos os exercícios']],warmScope())}
  <div class="mut" style="margin-top:12px">Modelos</div>${chips('wpreset',Object.entries(WARM_PRESETS).map(([k,[n]])=>[k,n]),preset)}
  ${steps.map(([pct,r],i)=>`<div class="wstep"><input inputmode="numeric" data-wstep="${i}" data-k="0" value="${esc(pct)}" aria-label="Porcentagem da carga"><span class="mut">% ×</span><input inputmode="numeric" data-wstep="${i}" data-k="1" value="${esc(r)}" aria-label="Repetições"><span class="mut">reps</span>${btn('wstepdel',ic('x'),'del',`data-i="${i}"${steps.length>1?'':' disabled'}`,'Remover série')}</div>`).join('')}
  ${steps.length<6?btn('wstepadd','+ Série de aquecimento','wide'):''}<div class="mut" style="margin-top:8px">A porcentagem é sobre a carga de trabalho. 0% é a barra vazia.</div></div>`;
}
const exKey=e=>e.key||(e.key=uid());
function ssGroup(list,i){let a=i,b=i;while(a>0&&list[a-1].ss)a--;while(b<list.length-1&&list[b].ss)b++;return[a,b]}
const exDone=e=>e.sets.length>0&&e.sets.every(t=>t.ok);
function curEx(D){
  let i=D.ex.findIndex(e=>e.key&&e.key===D.open);
  if(i<0)i=D.ex.findIndex(e=>!exDone(e));
  return i<0?D.ex.length-1:i;
}
const pinEx=i=>{const e=S.draft?.ex[i];if(e)S.draft.open=exKey(e)};
/* terminou o exercício (ou o superset) e não há pergunta pendente: abre o próximo */
function advanceEx(i){
  const D=S.draft,[a,b]=ssGroup(D.ex,i),g=D.ex.slice(a,b+1);
  if(g.every(exDone)&&!(S.rirOn&&g.some(e=>e.sets.some(t=>t.ask)))&&D.ex.some(e=>!exDone(e))){delete D.open;return true}
  return false;
}
function showOpen(){view.querySelector('[data-a=xmenu]')?.closest('.card').scrollIntoView({block:'nearest',behavior:calm.matches?'auto':'smooth'})}
function warmBlock(e,i){
  if(!e.warm?.length)return '';
  return `<div class="warm"><div class="row"><span class="tag grow">AQUECIMENTO</span>${btn('warmdel','Remover','del',`data-i="${i}"`)}</div>`
  +e.warm.map((t,j)=>`<div class="row wrow${t.ok?' done':''}"><span class="grow">${fw(t.w)} ${U()} × ${t.r}</span>${btn('wcheck',ic('check'),t.ok?'done':'',`data-i="${i}" data-j="${j}"`,'Marcar aquecimento '+(j+1))}</div>`).join('')+'</div>';
}
/* ---------- semana leve ---------- */
const inDeload=()=>S.deloadUntil>Date.now();
/* durante um treino vale o que foi decidido quando ele começou */
const lightNow=()=>S.draft?!!S.draft.deload:inDeload();
const lighter=w=>toKg(roundLoad(uw(w)*.9))||w;
const shortDate=t=>new Date(t).toLocaleDateString(LOCALE,{day:'2-digit',month:'2-digit'});
function tired(){
  const recent=exNames().filter(n=>{const l=last(n);return l&&Date.now()-l.date<21*864e5});
  const stalled=recent.filter(stall).length;
  const rirs=S.sessions.filter(s=>Date.now()-s.date<14*864e5).flatMap(s=>s.ex.flatMap(e=>e.sets)).filter(t=>t.rir!=null);
  const hard=rirs.length>=8&&rirs.reduce((a,t)=>a+t.rir,0)/rirs.length<=.5;
  if(stalled>=3)return `${stalled} exercícios estão sem evoluir.`;
  if(stalled>=2&&hard)return `${stalled} exercícios pararam e suas séries estão indo até a falha.`;
  return '';
}
function deloadCard(){
  if(inDeload())return `<div class="card"><span class="tag">SEMANA LEVE</span><h2>Até ${shortDate(S.deloadUntil)}</h2><div class="mut">Menos séries e cerca de 10% menos carga. Esses treinos não mudam suas referências.</div>${btn('deload','Encerrar semana leve','link wide','data-id="stop"')}</div>`;
  const why=Date.now()>S.deloadSnooze&&tired();
  return why?`<div class="card"><h2>Que tal uma semana leve?</h2><div class="mut">${why} Reduzir por 7 dias ajuda a recuperar.</div>${btn('deload','Começar semana leve','pri wide','data-id="start"')}${btn('deload','Agora não','link wide','data-id="snooze"')}</div>`:'';
}
/* ---------- modo fantasma: compara com a última vez deste treino ---------- */
function ghostOf(D){
  for(let i=S.sessions.length-1;i>=0;i--){const s=S.sessions[i];if(!s.deload&&D.dayId&&s.dayId===D.dayId)return s}
  return null;
}
function ghostCard(D){
  if(!S.ghost||lightNow())return '';
  const g=ghostOf(D);if(!g)return '';
  const byReps=!volume(g),unit=byReps?'reps':U(),val=(w,r)=>byReps?r:uw(w)*r;
  const sum=t=>sides(t).reduce((a,x)=>a+val(x.w||0,x.r),0),total=g.ex.reduce((a,e)=>a+e.sets.reduce((b,t)=>b+sum(t),0),0);if(!total)return '';
  let mine=0,then=0;const seen={};
  D.ex.forEach(e=>{
    const k=norm(e.name),old=g.ex.filter(x=>norm(x.name)===k).flatMap(x=>x.sets);
    e.sets.forEach(t=>{const j=seen[k]=(seen[k]??-1)+1;if(!t.ok)return;mine+=val(toKg(num(t.w)||0),num(t.r)||0)+(isUni(e.name)?val(toKg(num(t.w2??t.w)||0),num(t.r2??t.r)||0):0);const o=old[j];if(o)then+=sum(o)});
  });
  const diff=Math.round((mine-then)*10)/10,pct=x=>Math.min(100,x/total*100);
  const msg=!mine?`Última vez: ${fmt(total)} ${unit}. Marque uma série para começar.`:diff>0?`${fmt(diff)} ${unit} à frente do fantasma`:diff<0?`${fmt(-diff)} ${unit} atrás do fantasma`:'Empatado com o fantasma';
  return `<div class="card ghost"><div class="row"><span class="tag grow">MODO FANTASMA</span><span class="mut">${shortDate(g.date)}</span></div><b class="${diff>0?'ahead':diff<0?'behind':''}">${msg}</b><div class="gbar"><i style="width:${pct(mine)}%"></i>${mine?`<u style="left:${pct(then)}%"></u>`:''}</div></div>`;
}
/* ---------- repetições na reserva (opcional) ---------- */
function rirRow(t,i,j){
  if(!S.rirOn||!t.ok)return '';
  const d=n=>`data-i="${i}" data-j="${j}" data-n="${n}"`;
  if(t.ask&&S.draft.restEnd&&!t.editRir)return '';
  if(t.ask||t.editRir)return `<div class="rir"><span class="mut grow">Quantas reps sobraram?</span>${[0,1,2,3].map(n=>btn('rir',n===3?'3+':n,t.rir===n?'pri':'',d(n),`${n===3?'3 ou mais':n} repetições na reserva`)).join('')}</div>`;
  return t.rir!=null?`<div class="rir">${btn('rirfix',`Reserva: ${t.rir===3?'3+':t.rir}`,'link',`data-i="${i}" data-j="${j}"`)}</div>`:'';
}
const LIBMAP=new Map();
LIB.forEach(x=>x.slice(0,3).forEach(n=>{if(!LIBMAP.has(norm(n)))LIBMAP.set(norm(n),x)}));
const libFind=name=>LIBMAP.get(norm(name));
const libName=x=>x[LANGI];
const EQUIP=[[/smith|máquina|cadeira|leg press|^hack|peck|mesa flexora/i,'Máquina'],[/polia|cross over|puxada|pulley|face pull|remada baixa/i,'Cabo'],[/halter|serrote|martelo|arnold|alternada|inclinada/i,'Halteres'],[/flexão|barra fixa|paralelas|prancha|abdominal (supra|infra|russo)|elevação pélvica/i,'Peso do corpo'],[/barra|agachamento|terra|stiff|hip thrust|remada|rosca|militar|testa|fechado|preacher/i,'Barra'],[/./,'Livre']];
const equipOf=x=>EQUIP.find(([re])=>re.test(x[0]))[1];
const plain=t=>norm(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function libList(){
  const q=plain(V.q||''),list=LIB.filter(x=>(!V.lm||muscleOf(x[0])===V.lm)&&(!q||x.slice(0,3).some(n=>plain(n).includes(q))));
  return list.map(x=>`<div class="card row libx" data-a="libopen" data-id="${esc(x[0])}" role="button" tabindex="0"><div class="grow"><h2>${esc(libName(x))}</h2><div class="mut">${muscleOf(x[0])} · ${equipOf(x)}</div></div><span class="mut">${ic('right')}</span></div>`).join('')||empty('dumb','Nenhum exercício encontrado');
}
const backHist=()=>btn('hback',ic('back'),'round','','Voltar');
/* ---------- calculadora de anilhas ---------- */
const PLATES=[25,20,15,10,5,2.5,1.25],PLATES_LB=[45,35,25,10,5,2.5];
const BARS=()=>isLb()?[45,35,15]:[20,15,10];
function platesFor(total,bar){
  let side=(total-bar)/2;const out=[];
  if(side<0)return null;
  for(const p of isLb()?PLATES_LB:PLATES)while(side>=p-1e-9){out.push(p);side-=p}
  return{out,rest:Math.round(side*200)/100};
}
const usesBar=name=>{const n=norm(name);return /barra|agachamento livre|supino reto$|levantamento terra|stiff|remada curvada|desenvolvimento militar|hip thrust/.test(n)&&!/barra fixa|halter|m[aá]quina|smith|polia|paralela/.test(n)};
const restOf=name=>S.rest?.[norm(name)]??S.restSecs;
const mmss=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
/* ---------- splits prontos: [nome, [[treino, [[exercício, séries, reps]]]]] ---------- */
const TEMPLATES={
  fullbody:['Full Body','3 dias por semana · iniciante · corpo todo a cada treino',[
    ['Full Body A',[['Agachamento livre',3,'6-10'],['Supino reto barra',3,'6-10'],['Remada curvada',3,'8-12'],['Cadeira flexora',3,'10-15'],['Elevação lateral',3,'12-20'],['Rosca direta',2,'8-12'],['Panturrilha',3,'10-15']]],
    ['Full Body B',[['Stiff (RDL)',3,'8-10'],['Desenvolvimento com halteres',3,'8-12'],['Puxada alta',3,'8-12'],['Leg Press',3,'10-12'],['Supino inclinado com halteres',3,'8-12'],['Tríceps pulley',3,'10-15'],['Abdominal na polia',3,'10-15']]],
    ['Full Body C',[['Hack',3,'8-12'],['Supino reto máquina',3,'8-12'],['Remada baixa triângulo',3,'8-12'],['Hip Thrust',3,'8-12'],['Cadeira flexora',3,'10-15'],['Elevação lateral',3,'12-20'],['Rosca martelo',2,'10-12'],['Tríceps francês na polia',2,'10-15']]]]],
  upperlower:['Upper / Lower','4 dias por semana · intermediário · cada músculo 2×',[
    ['Upper A',[['Supino reto barra',3,'6-8'],['Remada curvada',3,'6-10'],['Desenvolvimento com halteres',2,'8-12'],['Puxada alta',3,'8-12'],['Elevação lateral',3,'12-20'],['Rosca direta',3,'8-12'],['Tríceps pulley',3,'10-15']]],
    ['Lower A',[['Agachamento livre',3,'6-8'],['Stiff (RDL)',3,'8-10'],['Leg Press',3,'10-12'],['Cadeira flexora',3,'10-15'],['Panturrilha',4,'8-12'],['Abdominal na polia',3,'10-15']]],
    ['Upper B',[['Supino inclinado com halteres',3,'8-12'],['Puxada triângulo',3,'8-12'],['Crucifixo / Peck Deck',2,'10-15'],['Remada com apoio no peito',3,'8-12'],['Elevação lateral',3,'12-20'],['Rosca inclinada com halteres (45°)',2,'10-12'],['Tríceps francês na polia',2,'10-15']]],
    ['Lower B',[['Hack',3,'8-12'],['Hip Thrust',3,'8-12'],['Agachamento búlgaro',2,'8-12'],['Cadeira flexora',3,'10-15'],['Cadeira extensora',2,'10-15'],['Panturrilha sentada',4,'12-20']]]]],
  powerbuilding:['Força e Hipertrofia','4 dias por semana · intermediário · inspirado no PHUL',[
    ['Upper força',[['Supino reto barra',4,'3-5'],['Remada curvada',4,'4-6'],['Desenvolvimento militar',3,'5-8'],['Barra fixa',3,'5-8'],['Rosca direta',2,'6-10'],['Tríceps testa',2,'6-10']]],
    ['Lower força',[['Agachamento livre',4,'3-5'],['Levantamento terra',3,'3-5'],['Leg Press',3,'8-10'],['Cadeira flexora',3,'8-10'],['Panturrilha',4,'6-10']]],
    ['Upper volume',[['Supino inclinado com halteres',4,'8-12'],['Remada baixa triângulo',4,'8-12'],['Crucifixo / Peck Deck',3,'10-15'],['Puxada alta',3,'10-12'],['Elevação lateral',4,'12-20'],['Rosca inclinada com halteres (45°)',3,'10-12'],['Tríceps pulley',3,'10-15']]],
    ['Lower volume',[['Hack',4,'8-12'],['Stiff (RDL)',3,'8-12'],['Cadeira extensora',3,'10-15'],['Cadeira flexora',3,'10-15'],['Hip Thrust',2,'8-12'],['Panturrilha sentada',4,'12-20']]]]],
  ppl:['Push / Pull / Legs','3 treinos · faça 2 voltas na semana (6 dias) · intermediário',[
    ['Push',[['Supino reto barra',3,'6-10'],['Desenvolvimento máquina',3,'8-12'],['Supino inclinado máquina',3,'8-12'],['Elevação lateral',4,'12-20'],['Tríceps pulley',3,'10-15'],['Tríceps francês na polia',2,'10-15']]],
    ['Pull',[['Puxada alta',3,'8-12'],['Remada curvada',3,'6-10'],['Remada baixa triângulo',3,'8-12'],['Crucifixo inverso / Reverse Peck Deck',3,'12-20'],['Rosca direta',3,'8-12'],['Rosca martelo',2,'10-12']]],
    ['Legs',[['Agachamento livre',3,'6-10'],['Stiff (RDL)',3,'8-10'],['Leg Press',3,'10-12'],['Cadeira extensora',2,'10-15'],['Cadeira flexora',3,'10-15'],['Panturrilha',4,'10-15']]]]],
  pplul:['Push Pull Legs Upper Lower','5 dias por semana · intermediário · híbrido popularizado por Jeff Nippard',[
    ['Push',[['Supino inclinado máquina',3,'8-12'],['Crucifixo / Peck Deck',2,'10-15'],['Elevação lateral',3,'12-20'],['Desenvolvimento máquina',2,'8-12'],['Tríceps francês na polia',2,'10-15'],['Tríceps pulley',2,'10-15']]],
    ['Pull',[['Puxada alta',3,'8-12'],['Remada baixa triângulo',3,'8-12'],['Remada máquina',2,'8-12'],['Crucifixo inverso / Reverse Peck Deck',2,'12-20'],['Preacher Curl',2,'8-12'],['Rosca martelo',2,'10-12']]],
    ['Legs',[['Leg Press',3,'8-12'],['Agachamento Smith',2,'8-10'],['Cadeira extensora',2,'10-15'],['Cadeira flexora',2,'10-15'],['Cadeira adutora',2,'10-15'],['Panturrilha',3,'10-15']]],
    ['Upper',[['Supino inclinado máquina',3,'8-12'],['Supino reto barra',2,'6-10'],['Puxada alta',3,'8-12'],['Remada com apoio no peito',2,'8-12'],['Elevação lateral com halteres',3,'12-20'],['Tríceps francês na polia',2,'10-15'],['Rosca inclinada com halteres (45°)',2,'10-12']]],
    ['Lower',[['Stiff (RDL)',3,'8-10'],['Cadeira flexora',2,'10-15'],['Hip Thrust',2,'8-12'],['Leg Press',2,'10-12'],['Cadeira extensora',2,'10-15'],['Panturrilha sentada',3,'12-20']]]]],
  arnold:['Arnold','3 treinos · 6 dias por semana · avançado · divisão de Arnold Schwarzenegger',[
    ['Peito e Costas',[['Supino reto barra',4,'6-10'],['Supino inclinado com halteres',3,'8-12'],['Crucifixo / Peck Deck',2,'10-15'],['Barra fixa',3,'6-10'],['Remada curvada',3,'8-10'],['Puxada triângulo',2,'10-12']]],
    ['Ombros e Braços',[['Desenvolvimento militar',3,'6-10'],['Elevação lateral',4,'12-20'],['Crucifixo inverso / Reverse Peck Deck',3,'12-20'],['Rosca direta',3,'8-12'],['Rosca inclinada com halteres (45°)',2,'10-12'],['Tríceps testa',3,'8-12'],['Tríceps pulley',2,'10-15']]],
    ['Pernas',[['Agachamento livre',4,'6-10'],['Stiff (RDL)',3,'8-10'],['Leg Press',3,'10-12'],['Cadeira flexora',3,'10-15'],['Panturrilha',4,'10-15'],['Abdominal na polia',3,'10-15']]]]],
  forca:['Força 5×5','3 dias por semana, alternando A e B · iniciante · inspirado no StrongLifts',[
    ['Força A',[['Agachamento livre',5,'5'],['Supino reto barra',5,'5'],['Remada curvada',5,'5']]],
    ['Força B',[['Agachamento livre',5,'5'],['Desenvolvimento militar',5,'5'],['Levantamento terra',1,'5']]]]]
};
const noRoutine=()=>!S.splits.some(s=>s.days.length);
/* o split vazio inicial some quando chega um de verdade */
const dropPlaceholder=()=>{S.splits=S.splits.filter(s=>!(s.id===PLACEHOLDER&&!s.days.length))};
/* sugestão de carga: bateu o topo das reps alvo em todas as séries da última vez */
function suggestion(e){
  const list=String(e.reps||'').match(/\d+/g),l=last(e.name);if(!list||!l||lightNow())return null;
  const n=e.n||e.sets.length,per=String(e.reps).includes(',')?list.map(Number):null,top=Math.max(...list.map(Number)),low=Math.min(...list.map(Number));
  const done=work(l.sets).map(weaker);if(!n||done.length<n||!(incNow()>0))return null;
  const used=done.slice(0,n),w=Math.max(...done.map(t=>t.w||0));if(!(w>0))return null;
  const hit=used.every((t,i)=>t.r>=(per?(per[i]??per[per.length-1]):top));
  const easy=S.rirOn&&used.every((t,i)=>t.rir===3&&t.r>=(per?(per[i]??per[per.length-1]):low));
  if(!hit&&!easy)return null;
  const step=hit&&easy?2*incNow():incNow();
  return{w:toKg(Math.round((uw(w)+step)*100)/100),why:hit&&easy?'Bateu o alvo com folga.':hit?'Você bateu o alvo em todas as séries.':'Sobraram 3 ou mais reps em todas as séries.'};
}
