'use strict';
const screens={
install(){
  const mine=browserName();
  return{title:'Instalar o app',act:backBtn(S.profile.done?'home':'welcome'),html:(installed()?'<div class="card"><h2>Já está instalado ✓</h2><div class="mut">Você está usando o Carga como aplicativo.</div></div>':'')
  +(installEvent?btn('installnow','Instalar agora','pri wide')+'<div class="sec">Ou pelo menu</div>':'')
  +GUIDES.map(([k,n,steps,note])=>`<details class="card"${k===mine?' open':''}><summary>${n}${k===mine?' <span class="tag">SEU NAVEGADOR</span>':''}</summary><ol>${steps.map(s=>'<li>'+s+'</li>').join('')}</ol><div class="mut">${note}</div></details>`).join('')};
},
summary(){
  const s=S.sessions.find(x=>x.id===V.sid);if(!s){V={tab:'home'};return screens.home()}
  const n=streak();
  return{title:'Treino concluído',html:`<div class="hero"><div class="badge">${ic('check')}</div><h2>${esc(s.dayName)}</h2><div class="mut">${day(s.date)} · ${n} ${n===1?'dia':'dias'} em sequência</div></div>
  <div class="card stats"><div><span>Duração</span><b>${mins(s)} min</b></div><div><span>Volume</span><b>${fbig(volume(s))} ${U()}</b></div><div><span>Séries</span><b>${nsets(s)}</b></div></div>
  ${(S.goals||[]).filter(g=>V.goals?.includes(g.id)).map(g=>`<div class="card pr"><div class="tag">META ALCANÇADA</div>${goalBox(g)}</div>`).join('')}
  ${V.prs?.length?`<div class="sec">Recordes batidos</div>`+V.prs.map(([name,t])=>`<div class="card row pr">${ic('star')}<div class="grow"><h2>${esc(name)}</h2><div class="mut">${esc(t)}</div></div></div>`).join(''):''}
  ${asThing(volume(s))?`<div class="card">Hoje você levantou o equivalente a <b>${asThing(volume(s))}</b>.</div>`:''}
  <div class="sec">Exercícios</div><div class="card">${s.ex.map(e=>`<div class="row" style="padding:5px 0"><span class="grow">${esc(e.name)}</span><span class="mut">${work(e.sets).length} ${work(e.sets).length===1?'série':'séries'}</span></div>`).join('')}</div>${btn('sharecard','Compartilhar cartão','wide',`data-id="${esc(s.id)}"`)}${btn('tab','Fechar','pri wide','data-id="home"')}`};
},
templates(){
  return{title:'Escolha seu split',act:backBtn('train'),html:myTemplates()+Object.entries(TEMPLATES).map(([k,[n,sub,days]])=>`<div class="card"><h2>${n}</h2><div class="mut">${sub} · ${days.map(d=>d[0]).join(', ')}</div>${btn('tpl','Usar este','pri wide',`data-id="${k}"`)}</div>`).join('')+'<div class="mut" style="margin:4px 4px 16px">Montados com base no consenso do ACSM (2026): os de hipertrofia treinam os músculos grandes cerca de 2 vezes por semana, com perto de 10 séries ou mais. O 5×5 é focado em força. São modelos próprios, não programas oficiais dos autores citados. Depois de escolher, edite o que quiser.</div>'
  +btn('tab','Importar meu treino','wide','data-id="importer"')+btn('tab','Montar do zero','link wide','data-id="splits"')};
},
welcome(){
  const P=S.profile,first=!P.done;
  return{title:first?'Boas-vindas':'Editar perfil',act:first?'':backBtn('profile'),html:`<div class="card"><div class="mut" style="margin-bottom:12px">${first?'Vamos montar seu perfil. Os dados ficam só neste celular.':'Atualize seus dados.'}</div>
  <div class="mut">Idioma</div>${langChips()}<label class="mut">Nome<input id="w_name" maxlength="40" autocomplete="given-name" value="${esc(P.name)}"></label>
  <label class="mut">Idade<input id="w_age" inputmode="numeric" value="${esc(P.age??'')}"></label>
  <label class="mut">Altura (cm)<input id="w_height" inputmode="decimal" placeholder="ex.: 175" value="${esc(P.height??'')}"></label>
  <label class="mut">Peso (${U()})<input id="w_weight" inputmode="decimal" placeholder="ex.: 75,5" value="${weights().length?fw(weights().at(-1).v):''}"></label>
  ${btn('wsave',first?'Começar':'Salvar','pri wide')}${first?btn('wskip','Pular por agora','link wide'):''}</div>${first?installCard():''}`};
},
importer(){
  return{title:'Importar',act:backBtn('train'),html:`${histCard()}${scanCard()}<div class="card"><h2>Importar por texto</h2><div class="mut" style="margin-bottom:10px">Traga seu treino das Notas, do WhatsApp ou de um arquivo.</div>
  <div class="row">${btn('ipaste','Colar texto','pri grow')}${btn('ifile','Abrir .txt','grow')}</div>
  <label class="mut" style="display:block;margin-top:12px">Treino<textarea id="itext" rows="10" placeholder="Segunda - Push&#10;Supino reto 3x8-12&#10;Elevação lateral 3x15&#10;&#10;Quarta - Pull&#10;Puxada alta 3x10">${esc(IMP.text)}</textarea></label>
  <label class="mut">Nome do split<input id="iname" maxlength="60" placeholder="ex.: Meu PPL" value="${esc(IMP.name)}"></label>
  <label class="row mut" style="margin-top:10px"><input type="checkbox" id="iuse" style="width:20px;height:20px" ${IMP.use?'checked':''}> Usar como split ativo</label></div>
  <div id="prev">${preview()}</div>
  <div class="card"><h2>A foto não saiu boa?</h2><div class="mut">Copie o pedido abaixo, envie a um assistente de IA junto com o arquivo e cole a resposta aqui. Confira a prévia antes de criar.</div>${btn('iprompt','Copiar pedido','wide')}</div>`};
},
home(){
  const mon=weekStart(Date.now()),plan=sched();
  let h=`<div class="card"><div class="week">${['S','T','Q','Q','S','S','D'].map((l,i)=>{const d=shift(mon,i),on=S.sessions.some(s=>same(s.date,d));return `<div><small>${l}</small><i class="${on?'on ':''}${plan?.[i]?'plan ':''}${same(d,Date.now())?'today':''}">${d.getDate()}</i></div>`}).join('')}</div></div>`;
  h+=cardioResume();
  h+=S.draft?`<div class="card"><span class="tag">EM ANDAMENTO</span><h2>${esc(S.draft.dayName)}</h2>${btn('resume','Continuar treino','pri wide')}</div>`:todayCard();
  h+=statsStrip()+lastRow()+noticeLine();
  return{title:'Início',html:h};
},
train(){
  const s=split();
  let h=(S.draft?btn('resume','Continuar treino: '+esc(S.draft.dayName),'pri wide'):'')+cardioResume();
  h+=`<div class="sec">Rotinas ${btn('tab','Gerenciar splits','link','data-id="splits"')}</div><div class="mut" style="margin:0 2px 10px">${esc(s?.name||'')}</div>`;
  (s?.days||[]).forEach(d=>h+=`<div class="card"><div class="row"><h2 class="grow">${esc(d.name)}</h2><span class="tag">${WD.filter((_,i)=>s.week?.[i]===d.id).join(' · ')}</span></div><div class="mut">${d.ex.map(e=>esc(e.name)).join(', ')||'Sem exercícios'}</div>${btn('start','Iniciar rotina','pri wide',`data-id="${d.id}"`)}</div>`);
  if(!s?.days.length)h+=empty('dumb','Adicione treinos em Gerenciar splits.');
  h+=`<div class="row">${btn('start','+ Treino vazio','grow','data-id=""')}${btn('tab','+ Cardio','grow','data-id="cardio"')}</div><div class="sec">Mais</div>${btn('tab','Splits prontos','wide','data-id="templates"')}${btn('tab','Importar meu treino','wide','data-id="importer"')}${btn('tab','Biblioteca','wide','data-id="library"')}`;
  return{title:'Treino',html:h};
},
session(){
  const D=S.draft;if(!D){V={tab:'train'};return screens.train()}
  const ok=D.ex.flatMap(e=>e.sets.filter(t=>t.ok));
  const lifted=D.ex.flatMap(e=>e.sets.filter(t=>t.ok).flatMap(t=>isUni(e.name)?[t,{w:t.w2??t.w,r:t.r2??t.r}]:[t]));
  let h=`<div class="card stats"><div><span>Duração</span><b><span id="clock" style="font-size:18px;color:var(--acc)">${Math.floor((Date.now()-D.date)/60000)}</span> min</b></div><div><span>Volume</span><b>${fmt(Math.round(lifted.reduce((a,t)=>a+(num(t.w)||0)*num(t.r),0)))} ${U()}</b></div><div><span>Séries</span><b>${work(ok).length}</b></div></div>`;
  h+=(lightNow()?'<div class="stall" style="margin:0 0 12px"><b>Semana leve.</b> Use cerca de 10% menos carga e pare antes da falha.</div>':'')+ghostCard(D);
  const open=ssGroup(D.ex,curEx(D));
  D.ex.forEach((e,i)=>{
    const sl=ssLabels(D.ex);exKey(e);
    if(i<open[0]||i>open[1]){
      const n=work(e.sets).length,ok_=work(e.sets.filter(t=>t.ok)).length;
      h+=`<div class="card exmin row${sl[i]?' ss':''}" data-a="xopen" data-i="${i}" role="button" tabindex="0" aria-expanded="false"><div class="grow">${sl[i]?`<span class="tag">${sl[i]}</span> `:''}<span class="exmin-name">${esc(e.name)}</span></div><span class="mut">${exDone(e)?ic('check'):''}${ok_}/${n}</span>${ic('down')}</div>`;
      return;
    }
    const l=last(e.name);
    const up=suggestion(e),stl=up||lightNow()?null:stall(e.name),ref=p=>p&&lightNow()?lighter(p.w):p?.w;
    const labels=rowLabels(e.sets),note=S.notes[norm(e.name)]||'';
    h+=`<div class="card${sl[i]?' ss':''}">${sl[i]?`<span class="tag">${sl[i]}</span>`:''}<div class="row"><h2 class="ex-name grow">${esc(e.name)}</h2>${btn('xmenu',ic('dots'),'round',`data-i="${i}"`,'Mais opções')}</div>${e.orig?`<div class="mut">No lugar de ${esc(e.orig)} ${e.sets.some(t=>t.ok)?'':btn('unbusy','Voltar','link',`data-i="${i}"`)}</div>`:''}
    <div class="mut">${e.reps?'Alvo: '+esc(e.reps)+' reps · ':''}${l?'Última: '+day(l.date):'Sem registro anterior'}</div>
    <div class="row exquick">${e.warm?.length?'':btn('warm',ic('flame')+'<span>Aquecimento</span>','',`data-i="${i}"`)}${btn('exrest',ic('clock')+`<span>${restOf(e.name)?mmss(restOf(e.name)):'Sem descanso'}</span>`,'',`data-i="${i}"`,'Descanso deste exercício')}</div>
    ${up?`<div class="up row"><span class="grow">${tr(up.why)} ${tr('Tente')} <b>${fw(up.w)} ${U()}</b>.</span>${e.up?'<span class="tag">APLICADO</span>':btn('useup','Usar','pri',`data-i="${i}"`)}</div>`:''}
    ${note||V.note===e.key?`<textarea class="wide" rows="1" placeholder="Anotações (ajuste do banco, pegada…)" data-note="${i}">${esc(note)}</textarea>`:''}
    ${stl?`<div class="stall"><b>Sem evolução há ${stl.weeks} semanas.</b> ${stallTip(stl)}</div>`:''}
    ${warmBlock(e,i)}
    <div class="sets"><span class="h">Série</span><span class="h">Anterior</span><span class="h">${U()}</span><span class="h">Reps</span><span class="h">Feito</span>`;
    e.sets.forEach((t,j)=>{
      const p=l?.sets[j],c=t.ok?'done':'',d=`data-i="${i}" data-j="${j}"`;
      const uni=isUni(e.name),pw=p?.w2??p?.w,pr=p?.r2??p?.r;
      h+=`${btn('setmenu',labels[j],'num'+(isMini(t)?' mini':''),d,'Opções da série '+(j+1))}<span class="prev">${uni?'<b>E</b> ':''}${p?fw(p.w)+' × '+esc(p.r):'–'}</span>
      <input class="${c}" inputmode="decimal" aria-label="Peso, série ${j+1}" data-f="w" ${d} value="${esc(t.w)}" placeholder="${p?fw(ref(p)):''}">
      <input class="${c}" inputmode="numeric" aria-label="Repetições, série ${j+1}" data-f="r" ${d} value="${esc(t.r)}" placeholder="${p?esc(p.r):''}">
      ${btn('check',ic('check'),c,d,'Marcar série '+(j+1))}${uni?`<span></span><span class="prev"><b>D</b> ${p?fw(pw)+' × '+esc(pr):'–'}</span>
      <input class="${c}" inputmode="decimal" aria-label="Peso direito, série ${j+1}" data-f="w2" ${d} value="${esc(t.w2??'')}" placeholder="${p?fw(ref({w:pw})):''}">
      <input class="${c}" inputmode="numeric" aria-label="Repetições direito, série ${j+1}" data-f="r2" ${d} value="${esc(t.r2??'')}" placeholder="${p?esc(pr):''}"><span></span>`:''}${rirRow(t,i,j)}`;
    });
    h+=`</div>${btn('sadd','+ Adicionar série','wide',`data-i="${i}"`)}</div>`;
  });
  h+=btn('xadd','+ Adicionar exercício','pri wide')+btn('libpick','Escolher da biblioteca','wide','data-id="session"')+btn('discard','Descartar treino','del wide');
  return{title:D.dayName,html:h,act:btn('finish','Concluir','pri')};
},
splits(){
  let h='';
  S.splits.forEach(s=>h+=`<div class="card"><div class="row"><div class="grow"><h2>${esc(s.name)}</h2><div class="mut">${s.days.map(d=>esc(d.name)).join(' · ')||'Sem treinos'}</div></div>${s.id===split().id?'<span class="tag">ATIVO</span>':''}</div>
  <div class="row" style="margin-top:9px;flex-wrap:wrap">${btn('edit','Editar','pri',`data-id="${s.id}"`)}${s.id===split().id?'':btn('use','Usar este','',`data-id="${s.id}"`)}${btn('dup','Duplicar','link',`data-id="${s.id}"`)}${S.splits.length>1?btn('spdel','Excluir','del',`data-id="${s.id}"`):''}</div></div>`);
  return{title:'Splits',html:h+btn('spnew','+ Novo split','pri wide'),act:backBtn('train')};
},
split(){
  const s=S.splits.find(x=>x.id===V.id);if(!s){V={tab:'splits'};return screens.splits()}
  let h=`<div class="sec">Nome do split</div><input data-sname value="${esc(s.name)}" maxlength="60" aria-label="Nome do split"><div class="sec">Treinos na ordem</div>`;
  s.days.forEach((d,i)=>h+=`<div class="card"><div class="row"><div class="grow"><h2>${esc(d.name)}</h2><div class="mut">${d.ex.length} ${d.ex.length===1?'exercício':'exercícios'}</div></div>${btn('dup_',ic('up'),'ic',`data-i="${i}" data-n="-1"`,'Subir')}${btn('dup_',ic('down'),'ic',`data-i="${i}" data-n="1"`,'Descer')}</div><div class="row" style="margin-top:8px">${btn('dedit','Editar exercícios','',`data-id="${d.id}"`)}${btn('ddel','Excluir','del',`data-i="${i}"`)}</div></div>`);
  return{title:'Editar split',html:h+btn('dnew','+ Novo treino','pri wide')+weekEditor(s),act:btn('back',ic('back'),'round','','Voltar')};
},
day(){
  const s=S.splits.find(x=>x.id===V.id),d=s?.days.find(x=>x.id===V.day);if(!d){V={tab:'splits'};return screens.splits()}
  let h=`<div class="sec">Nome do treino</div><input data-dname value="${esc(d.name)}" maxlength="40" aria-label="Nome do treino"><div class="sec">Exercícios</div>`;
  d.ex.forEach((e,i)=>h+=`<div class="card"><input data-ex="name" data-i="${i}" value="${esc(e.name)}" maxlength="60" aria-label="Nome do exercício">
  <div class="row" style="margin-top:8px"><label class="grow mut">Séries<input inputmode="numeric" data-ex="sets" data-i="${i}" value="${esc(e.sets)}"></label><label class="grow mut">Reps alvo<input data-ex="reps" data-i="${i}" value="${esc(e.reps)}" placeholder="ex.: 8-12" maxlength="12"></label></div>
  <label class="mut" style="display:block;margin-top:8px">Técnica<select data-tech="${i}">${TECHS.map(([k,n])=>`<option value="${k}"${techOf(e.kinds)===k?' selected':''}>${n}</option>`).join('')}</select></label>
  ${i<d.ex.length-1?btn('dss',e.ss?'Desfazer superset':'Unir com o próximo (superset)','link',`data-i="${i}"`):''}${btn('uni',isUni(e.name)?'Unilateral (E/D) ✓':'Unilateral (E/D)','link',`data-i="${i}" aria-pressed="${isUni(e.name)}"`)}<div class="row" style="margin-top:8px">${btn('emove',ic('up'),'ic',`data-i="${i}" data-n="-1"`,'Subir')}${btn('emove',ic('down'),'ic',`data-i="${i}" data-n="1"`,'Descer')}<span class="grow"></span>${btn('edel','Remover','del',`data-i="${i}"`)}</div></div>`);
  return{title:d.name,html:h+btn('enew','+ Adicionar exercício','pri wide')+btn('libpick','Escolher da biblioteca','wide','data-id="day"'),act:btn('back',ic('back'),'round','','Voltar')};
},
profile(){
  const P=S.profile,name=P.name||'Seu nome',photo=String(P.photo||'').startsWith('data:image/')?`<img src="${esc(P.photo)}" alt="">`:esc((P.name||'?')[0].toUpperCase());
  const h=`<div class="row" style="margin-bottom:16px">${btn('photo',photo,'ava','','Trocar foto')}<div class="grow stats"><div><span>Treinos</span><b>${S.sessions.length}</b></div><div><span>Sequência</span><b>${streak()} ${streak()===1?'dia':'dias'}</b></div><div><span>Séries</span><b>${S.sessions.reduce((a,s)=>a+nsets(s),0)}</b></div></div></div>
  ${P.age||P.height?`<div class="mut" style="margin:-6px 2px 14px">${[P.age?esc(P.age)+' anos':'',P.height?esc(P.height)+' cm':''].filter(Boolean).join(' · ')}</div>`:''}
  ${weightCard()}${btn('tab',ic('body')+'Medidas','wide','data-id="measures"')}`;
  return{title:name,html:h,act:btn('pname',ic('pen'),'round','','Editar perfil')+btn('tab',ic('gear'),'round','data-id="backup"','Configurações e backup')};
},
progress(){
  const grid=[['goals','target','Metas'],['stats','chart','Estatísticas'],['exercises','dumb','Exercícios'],['calendar','cal','Calendário'],['muscles','bars','Músculos'],['month','star','Resumo do mês']];
  return{title:'Progresso',html:`<div class="grid tiles">${grid.map(([k,i,l])=>btn('tab',ic(i)+l,'',`data-id="${k}"`)).join('')}</div>${goalsCard()}<div class="sec">Treinos ${S.sessions.length?btn('tab','Ver todos','link','data-id="history"'):''}</div>${S.sessions.length?S.sessions.slice(-3).reverse().map(workoutCard).join(''):empty('dumb','Sem treinos')}<div class="sec">Evolução</div>${weekly()}${milestoneCard()}`};
},
history(){
  return{title:'Histórico',html:S.sessions.length?[...S.sessions].reverse().map(workoutCard).join(''):empty('dumb','Sem treinos'),act:backBtn('progress')};
},
stats(){
  const n=S.sessions.length,sum=f=>S.sessions.reduce((a,s)=>a+f(s),0),since=shift(Date.now(),-30);
  const count=new Map();S.sessions.filter(s=>s.date>=since).forEach(s=>s.ex.forEach(e=>count.set(e.name,(count.get(e.name)||0)+work(e.sets).length)));
  const top=[...count].sort((a,b)=>b[1]-a[1]).slice(0,8),box=(l,v)=>`<div class="card" style="margin:0"><div class="mut">${l}</div><h2>${v}</h2></div>`;
  return{title:'Estatísticas',act:backBtn('progress'),html:`<div class="grid">${box('Treinos',n)}${box('Tempo total',fmt(sum(mins))+' min')}${box('Volume total',fbig(sum(volume))+' '+U())}${box('Repetições',sum(reps))}${box('Média por treino',Math.round(sum(mins)/Math.max(1,S.sessions.filter(mins).length))+' min')}${box('Dias em sequência',streak())}</div>
  ${(()=>{const l=exNames().map(n=>[n,stall(n)]).filter(x=>x[1]);return l.length?'<div class="sec">Estagnação</div>'+l.map(([n,s])=>`<div class="card"><h2>${esc(n)}</h2><div class="mut">Sem evolução há ${s.weeks} semanas. ${stallTip(s)}</div></div>`).join(''):''})()}
  <div class="sec">Séries nos últimos 30 dias</div>${top.length?'<div class="card">'+top.map(([k,v])=>`<div class="row" style="padding:6px 0"><span class="grow">${esc(k)}</span><b>${v}</b></div>`).join('')+'</div>':empty('chart','Ainda sem dados')}`};
},
muscles(){
  const now=weekMuscles(0),prev=weekMuscles(1),keys=MUSCLES.filter(k=>now[k]||prev[k]),max=Math.max(1,...keys.map(k=>Math.max(now[k]||0,prev[k]||0)));
  const rows=keys.map(k=>`<div style="margin-top:12px"><div class="row"><b class="grow">${k}</b><span>${now[k]||0} <span class="mut">· antes ${prev[k]||0}</span></span></div><div class="bar"><i style="width:${(now[k]||0)/max*100}%"></i></div></div>`).join('');
  const data=regionData(),mode=V.mmode==='rest'?'rest':'sets',sel=Object.hasOwn(REGIONS,V.region)?V.region:'';
  let detail='<div class="mut" style="margin-top:10px">Toque num músculo para ver os detalhes.</div>';
  if(sel){
    const r=data[sel],list=Object.entries(r.ex).sort((a,b)=>b[1]-a[1]);
    detail=`<div class="region"><div class="row"><b class="grow">${REGIONS[sel]}</b><span>${setsText(r.sets)}</span></div><div class="mut">${agoText(r.last).replace(/^./,c=>c.toUpperCase())}</div>${list.map(([n,v])=>`<div class="row mut"><span class="grow">${esc(n)}</span><span>${fmt(v)}</span></div>`).join('')||'<div class="mut">Nada nesta semana.</div>'}</div>`;
  }
  return{title:'Músculos',act:backBtn('progress'),html:`<div class="card"><h2>Mapa muscular</h2><div class="chips">${[['sets','Séries da semana'],['rest','Último treino']].map(([k,l])=>btn('mmode',l,mode===k?'pri':'',`data-id="${k}" aria-pressed="${mode===k}"`)).join('')}</div><div class="chips">${[['2d','2D'],['3d','3D']].map(([k,l])=>btn('mdim',l,(S.map3d?'3d':'2d')===k?'pri':'',`data-id="${k}" aria-pressed="${(S.map3d?'3d':'2d')===k}"`)).join('')}</div>${S.map3d?body3d(data,mode,sel):bodyMap(data,mode,sel)}<div class="mut">${mode==='rest'?'Cor mais forte: treinado há menos tempo. Sem cor: 4 dias ou mais.':'Cor cheia: 10 séries ou mais. Série direta conta 1; auxiliar, meia (estimativa).'}</div>${detail}${S.map3d?m3dCredit():''}</div>
  <div class="card"><h2>Séries nesta semana</h2><div class="mut">"Antes" é a semana passada. Conta só o músculo principal; aquecimento fica de fora.</div>${rows||'<div class="mut" style="margin-top:12px">Sem treinos nas últimas duas semanas.</div>'}</div>
  <div class="sec">Corrigir músculo</div><div class="card">${allNames().map(n=>`<label class="row" style="margin-top:8px"><span class="grow">${esc(n)}</span><select style="width:150px;flex:none" data-muscle="${esc(n)}">${MUSCLES.map(m=>`<option${m===muscleOf(n)?' selected':''}>${m}</option>`).join('')}</select></label>`).join('')||'<div class="mut">Nenhum exercício.</div>'}</div>`};
},
library(){
  const muscles=MUSCLES.filter(m=>LIB.some(x=>muscleOf(x[0])===m));
  return{title:V.pick?'Adicionar exercício':'Biblioteca',act:backHist(),html:`<input id="lsearch" type="search" placeholder="Buscar exercício" aria-label="Buscar exercício" value="${esc(V.q||'')}"><div class="chips line">${[['','Todos'],...muscles.map(m=>[m,m])].map(([k,n])=>btn('lmuscle',n,(V.lm||'')===k?'pri':'',`data-id="${k}" aria-pressed="${(V.lm||'')===k}"`)).join('')}</div><div id="liblist" style="margin-top:12px">${libList()}</div>`};
},
libitem(){
  const x=libFind(V.ex);if(!x)return{title:'Biblioteca',act:backHist(),html:empty('dumb','Nenhum exercício encontrado')};
  const [main,aux]=regionsOf(x[0]),names=a=>a.map(k=>REGIONS[k]),done=points(x[0]).length;
  const row=(l,a)=>a.length?`<div class="row" style="margin-top:6px;align-items:flex-start"><span class="mut" style="width:96px;flex:none">${l}</span><span class="grow">${names(a).map(n=>`<span class="pill">${n}</span>`).join(' ')}</span></div>`:'';
  const add=V.pick?btn('libadd',V.pick==='day'?'Adicionar ao split':'Adicionar ao treino','pri wide',`data-id="${esc(x[0])}"`):S.draft?btn('libadd','Adicionar ao treino atual','pri wide',`data-id="${esc(x[0])}"`):'';
  return{title:libName(x),act:backHist(),html:`<div class="card">${row('Principal',main)}${row('Auxiliares',aux)}<div class="row" style="margin-top:6px"><span class="mut" style="width:96px;flex:none">Equipamento</span><span>${equipOf(x)}</span></div></div>
  <div class="card"><h2>Como fazer</h2><ol class="steps">${x[3+LANGI].map(t=>`<li translate="no">${esc(t)}</li>`).join('')}</ol><div class="mut">Orientação geral. Se sentir dor, pare e procure um profissional.</div></div>${btn('yt','▶ Ver execução no YouTube','wide',`data-id="${esc(x[0])}"`)}${add}${done?btn('exopen','Ver meu histórico','wide',`data-id="${esc(x[0])}"`):''}`};
},
review(){return reviewScreen()},
exercises(){
  return{title:'Exercícios',act:backBtn('progress'),html:allNames().map(n=>{const p=points(n);return `<div class="card row" data-a="exopen" data-id="${esc(n)}" role="button" tabindex="0"><div class="grow"><h2>${esc(n)}</h2><div class="mut">${p.length?p.length+(p.length===1?' treino':' treinos')+' · recorde '+fw(Math.max(...p.map(x=>x.w)))+' '+U():'Sem registros'}</div></div><span class="mut">${ic('right')}</span></div>`}).join('')||empty('dumb','Nenhum exercício')};
},
exercise(){
  const name=V.ex,p=points(name),act=backBtn('exercises');
  if(!p.length)return{title:name,act,html:empty('chart','Ainda sem dados para este exercício')};
  const byW=p.some(x=>x.w>0),val=x=>byW?uw(x.w):x.r;
  const all=p.flatMap(x=>x.sets.map(t=>({w:t.w||0,r:t.r,date:x.date})));
  const top=[...all].sort((a,b)=>b.w-a.w||b.r-a.r)[0],best=[...all].sort((a,b)=>rm(b)-rm(a))[0],vol=[...all].sort((a,b)=>b.w*b.r-a.w*a.r)[0],mr=[...all].sort((a,b)=>b.r-a.r)[0];
  const rec=(t,v,d)=>`<div class="card row"><div class="grow"><div class="mut">${t}</div><h2>${v}</h2></div><span class="mut">${day(d)}</span></div>`;
  return{title:name,act,html:`<div class="card"><h2>${byW?`Maior carga por treino (${U()})`:'Máximo de reps por treino'}</h2>${chart(p,val)}</div><div class="sec">Recordes pessoais</div>`
  +(byW?rec('Maior carga',`${fw(top.w)} ${U()} × ${esc(top.r)}`,top.date)+rec('1RM estimado (fórmula de Epley)',fw(Math.round(rm(best)*10)/10)+' '+U(),best.date)+rec('Série com mais volume',`${fw(vol.w)} ${U()} × ${esc(vol.r)}`,vol.date):rec('Mais repetições',esc(mr.r),mr.date))};
},
measures(){
  const list=[...S.measures].sort((a,b)=>a.date-b.date),w=weights();
  return{title:'Medidas',act:backBtn('profile'),html:`<div class="card"><h2>Novo registro</h2>${MEAS.map(([k,l])=>`<label class="mut">${measLabel(k,l)}<input inputmode="decimal" id="m_${k}"></label>`).join('')}${btn('msave','Salvar medidas','pri wide')}</div>
  ${w.length?`<div class="card"><h2>Peso corporal (${U()})</h2>${chart(w,x=>uw(x.v))}</div>`:''}<div class="sec">Registros</div>${list.length?list.reverse().map(m=>`<div class="card row"><div class="grow"><h2>${day(m.date)}</h2><div class="mut">${MEAS.filter(([k])=>m.vals[k]!=null).map(([k,l])=>l.replace(/ \(.*/,'')+': '+(k==='weight'?fw(m.vals[k]):fmt(m.vals[k]))).join(' · ')}</div></div>${btn('mdel',ic('x'),'del',`data-id="${esc(m.id)}"`,'Excluir registro')}</div>`).join(''):empty('body','Nenhuma medida ainda')}`};
},
calendar(){
  const base=new Date();base.setDate(1);base.setMonth(base.getMonth()+(V.month||0));
  const y=base.getFullYear(),m=base.getMonth(),off=(base.getDay()+6)%7,days=new Date(y,m+1,0).getDate();
  let cells=['S','T','Q','Q','S','S','D'].map(l=>`<span class="mut">${l}</span>`).join('')+'<span></span>'.repeat(off);
  for(let i=1;i<=days;i++){const d=new Date(y,m,i),on=S.sessions.some(s=>same(s.date,d));cells+=btn('pick',i,`${on?'on ':''}${same(d,Date.now())?'today ':''}${V.sel===i?'sel':''}`,`data-id="${i}"`)}
  const picked=V.sel?S.sessions.filter(s=>same(s.date,new Date(y,m,V.sel))):[];
  const title=base.toLocaleDateString(LOCALE,{month:'long',year:'numeric'});
  return{title:'Calendário',act:backBtn('progress'),html:`<div class="card row">${flame.replace('<svg','<svg style="width:40px;height:40px;fill:#ff9f0a"')}<div class="grow"><h2 style="font-size:24px">${streak()} ${streak()===1?'dia':'dias'}</h2><div class="mut">em sequência · ${trainedSet().size} dias treinados no total</div></div></div><div class="card"><div class="row" style="margin-bottom:12px">${btn('month',ic('left'),'ic','data-n="-1"','Mês anterior')}<h2 class="grow" style="text-align:center">${title[0].toUpperCase()+title.slice(1)}</h2>${btn('month',ic('right'),'ic','data-n="1"','Próximo mês')}</div><div class="cal">${cells}</div></div>${V.sel?(picked.length?picked.map(workoutCard).join(''):empty('cal','Sem treino neste dia')):''}`};
},
backup(){
  const sec=Object.hasOwn(CFGS,V.id||'')?V.id:'';
  if(!sec)return{title:'Configurações',act:backBtn('profile'),html:Object.entries(CFGS).map(([k,[i,n,d]])=>btn('tab',`${ic(i)}<span class="grow"><b>${n}</b><span class="mut">${d}</span></span>`,'setrow',`data-id="backup" data-sec="${k}"`)).join('')+`<div class="mut" style="text-align:center">Carga · versão ${VERSION}</div>`};
  if(sec==='geral')return{title:CFGS.geral[1],act:backBtn('backup'),html:`${langCard()}<div class="card"><h2>Unidade de peso</h2><div class="chips">${['kg','lb'].map(u=>btn('unit',u,U()===u?'pri':'',`data-id="${u}" aria-pressed="${U()===u}"`)).join('')}</div></div><div class="card"><h2>Números do Início</h2><div class="mut">Escolha até 3</div><div class="chips">${Object.entries(HSTATS).map(([k,[n]])=>btn('hstat',n,homeStats().includes(k)?'pri':'',`data-id="${k}" aria-pressed="${homeStats().includes(k)}"`)).join('')}</div></div>`};
  if(sec==='aparencia')return{title:CFGS.aparencia[1],act:backBtn('backup'),html:`<div class="card"><h2>Tema</h2><div class="themes">${Object.entries(THEMES).map(([k,[n,bg,,acc]])=>btn('theme',`<span class="sw" style="background:linear-gradient(135deg,${bg} 50%,${acc} 50%)"></span>${n}`,themeId()===k?'on':'',`data-id="${k}" aria-pressed="${themeId()===k}"`)).join('')}</div></div><div class="card"><h2>Estilo de animação</h2><div class="mut">Muda as transições e o efeito ao marcar uma série. Toque para ver.</div><div class="chips">${[['auto','Do tema ('+FXNAMES[THEMES[themeId()][4]]+')'],...Object.entries(FXNAMES)].map(([k,n])=>btn('fx',n,(Object.hasOwn(FXNAMES,S.fx)?S.fx:'auto')===k?'pri':'',`data-id="${k}"`)).join('')}</div>${calm.matches?'<div class="mut" style="margin-top:8px">As animações estão desligadas; ligue no cartão Animações.</div>':''}</div><div class="card"><h2>Animações</h2><div class="mut">${calm.matches?'Desligadas':'Ligadas'}${S.motion?'':' (seguindo o celular)'}${reduceQ.matches?'. O celular pede para reduzir.':'.'}</div>${btn('motion',calm.matches?'Ligar animações':'Desligar animações',calm.matches?'pri wide':'wide',`data-id="${calm.matches?'on':'off'}"`)}</div>`};
  if(sec==='treino')return{title:CFGS.treino[1],act:backBtn('backup'),html:`<div class="card"><h2>Descanso</h2><label class="mut">Segundos entre séries (0 desliga)<input inputmode="numeric" data-rsecs value="${esc(S.restSecs)}"></label>
  <div class="row" style="margin-top:10px"><span class="grow mut">Manter a tela ligada durante o treino</span>${btn('awake',S.awake?'Ligado':'Desligado',S.awake?'pri':'')}</div></div>${notifyCard()}${warmCard()}<div class="card"><h2>Durante o treino</h2><div class="row"><span class="grow mut">Modo fantasma: comparar com a última vez</span>${btn('ghost',S.ghost?'Ligado':'Desligado',S.ghost?'pri':'')}</div>
  <div class="row" style="margin-top:10px"><span class="grow mut">Perguntar as reps na reserva após cada série</span>${btn('riron',S.rirOn?'Ligado':'Desligado',S.rirOn?'pri':'')}</div></div><div class="card"><h2>Semana leve</h2><div class="mut">${inDeload()?'Ligada até '+shortDate(S.deloadUntil)+'.':'7 dias com menos séries e cerca de 10% menos carga.'}</div>${btn('deload',inDeload()?'Encerrar':'Começar agora','wide',`data-id="${inDeload()?'stop':'start'}"`)}</div><div class="card"><h2>Progressão</h2><label class="mut">Quanto sugerir a mais, em ${U()} (0 desliga)<input inputmode="decimal" data-inc value="${fmt(incNow())}"></label><div class="mut" style="margin-top:8px">A sugestão aparece em exercícios com reps alvo definidas (Splits → Editar).</div></div>`};
  if(sec==='dados')return{title:CFGS.dados[1],act:backBtn('backup'),html:`<div class="card"><h2>Exportar backup</h2><div class="mut">Seus dados ficam só neste celular. Limpar os dados do Chrome ou do app apaga tudo, então guarde um backup de vez em quando.</div><div class="mut" style="margin-top:8px">${lastBackupText()}</div>${btn('backupnow','Fazer backup agora','pri wide')}${btn('export','Baixar backup','wide')}${btn('copy','Copiar backup como texto','wide')}${btn('csv','Baixar planilha (CSV)','wide')}<textarea id="out" class="wide" rows="4" hidden readonly></textarea><div class="mut" style="margin-top:12px">Lembrar de fazer backup</div><div class="chips">${[[7,'7 dias'],[14,'14 dias'],[30,'30 dias'],[0,'Nunca']].map(([n,l])=>btn('bevery',l,backupEvery()===n?'pri':'',`data-id="${n}" aria-pressed="${backupEvery()===n}"`)).join('')}</div></div>${filesCard()}<div class="card"><h2>Importar</h2><div class="mut">Substitui os dados atuais pelos do backup.</div>${btn('import','Escolher arquivo','wide')}<textarea id="in" class="wide" rows="3" placeholder="ou cole o texto do backup aqui"></textarea>${btn('paste','Importar texto colado','wide')}</div>`};
  if(sec==='app')return{title:CFGS.app[1],act:backBtn('backup'),html:`${offlineCard()}<div class="card"><h2>Instalar como app</h2><div class="mut">Passo a passo para Chrome, Firefox, Brave e Safari.</div>${btn('tab','Ver tutorial','wide','data-id="install"')}</div>`};
}
};
function chart(p,val){
  const W=320,H=150,max=Math.max(...p.map(val)),min=Math.min(...p.map(val)),span=max-min||1;
  const x=i=>p.length===1?W/2:40+i*(W-52)/(p.length-1),y=v=>max===min?H/2:14+(max-v)/span*(H-44);
  const d=t=>new Date(t).toLocaleDateString(LOCALE,{day:'2-digit',month:'2-digit'});
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Evolução de ${fmt(val(p[0]))} para ${fmt(val(p[p.length-1]))}">
  <text x="0" y="${y(max)+4}">${fmt(max)}</text>${max!==min?`<text x="0" y="${y(min)+4}">${fmt(min)}</text>`:''}
  <polyline fill="none" style="stroke:var(--acc)" stroke-width="2.5" points="${p.map((q,i)=>x(i)+','+y(val(q))).join(' ')}"/>
  ${p.map((q,i)=>`<circle cx="${x(i)}" cy="${y(val(q))}" r="3.5" style="fill:var(--acc)"/>`).join('')}
  <text x="${p.length===1?W/2-16:40}" y="${H-4}">${d(p[0].date)}</text>${p.length>1?`<text x="${W}" y="${H-4}" text-anchor="end">${d(p[p.length-1].date)}</text>`:''}</svg>`;
}
function render(){
  applyTheme();applyMotion();
  const r=screens[S.profile.done||V.tab==='install'?V.tab:'welcome']();
  nav.hidden=!S.profile.done;
  title.textContent=r.title;view.innerHTML=r.html;
  /* o filtro escolhido continua à vista na fileira que desliza */
  const line=view.querySelector('.chips.line'),sel=line?.querySelector('.pri');if(sel)line.scrollLeft=sel.offsetLeft-line.offsetLeft-(line.clientWidth-sel.offsetWidth)/2;
  if(V.tab==='muscles'&&S.map3d)m3dMount();if(V.tab==='backup'){showStorage();if(window.caches)checkReader()}act.innerHTML=(S.profile.done&&['home','train','progress','profile'].includes(V.tab)?fireBtn():'')+(r.act||'');
  const root={home:'home',install:'home',summary:'home',train:'train',cardio:'train',session:'train',splits:'train',split:'train',day:'train',templates:'train',importer:'train',review:'train',histimp:'train',library:'train',libitem:'train',profile:'profile',welcome:'profile',measures:'profile',backup:'profile'}[V.tab]||'progress';
  if(!nav.firstChild)nav.innerHTML='<i class="ind"></i>'+[['home','home','Início'],['train','dumb','Treino'],['progress','chart','Progresso'],['profile','user','Perfil']].map(([k,i,l])=>btn('tab',`<span>${ic(i)}</span>${l}`,'',`data-id="${k}"`)).join('');
  nav.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.id===root));
  nav.firstChild.style.transform=`translateX(${ROOTS.indexOf(root)*100}%)`;
}
