'use strict';
/* ---------- cardio: registro, cronômetro e intervalos ---------- */
const CARDIO={
  esteira:['Esteira',['dist','incline','cal']],caminhada:['Caminhada',['dist','cal']],corrida:['Corrida',['dist','cal']],
  bicicleta:['Bicicleta',['dist','level','cal']],eliptico:['Elíptico',['dist','level','cal']],escada:['Escada',['level','cal']],
  remo:['Remo ergômetro',['dist','level','cal']],corda:['Pular corda',['cal']],natacao:['Natação',['dist','cal']],
  spinning:['Spinning',['dist','level','cal']],hiit:['HIIT',['cal']]
};
/* [rótulo, máximo] */
const CFIELDS={dist:['Distância (km)',1000],incline:['Inclinação (%)',40],level:['Nível',100],cal:['Calorias',10000]};
const cardioLabel=(type,f)=>f==='dist'&&type==='natacao'?'Distância (metros)':CFIELDS[f][0];
const HIIT0={on:false,work:30,rest:30,rounds:10};
const newCardio=type=>({type,acc:0,since:null,vals:{},effort:0,hiit:{...HIIT0},phase:''});
const cardioType=c=>Object.hasOwn(CARDIO,c?.type)?c.type:'esteira';
const cardioMs=c=>c.acc+(c.since?Date.now()-c.since:0);
const clockText=secs=>{const h=Math.floor(secs/3600),m=Math.floor(secs/60)%60,s=secs%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s).padStart(2,'0')};
/* "30" = 30 minutos; "30:15" = min:seg; "1:05:00" = horas */
function parseTime(text){
  const t=String(text).trim();if(!t)return 0;
  if(!t.includes(':')){const n=num(t);return n==null?null:Math.round(n*60)}
  const p=t.split(':');if(p.length>3||p.some(x=>!/^\d+$/.test(x)))return null;
  return p.reduce((a,x)=>a*60+ +x,0);
}
const hiitTotal=h=>h.rounds*(h.work+h.rest)-h.rest;
function hiitAt(h,secs){
  if(secs>=hiitTotal(h))return{kind:'fim',round:h.rounds,left:0};
  const cycle=h.work+h.rest,round=Math.floor(secs/cycle)+1,into=secs%cycle;
  return into<h.work?{kind:'forte',round,left:h.work-into}:{kind:'leve',round,left:cycle-into};
}
const HIITNAME={forte:'FORTE',leve:'DESCANSO',fim:'FIM'};
const cardioSessions=()=>S.sessions.filter(s=>s.cardio);
const cardioMinutes=list=>Math.round(list.reduce((a,s)=>a+(s.cardio?s.cardio.secs:0),0)/60);
const distText=c=>c.type==='natacao'?`${fmt(Math.round(c.dist*1000))} m`:`${fmt(c.dist)} km`;
function cardioFacts(c){
  const out=[];
  if(c.dist)out.push(['Distância',distText(c)]);
  if(c.cal)out.push(['Calorias',fmt(c.cal)+' kcal']);
  if(c.effort)out.push(['Esforço',c.effort+'/10']);
  if(c.incline)out.push(['Inclinação',fmt(c.incline)+'%']);
  if(c.level)out.push(['Nível',fmt(c.level)]);
  if(c.rounds)out.push(['Intervalos',`${c.rounds}× ${c.work}s/${c.rest}s`]);
  return out;
}
const cardioStats=s=>[['Duração',clockText(s.cardio.secs)],...cardioFacts(s.cardio)];
const statsBoxes=list=>`<div class="stats" style="margin-top:10px">${list.map(([l,v])=>`<div><span>${l}</span><b>${v}</b></div>`).join('')}</div>`;
function cardioCard(s){
  const o=V.open===s.id,all=cardioStats(s);
  return `<div class="card"><div class="row" data-a="toggle" data-id="${esc(s.id)}" role="button" tabindex="0"><div class="grow"><span class="tag">CARDIO</span><h2>${esc(s.dayName)}</h2><div class="mut">${day(s.date)}</div></div><span class="mut">${ic(o?'up':'down')}</span></div>
  ${statsBoxes(o?all:all.slice(0,3))}${o?btn('sharecard','Compartilhar cartão','wide',`data-id="${esc(s.id)}"`)+btn('hdel','Excluir treino','del wide',`data-id="${esc(s.id)}"`):''}</div>`;
}
const cardioResume=()=>S.cardio?`<div class="card"><span class="tag">CARDIO EM ANDAMENTO</span><h2>${CARDIO[cardioType(S.cardio)][0]}</h2>${btn('tab','Continuar cardio','pri wide','data-id="cardio"')}</div>`:'';
screens.cardio=()=>{
  const c=S.cardio||newCardio(V.ctype||'esteira'),type=cardioType(c),secs=Math.floor(cardioMs(c)/1000),run=!!c.since,h=c.hiit,isHiit=type==='hiit';
  const ph=isHiit&&h.on?hiitAt(h,secs):null,goal=(S.goals||[]).find(g=>g.type==='cmin'),week=goalNow({type:'cmin'});
  const field=f=>`<label class="mut" style="display:block;margin-top:10px">${cardioLabel(type,f)}<input inputmode="decimal" data-cf="${f}" value="${esc(c.vals[f]??'')}"></label>`;
  return{title:'Cardio',act:backBtn('train'),html:`<div class="card"><div class="chips">${Object.entries(CARDIO).map(([k,[n]])=>btn('ctype',n,type===k?'pri':'',`data-id="${k}" aria-pressed="${type===k}"`)).join('')}</div></div>
  ${isHiit?`<div class="card"><div class="row"><h2 class="grow">Timer de intervalos</h2>${btn('chiit',h.on?'Ligado':'Desligado',h.on?'pri':'')}</div>${h.on?`<div class="row" style="margin-top:8px">${[['work','Forte (s)'],['rest','Descanso (s)'],['rounds','Rodadas']].map(([k,l])=>`<label class="grow mut">${l}<input inputmode="numeric" data-ch="${k}" value="${h[k]}"${secs?' disabled':''}></label>`).join('')}</div><div class="mut" style="margin-top:8px">Mantenha a tela ligada para ouvir o aviso de cada troca.</div>`:''}</div>`:''}
  <div class="card" style="text-align:center">${ph?`<div class="tag" id="cphase">${HIITNAME[ph.kind]}</div><div id="cleft" style="font-size:56px;font-weight:800;color:var(--acc)">${ph.left}</div><div class="mut" id="cround">Rodada ${ph.round} de ${h.rounds}</div>`:''}
  <label class="mut" style="display:block">Tempo (min ou min:seg)<input id="ctime" inputmode="numeric" data-ct value="${secs?clockText(secs):''}" placeholder="ex.: 30" style="text-align:center;font-size:28px"${run?' disabled':''}></label>
  <div class="row" style="margin-top:10px">${btn('crun',run?'Pausar':secs?'Continuar':'Iniciar cronômetro','pri grow')}${secs?btn('czero','Zerar','grow'):''}</div></div>
  <div class="card">${CARDIO[type][1].map(field).join('')}<div class="mut" style="margin-top:12px">Esforço (1 a 10)</div><div class="chips">${[1,2,3,4,5,6,7,8,9,10].map(n=>btn('ceffort',n,c.effort===n?'pri':'',`data-id="${n}" aria-pressed="${c.effort===n}"`)).join('')}</div></div>
  ${btn('csave','Salvar cardio','pri wide')}${S.cardio?btn('cdrop','Descartar','del wide'):''}
  <div class="card" style="margin-top:12px"><div class="mut">Cardio nesta semana</div><h2>${week} min${goal?` <span class="mut">· meta ${goal.target}</span>`:''}</h2>${goal?`<div class="bar"><i style="width:${goalPct(goal)}%"></i></div>`:btn('cgoal','Criar meta semanal','link')}</div>`};
};
/* cria o rascunho só quando a pessoa mexe em algo */
const cardioDraft=()=>S.cardio||(S.cardio=newCardio(V.ctype||'esteira'));
const cardioBeep=()=>{try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume()}catch(e){}};
Object.assign(actions,{
  ctype(d){V.ctype=d.id;if(S.cardio){S.cardio.type=d.id;S.cardio.phase=''}save();render()},
  chiit(){const c=cardioDraft();c.hiit.on=!c.hiit.on;c.phase='';save();render()},
  crun(){
    const c=cardioDraft();cardioBeep();
    if(c.since){c.acc=cardioMs(c);c.since=null}
    else{
      if(cardioType(c)==='hiit'&&c.hiit.on&&c.acc>=hiitTotal(c.hiit)*1000)c.acc=0;
      c.since=Date.now();
    }
    save();render();wake();
  },
  czero(){const c=S.cardio,old={acc:c.acc,since:c.since};c.acc=0;c.since=null;c.phase='';save();render();toast('Cronômetro zerado',()=>{Object.assign(c,old);save()})},
  ceffort(d){const c=cardioDraft();c.effort=c.effort===+d.id?0:+d.id;save();render()},
  cgoal(){V.gtype='cmin';go('goals');V.gtype='cmin';render()},
  cdrop(){const old=S.cardio;S.cardio=null;save();go('train');toast('Cardio descartado',()=>{if(!S.cardio){S.cardio=old;save()}})},
  async csave(){
    const c=cardioDraft(),type=cardioType(c),fail=t=>ask('Confira o cardio',t,[['Ok','pri']]);
    let secs=Math.floor(cardioMs(c)/1000);
    if(!c.since){const typed=parseTime(document.getElementById('ctime').value);if(typed==null){await fail('Tempo inválido. Use minutos (30) ou min:seg (30:15).');return}secs=typed}
    if(!(secs>0&&secs<=86400)){await fail('Informe o tempo ou use o cronômetro.');return}
    const data={type,secs};
    for(const f of CARDIO[type][1]){
      const raw=String(c.vals[f]??'').trim();if(!raw)continue;
      let v=num(raw);if(v!=null&&f==='dist'&&type==='natacao')v=v/1000;
      if(v==null||v>CFIELDS[f][1]){await fail('Os campos aceitam só números, sem valores exagerados.');return}
      if(v)data[f]=v;
    }
    if(c.effort)data.effort=c.effort;
    if(type==='hiit'&&c.hiit.on&&secs>=c.hiit.work){data.rounds=Math.min(c.hiit.rounds,Math.floor((secs+c.hiit.rest)/(c.hiit.work+c.hiit.rest)))||1;data.work=c.hiit.work;data.rest=c.hiit.rest}
    const now=Date.now(),s={id:uid(),date:now-secs*1000,end:now,mod:now,splitId:null,splitName:'',dayId:null,dayName:CARDIO[type][0],ex:[],cardio:data};
    S.sessions.push(s);S.sessions.sort((a,b)=>a.date-b.date);S.cardio=null;
    const goals=checkGoals();save();navigator.vibrate?.([60,60,120]);go('summary',{sid:s.id,goals:goals.map(g=>g.id)});
  }
});
const liftSummary=screens.summary;
screens.summary=()=>{
  const s=S.sessions.find(x=>x.id===V.sid);if(!s?.cardio)return liftSummary();
  const n=streak();
  return{title:'Treino concluído',html:`<div class="hero"><div class="badge">${ic('check')}</div><h2>${esc(s.dayName)}</h2><div class="mut">${day(s.date)} · ${n} ${n===1?'dia':'dias'} em sequência</div></div>
  <div class="card">${statsBoxes(cardioStats(s))}</div>
  ${(S.goals||[]).filter(g=>V.goals?.includes(g.id)).map(g=>`<div class="card pr"><div class="tag">META ALCANÇADA</div>${goalBox(g)}</div>`).join('')}
  ${btn('sharecard','Compartilhar cartão','wide',`data-id="${esc(s.id)}"`)}${btn('tab','Fechar','pri wide','data-id="home"')}`};
};
document.addEventListener('input',e=>{
  const t=e.target,d=t.dataset;
  if(d.cf!==undefined){cardioDraft().vals[d.cf]=t.value;save()}
  else if(d.ct!==undefined){const secs=parseTime(t.value);if(secs!=null){const c=cardioDraft();if(!c.since){c.acc=secs*1000;save()}}}
  else if(d.ch!==undefined){const n=parseInt(t.value,10),max=d.ch==='rounds'?99:600;if(n>=1&&n<=max){cardioDraft().hiit[d.ch]=n;save()}}
});
function cardioTick(){
  const c=S.cardio;if(!c?.since)return;
  let secs=Math.floor(cardioMs(c)/1000);
  if(cardioType(c)==='hiit'&&c.hiit.on){
    const ph=hiitAt(c.hiit,secs),tag=ph.kind+ph.round;
    if(c.phase&&c.phase!==tag)alarm();
    if(c.phase!==tag){c.phase=tag;local()}
    if(ph.kind==='fim'){c.acc=hiitTotal(c.hiit)*1000;c.since=null;save();if(V.tab==='cardio')render();return}
    if(V.tab==='cardio'){
      const set=(id,text)=>{const el=document.getElementById(id);if(el&&el.dataset.v!==text){el.dataset.v=text;el.textContent=tr(text)}};
      set('cphase',HIITNAME[ph.kind]);set('cleft',String(ph.left));set('cround',`Rodada ${ph.round} de ${c.hiit.rounds}`);
    }
  }
  if(V.tab==='cardio'){const el=document.getElementById('ctime');if(el)el.value=clockText(secs)}
}
setInterval(cardioTick,250);
