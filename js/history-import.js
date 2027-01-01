'use strict';
let HIST=null;
const dayKey=(t,n)=>new Date(t).toDateString()+'|'+norm(n);
function newSessions(){
  const have=new Set(S.sessions.map(s=>dayKey(s.date,s.dayName)));
  S.sessions.forEach(s=>have.add(dayKey(s.date,tr(s.dayName))));
  return HIST.list.filter(s=>!have.has(dayKey(s.date,s.day)));
}
function histNames(){
  const mine=new Map(allNames().flatMap(n=>[[norm(n),n],[norm(tr(n)),n]])),out=new Map();
  HIST.list.forEach(s=>s.ex.forEach(e=>{if(!out.has(e.name))out.set(e.name,mapName(e.name,mine))}));
  return out;
}
function doImport(){
  const names=histNames(),unit=HIST.unit||HIST.choice||U();
  const made=newSessions().map(s=>{
    const list=[...s.ex.values()];
    return{id:uid(),date:s.date,end:s.end,mod:Date.now(),imported:HIST.app,splitId:null,splitName:'',dayId:null,dayName:s.day.slice(0,40),
      ex:list.map((e,i)=>({name:names.get(e.name),...(e.ss&&list[i+1]?.ss===e.ss?{ss:true}:{}),sets:e.sets.map(({u,...t})=>{const kg=v=>(u||unit)==='lb'?Math.round(v/LB*10000)/10000:v;return{...t,w:kg(t.w),...(t.r2!=null?{w2:kg(t.w2)}:{})}})}))};
  });
  S.sessions.push(...made);S.sessions.sort((a,b)=>a.date-b.date);
  return made;
}
screens.histimp=()=>{
  if(!HIST)return{title:'Importar histórico',act:backHist(),html:empty('chart','Nenhum arquivo lido')};
  const fresh=newSessions(),names=histNames(),lib=[...names.values()].filter(n=>libFind(n)).length;
  const sets=fresh.reduce((a,s)=>a+[...s.ex.values()].reduce((b,e)=>b+e.sets.length,0),0),d=t=>new Date(t).toLocaleDateString(LOCALE);
  const unit=HIST.unit||HIST.choice||U();
  return{title:'Importar histórico',act:backHist(),html:`<div class="card"><span class="tag">${HIST.app==='Planilha'?'PLANILHA':esc(HIST.app.toUpperCase())}</span><h2>${fresh.length===1?'1 treino novo':`${fresh.length} treinos novos`}</h2><div class="mut">${sets} séries · de ${d(HIST.list[0].date)} a ${d(HIST.list.at(-1).date)}</div>
  ${HIST.list.length-fresh.length?`<div class="mut">${HIST.list.length-fresh.length===1?'1 já estava no app e será ignorado.':`${HIST.list.length-fresh.length} já estavam no app e serão ignorados.`}</div>`:''}${HIST.skipped?`<div class="mut">${HIST.skipped===1?'1 linha ignorada (aquecimento, cardio ou sem repetições).':`${HIST.skipped} linhas ignoradas (aquecimento, cardio ou sem repetições).`}</div>`:''}</div>
  ${HIST.ask?`<div class="card"><h2>Em qual unidade está o arquivo?</h2><div class="chips">${['kg','lb'].map(u=>btn('hunit',u,unit===u?'pri':'',`data-id="${u}" aria-pressed="${unit===u}"`)).join('')}</div></div>`:''}
  <div class="card"><h2>Exercícios</h2><div class="mut">${lib} de ${names.size} reconhecidos na biblioteca. Os outros mantêm o nome original.</div>${[...names].slice(0,40).map(([from_,to])=>`<div class="row" style="padding:4px 0"><span class="grow mut" translate="no">${esc(from_)}</span><span class="grow">${norm(from_)===norm(to)?'✓':esc(to)}</span></div>`).join('')}</div>
  ${fresh.length?btn('hdo',fresh.length===1?'Importar 1 treino':`Importar ${fresh.length} treinos`,'pri wide'):''}`};
};
const histCard=()=>`<div class="card"><h2>Trazer histórico de outro app</h2><div class="mut">Arquivo CSV exportado do Hevy, Strong, FitNotes ou de uma planilha. Seus treinos antigos entram no histórico e nos gráficos.</div>${btn('hfile','Escolher CSV','pri wide')}</div>`;
async function readHistFile(file){
  try{
    if(file.size>15e6)throw new Error('big');
    HIST=readHistory(await file.text());go('histimp');
  }catch(e){
    await ask('Não deu para ler',{cols:'Não achei as colunas de data, exercício e repetições. Confira se o arquivo é o CSV de treinos.',empty:'O arquivo não tem séries com repetições.',big:'O arquivo passa de 15 MB. Envie um menor.'}[e.message]||'Algo falhou na leitura do arquivo.',[['Ok','pri']]);
  }
}
Object.assign(actions,{
  hfile:()=>document.getElementById('hist').click(),
  hunit(d){HIST.choice=d.id;render()},
  hdo(){
    const made=doImport(),ids=new Set(made.map(s=>s.id));HIST=null;save();go('history');
    toast(made.length===1?'1 treino importado':`${made.length} treinos importados`,()=>{S.sessions=S.sessions.filter(s=>!ids.has(s.id))});
  }
});
document.getElementById('hist').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)readHistFile(f)};
