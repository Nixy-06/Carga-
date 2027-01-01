'use strict';
/* ---------- metas ---------- */
const GOALTYPES=[['load','Carga máxima'],['rm','1RM estimado'],['body','Peso corporal'],['week','Treinos na semana'],['cmin','Cardio na semana']];
function goalNow(g){
  if(g.type==='cmin'){const w=weekStart(Date.now()).getTime();return cardioMinutes(cardioSessions().filter(s=>weekStart(s.date).getTime()===w))}
  if(g.type==='week'){const w=weekStart(Date.now()).getTime();return S.sessions.filter(s=>weekStart(s.date).getTime()===w).length}
  if(g.type==='body')return weights().at(-1)?.v??null;
  const p=points(g.ex);return p.length?Math.max(...p.map(x=>g.type==='rm'?x.rm:x.w)):0;
}
function goalReached(g){
  const v=goalNow(g);if(v==null)return false;
  if(g.type==='body'&&g.start>g.target)return v<=g.target+0.05;
  return v>=g.target-0.05;
}
function goalPct(g){
  const v=goalNow(g);if(v==null)return 0;
  const p=g.type==='body'&&g.start!=null&&g.start!==g.target?(g.start-v)/(g.start-g.target):v/g.target;
  return Math.max(0,Math.min(100,Math.round(p*100)));
}
const weeklyGoal=g=>g.type==='week'||g.type==='cmin';
const goalName=g=>g.type==='cmin'?'Cardio na semana':g.type==='body'?'Peso corporal':g.type==='week'?'Treinos na semana':g.ex;
function goalText(g){
  const v=goalNow(g);
  if(g.type==='week')return `${v} de ${g.target} nesta semana`;
  if(g.type==='cmin')return `${v} de ${g.target} min nesta semana`;
  const now=v==null?'–':fw(g.type==='rm'?Math.round(v*10)/10:v);
  if(g.type==='body')return `Agora ${now} ${U()} · meta ${fw(g.target)} ${U()}`;
  return `${g.type==='rm'?'1RM estimado':'Carga máxima'} · ${now} de ${fw(g.target)} ${U()}`;
}
function goalBox(g,del){
  const done=weeklyGoal(g)?goalReached(g):!!g.done||goalReached(g),pct=done?100:goalPct(g);
  return `<div class="goal"><div class="row"><h2 class="grow">${esc(goalName(g))}</h2>${done?'<span class="tag">ALCANÇADA ✓</span>':`<span class="mut">${pct}%</span>`}${del?btn('gdel',ic('x'),'del',`data-id="${esc(g.id)}"`,'Excluir meta'):''}</div><div class="bar"><i style="width:${pct}%"></i></div><div class="mut">${esc(goalText(g))}</div></div>`;
}
function goalsCard(){
  const list=(S.goals||[]).filter(g=>weeklyGoal(g)||!g.done).slice(0,3);
  return list.length?`<div class="card"><div class="row"><span class="tag grow">METAS</span>${btn('tab','Ver todas','link','data-id="goals"')}</div>${list.map(g=>goalBox(g)).join('')}</div>`:'';
}
/* marca as metas batidas e devolve as novas, para comemorar */
function checkGoals(){
  const out=[];
  (S.goals||[]).forEach(g=>{
    if(!goalReached(g))return;
    const w=weekStart(Date.now()).getTime();
    if(weeklyGoal(g)){if(g.done!==w){g.done=w;out.push(g)}}
    else if(!g.done){g.done=Date.now();out.push(g)}
  });
  return out;
}
function goalCheer(){const n=checkGoals();if(n.length){save();toast('Meta alcançada! 🎯');navigator.vibrate?.([60,60,120])}}
screens.goals=()=>{
  const type=V.gtype||'load',needEx=type==='load'||type==='rm';
  const names=allNames(),have=new Set(names.map(n=>norm(libFind(n)?.[0]??n)));
  const options=names.concat(LIB.map(x=>x[0]).filter(n=>!have.has(norm(n))));
  const label=type==='cmin'?'Minutos por semana':type==='week'?'Treinos por semana':type==='body'?`Peso que quer atingir (${U()})`:`Carga que quer atingir (${U()})`;
  const list=S.goals||[];
  return{title:'Metas',act:backBtn('progress'),html:`${list.length?`<div class="card">${list.map(g=>goalBox(g,true)).join('')}</div>`:empty('target','Nenhuma meta ainda')}
  <div class="card"><h2>Nova meta</h2><div class="chips">${GOALTYPES.map(([k,n])=>btn('gtype',n,type===k?'pri':'',`data-id="${k}" aria-pressed="${type===k}"`)).join('')}</div>
  ${needEx?`<label class="mut" style="display:block;margin-top:10px">Exercício<select id="g_ex">${options.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('')}</select></label>`:''}
  <label class="mut" style="display:block;margin-top:10px">${label}<input id="g_val" inputmode="decimal"></label>${btn('gsave','Criar meta','pri wide')}</div>`};
};
Object.assign(actions,{
  gtype(d){V.gtype=d.id;history.replaceState(V,'');render()},
  async gsave(){
    const type=V.gtype||'load',n=num(document.getElementById('g_val').value);
    const bad=!n||(type==='week'&&!(Number.isInteger(n)&&n>=1&&n<=14))||(type==='cmin'&&!(Number.isInteger(n)&&n>=10&&n<=3000))||(type==='body'&&!okWeight(toKg(n)));
    if(bad){await ask('Confira a meta','Informe um número válido maior que zero.',[['Ok','pri']]);return}
    const g={id:uid(),type,target:type==='week'||type==='cmin'?n:toKg(n),created:Date.now()};
    if(type==='load'||type==='rm')g.ex=document.getElementById('g_ex').value;
    if(type==='body')g.start=weights().at(-1)?.v??null;
    S.goals=S.goals||[];S.goals.push(g);
    if(!weeklyGoal(g)&&goalReached(g))g.done=Date.now();
    save();render();toast('Meta criada');
  },
  gdel(d){const back=take(S.goals,S.goals.findIndex(g=>g.id===d.id));save();render();toast('Meta excluída',back)}
});
