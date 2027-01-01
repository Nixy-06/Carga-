'use strict';
/* ---------- telas ---------- */
const view=document.getElementById('view'),title=document.getElementById('title'),act=document.getElementById('act'),nav=document.getElementById('nav');
const btn=(a,label,cls='',data='',aria='')=>`<button class="${cls}" data-a="${a}" ${data}${aria?` aria-label="${aria}"`:''}>${label}</button>`;
const I={
  x:'<path d="M6 6l12 12M18 6L6 18"/>',
  dots:'<path d="M5 12h.01M12 12h.01M19 12h.01" style="stroke-width:3.5"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  flame:'<path d="M12 3c1 3.5 6 5.5 6 11a6 6 0 0 1-12 0c0-2.5 1.2-4 2.5-5 0 1.5.8 2.500 1.800 3C9.800 9 10.500 6 12 3z"/>',
  up:'<path d="M6 15l6-6 6 6"/>',
  down:'<path d="M6 9l6 6 6-6"/>',
  left:'<path d="M15 5l-7 7 7 7"/>',
  right:'<path d="M9 5l7 7-7 7"/>',
  check:'<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  star:'<path d="M12 3l2.700 5.600 6 .800-4.400 4.200 1.100 6-5.400-3-5.400 3 1.100-6L3.300 9.400l6-.800z"/>',
  plus:'<rect x="4" y="4" width="16" height="16" rx="5"/><path d="M12 8v8M8 12h8"/>',
  home:'<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  dumb:'<path d="M2 12h2M20 12h2M8 12h8"/><rect x="4" y="7" width="4" height="10" rx="2"/><rect x="16" y="7" width="4" height="10" rx="2"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.500-6 8-6s8 2 8 6"/>',
  chart:'<path d="M4 4v16h16M7 15l4-4 3 3 5-6"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  body:'<circle cx="12" cy="4.500" r="2"/><path d="M5 9h14M9 9v5l-1 7M15 9v5l1 7M9 14h6"/>',
  cal:'<rect x="4" y="5" width="16" height="16" rx="4"/><path d="M4 10h16M8 3v4M16 3v4"/>',
  gear:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  pen:'<path d="M4 20l1-4L16 5a2 2 0 0 1 3 3L8 19z"/>',
  back:'<path d="M15 5l-7 7 7 7"/>',
  bars:'<rect x="3" y="13" width="4" height="8" rx="2"/><rect x="10" y="8" width="4" height="13" rx="2"/><rect x="17" y="3" width="4" height="18" rx="2"/>'
};
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const empty=(i,t)=>`<div class="card empty">${ic(i)}${t}</div>`;
const backBtn=to=>btn('up',ic('back'),'round',`data-id="${to}"`,'Voltar');
const mins=s=>s.imported&&s.end<=s.date?0:Math.max(1,Math.round((s.end-s.date)/60000));
const reps=s=>s.ex.reduce((a,e)=>a+e.sets.flatMap(sides).reduce((b,t)=>b+t.r,0),0);
const weekStart=t=>{const d=new Date(t);d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return d};
const shift=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const same=(a,b)=>new Date(a).toDateString()===new Date(b).toDateString();
const WD=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
const WDL=['segunda','terça','quarta','quinta','sexta','sábado','domingo'];
const wd=d=>(new Date(d).getDay()+6)%7;
const sched=()=>{const w=split()?.week;return w&&w.some(x=>x)?w:null};
const trainedSet=()=>new Set(S.sessions.map(s=>new Date(s.date).toDateString()));
function hero(tag,d,when){
  const n=d.ex.length,m=dayMins(d),open=V.dayOpen;
  const count=n===1?'1 exercício':n+' exercícios';
  return `<div class="card hoje"><span class="tag">${tag}</span><h2>${esc(d.name)}</h2><div class="mut">${when?'<span>'+when+'</span> · ':''}<span>${n?count+(m?' · ~'+m+' min':''):'Sem exercícios'}</span></div>
  ${n?`<div class="mut herolist">${open?d.ex.map(e=>e.sets+'× '+esc(e.name)).join('<br>'):d.ex.slice(0,3).map(e=>esc(e.name)).join(' · ')+(n>3?'…':'')}</div>`:''}
  ${btn('start',when?'Treinar mesmo assim':'Iniciar treino',when?'wide herogo':'pri wide herogo',`data-id="${d.id}"`)}${n?btn('dayopen',open?'Ocultar exercícios':'Ver exercícios','link wide',`aria-expanded="${!!open}"`):''}</div>`;
}
function statsStrip(){
  const keys=homeStats();if(!keys.length||!S.sessions.length&&!weights().length)return '';
  return `<div class="mut hlabel">Últimos 7 dias</div><div class="card hstats" style="grid-template-columns:repeat(${keys.length},minmax(0,1fr))">${keys.map(k=>`<div><b class="${k==='missing'?'small':''}">${statValue(k)}</b><span class="mut">${statValue(k)==='1'&&ONE[k]||HSTATS[k][1]}</span></div>`).join('')}</div>`;
}
function lastRow(){
  const x=S.sessions.at(-1);if(!x)return '';
  return `<div class="card row" data-a="lastopen" data-id="${esc(x.id)}" role="button" tabindex="0"><div class="grow"><span class="mut">Último treino</span><h2>${esc(x.dayName)}</h2></div><span class="mut"><span>${day(x.date)}</span> · ${mins(x)} min</span><span class="mut chev">${ic('right')}</span></div>`;
}
/* um aviso de cada vez, numa linha */
function notice(){
  if(backupDue())return['Hora de guardar um backup',lastBackupText()+' Seus treinos ficam só neste celular.',[['Fazer backup','backupnow'],['Lembrar em 3 dias','bsnooze']]];
  if(inDeload())return['Semana leve ligada','Menos séries e cerca de 10% menos carga. Esses treinos não mudam suas referências.',[['Encerrar semana leve','deload',{id:'stop'}]]];
  const why=Date.now()>S.deloadSnooze&&tired();
  if(why)return['Que tal uma semana leve?',why+' Reduzir por 7 dias ajuda a recuperar.',[['Começar semana leve','deload',{id:'start'}],['Agora não','deload',{id:'snooze'}]]];
  if(reduceQ.matches&&!S.motion)return['Animações desligadas','Seu celular está pedindo para reduzir animações (acessibilidade ou economia de energia).',[['Ligar no Carga','motion',{id:'on'}],['Manter desligadas','motion',{id:'off'}]]];
  if(!installed())return['Use como aplicativo','Ícone próprio, tela cheia e funcionamento sem internet.',[['Como instalar','tab',{id:'install'}]]];
  return null;
}
function noticeLine(){const n=notice();return n?`<div class="card row notice"><span class="grow mut">${n[0]}</span>${btn('notice','Ver','link')}</div>`:''}
function todayCard(){
  if(noRoutine())return `<div class="card"><h2>Comece seu primeiro treino</h2><div class="mut">Escolha um split pronto ou traga o seu.</div>${btn('tab','Ver splits prontos','pri wide','data-id="templates"')}${btn('tab','Importar meu treino','wide','data-id="importer"')}</div>`;
  if(!split().days.length)return `<div class="card"><h2>${esc(split().name)} não tem treinos</h2><div class="mut">Adicione treinos a ele ou escolha outro split.</div>${btn('edit','Adicionar treinos','pri wide',`data-id="${split().id}"`)}${btn('tab','Escolher outro split','wide','data-id="splits"')}</div>`;
  const u=sched()&&upcoming();
  if(!u){const n=nextDay();return n?hero('PRÓXIMO DA SEQUÊNCIA',n):''}
  if(u.k===0)return hero('TREINO DE HOJE',u.day);
  const when=u.k===1?'amanhã':u.k===7?'na próxima '+WDL[u.i]:WDL[u.i];
  return hero(u.done?'FEITO HOJE ✓':'HOJE É DESCANSO',u.day,when[0].toUpperCase()+when.slice(1));
}
function weekEditor(s){
  const w=s.week||[];
  return `<div class="sec">Semana</div><div class="card"><div class="mut" style="margin-bottom:8px">Escolha os dias em que você treina e o treino de cada um. Dias de descanso não quebram a sequência.</div>`
  +WD.map((l,i)=>`<label class="row" style="margin-top:8px"><b style="width:38px">${l}</b><select class="grow" data-wd="${i}" aria-label="${WDL[i]}"><option value="">Descanso</option><option value="*"${w[i]==='*'?' selected':''}>Treino (seguir a sequência)</option>${s.days.map(d=>`<option value="${esc(d.id)}"${w[i]===d.id?' selected':''}>${esc(d.name)}</option>`).join('')}</select></label>`).join('')+'</div>';
}
function workoutCard(s){
  if(s.cardio)return cardioCard(s);
  const o=V.open===s.id;
  return `<div class="card"><div class="row" data-a="toggle" data-id="${esc(s.id)}" role="button" tabindex="0"><div class="grow"><h2>${esc(s.dayName)}</h2><div class="mut">${day(s.date)}</div></div><span class="mut">${ic(o?'up':'down')}</span></div>
  <div class="stats" style="margin-top:10px"><div><span>Duração</span><b>${mins(s)} min</b></div><div><span>Volume</span><b>${fbig(volume(s))} ${U()}</b></div><div><span>Séries</span><b>${nsets(s)}</b></div></div>
  ${o?s.ex.map((e,i)=>`<div style="margin-top:14px">${ssLabels(s.ex)[i]?`<span class="tag">${ssLabels(s.ex)[i]}</span><br>`:''}<b class="ex-name">${esc(e.name)}</b>`+e.sets.map((t,j)=>`<div class="row" style="margin-top:6px"><span class="mut">${rowLabels(e.sets)[j]}</span><input inputmode="decimal" data-h="w" data-id="${esc(s.id)}" data-i="${i}" data-j="${j}" value="${fw(t.w)}" aria-label="Peso"><span class="mut">${U()}</span><input inputmode="numeric" data-h="r" data-id="${esc(s.id)}" data-i="${i}" data-j="${j}" value="${esc(t.r)}" aria-label="Repetições"><span class="mut">reps</span></div>`+(t.r2!=null?`<div class="row" style="margin-top:6px"><span class="mut">D</span><input inputmode="decimal" data-h="w2" data-id="${esc(s.id)}" data-i="${i}" data-j="${j}" value="${fw(t.w2)}" aria-label="Peso direito"><span class="mut">${U()}</span><input inputmode="numeric" data-h="r2" data-id="${esc(s.id)}" data-i="${i}" data-j="${j}" value="${esc(t.r2)}" aria-label="Repetições direito"><span class="mut">reps</span></div>`:'')).join('')+'</div>').join('')+btn('sharecard','Compartilhar cartão','wide',`data-id="${esc(s.id)}"`)+btn('hdel','Excluir treino','del wide',`data-id="${esc(s.id)}"`)
     :`<div class="mut" style="margin-top:10px">${s.ex.slice(0,3).map(e=>work(e.sets).length+'× '+esc(e.name)).join('<br>')}${s.ex.length>3?'<br>+ '+(s.ex.length-3)+(s.ex.length===4?' exercício':' exercícios'):''}</div>`}</div>`;
}
function weightCard(){
  const w=weights(),last=w[w.length-1],diff=w.length>1?Math.round((last.v-w[0].v)*10)/10:null;
  return `<div class="card"><div class="row"><div class="grow"><div class="mut">Peso corporal</div><h2 style="font-size:24px">${last?fw(last.v)+' '+U():'Sem registro'}</h2>${diff!=null?`<div class="mut">${diff>0?'+':''}${fmt(Math.round((uw(last.v)-uw(w[0].v))*10)/10)} ${U()} desde ${new Date(w[0].date).toLocaleDateString(LOCALE)}</div>`:''}</div>${btn('wlog','+ Registrar','pri')}</div>
  ${w.length>1?chart(w,x=>uw(x.v)):'<div class="mut" style="margin-top:8px">O gráfico aparece com registros em dois dias diferentes.</div>'}</div>`;
}
