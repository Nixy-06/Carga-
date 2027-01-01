'use strict';
const actions={
  tab:d=>go(d.id,d.sec?{id:d.sec}:{}),
  dayopen(){V.dayOpen=!V.dayOpen;render()},
  dlreader:downloadReader,
  lastopen:d=>go('history',{open:d.id}),
  async notice(){
    const n=notice();if(!n)return;
    const a=await ask(n[0],n[1],[...n[2].map((o,i)=>[o[0],i?'':'pri']),['Cancelar']]);
    const o=n[2][a.i];if(o)await actions[o[1]]({...o[2]});
  },
  hstat(d){
    const a=homeStats(),i=a.indexOf(d.id);
    if(i>=0)a.splice(i,1);else if(a.length<3)a.push(d.id);else{toast('Escolha até 3. Desmarque um antes.');return}
    S.homeStats=a;save();render();
  },
  async rnotify(){
    if(notifyOn()){S.restNotify=false;save();render();return}
    S.restNotify=true;save();
    if(Notification.permission==='default')await Notification.requestPermission();
    render();
  },
  theme(d){S.theme=d.id;save();render();enter({tab:V.tab},V);burstAt(q('theme',d))},
  fx(d){if(d.id==='auto')delete S.fx;else S.fx=d.id;save();render();enter({tab:V.tab},V);burstAt(q('fx',d),true)},
  motion(d){S.motion=d.id;save();render();if(!calm.matches)enter({tab:V.tab},V)},
  up:d=>up(d.id),
  resume:()=>go('session'),
  smove(d){move(S.draft.ex,+d.i,+d.n);save();render()},
  xopen(d){pinEx(+d.i);delete V.note;save();render();showOpen()},
  async xmenu(d){
    const i=+d.i,list=S.draft.ex,e=list[i],lib=libFind(e.name),o=[['Trocar exercício','swap']];
    if(usesBar(e.name))o.push(['Anilhas','plates']);
    o.push(lib?['Como fazer','libopen',{id:lib[0]}]:['YouTube','yt',{id:e.name}]);
    if(regionsOf(e.name)[0].length)o.push(['Aparelho ocupado','busy']);
    if(i<list.length-1)o.push([e.ss?'Desfazer superset':'Unir com o próximo','sslink']);
    o.push([isUni(e.name)?'Fazer os dois lados juntos':'Unilateral (E/D)','uni']);
    if(!S.notes[norm(e.name)])o.push(['Anotações','note']);
    if(i>0)o.push(['Subir exercício','smove',{n:-1}]);
    if(i<list.length-1)o.push(['Descer exercício','smove',{n:1}]);
    if(e.sets.length)o.push(['Remover última série','sdel',null,'del']);
    o.push(['Remover exercício','xdel',null,'del'],['Cancelar','']);
    pinEx(i);save();
    const a=await ask(e.name,'',o.map(x=>[x[0],'mi '+(x[3]||'')]));
    const [,what,extra]=o[a.i];if(!what||S.draft?.ex[i]!==e)return;
    if(what==='note'){V.note=e.key;render();view.querySelector(`textarea[data-note="${i}"]`)?.focus();return}
    await actions[what]({i:String(i),...extra});
  },
  useup(d){
    const e=S.draft.ex[d.i],u=suggestion(e);if(!u)return;
    e.sets.forEach(t=>{if(!t.ok&&!isMini(t)){t.w=fw(u.w);if(isUni(e.name))t.w2=t.w}});e.up=true;save();render();
  },
  async installnow(){const e=installEvent;if(!e)return;installEvent=null;try{await e.prompt()}catch(err){}render()},
  tpl(d){
    const [name,,days]=TEMPLATES[d.id];
    const s={id:uid(),name,week:Array(7).fill(''),days:days.map(([n,ex])=>({id:uid(),name:n,ex:ex.map(([name,sets,reps])=>({id:uid(),name,sets,reps:reps||''}))}))};
    dropPlaceholder();S.splits.push(s);S.activeSplitId=s.id;save();go('train');toast(name+' adicionado');
  },
  metric(d){V.metric=d.id;render()},
  camera:()=>document.getElementById('cam').click(),
  gallery:()=>document.getElementById('pics').click(),
  scancancel(){SCAN.job++;SCAN.busy=false;SCAN.worker?.terminate();SCAN.worker=null;render()},
  rvsets(d){const e=IMP.review.days[d.i].ex[d.j];e.sets=Math.min(20,Math.max(1,e.sets+ +d.n));render()},
  rvreps(d){IMP.review.days[d.i].ex[d.j].reps=d.v;render()},
  rvall(d){IMP.review.days.forEach(x=>x.ex.forEach(e=>{if(!e.reps)e.reps=d.v}));render()},
  rvdel(d){const list=IMP.review.days[d.i].ex,back=take(list,d.j);render();toast('Exercício removido',back)},
  rvadd(d){IMP.review.days[d.i].ex.push({name:'',sets:3,reps:''});render()},
  rvtitle(d){
    const days=IMP.review.days,day=days[d.i],j=+d.j,rest=day.ex.splice(j),head=rest.shift();
    const next={name:head.name.slice(0,40),wd:null,ex:rest};
    if(day.ex.length)days.splice(+d.i+1,0,next);else days.splice(+d.i,1,next);
    render();
  },
  rvdrop(){IMP.review=null;history.back()},
  async rvsave(){
    const R=IMP.review;
    const days=R.days.map(d=>({name:d.name.trim()||'Treino',wd:d.wd,ex:d.ex.filter(e=>e.name.trim()).map(e=>({name:e.name.trim(),sets:e.sets,reps:e.reps.trim()}))})).filter(d=>d.ex.length);
    if(!days.length){await ask('Nada para salvar','Adicione ao menos um exercício com nome.',[['Ok','pri']]);return}
    const name=R.name.trim()||'Split importado';
    S.myTemplates=S.myTemplates||[];S.myTemplates.unshift({id:uid(),name,days});
    const sp=splitFrom(name,days);dropPlaceholder();S.splits.push(sp);if(R.use||S.splits.length===1)S.activeSplitId=sp.id;
    IMP.review=null;save();go('templates');toast(name+' adicionado');
  },
  mytpl(d){const t=S.myTemplates.find(x=>x.id===d.id),sp=splitFrom(t.name,t.days);dropPlaceholder();S.splits.push(sp);S.activeSplitId=sp.id;save();go('train');toast(t.name+' adicionado')},
  mytpldel(d){const back=take(S.myTemplates,S.myTemplates.findIndex(x=>x.id===d.id));save();render();toast('Split excluído',back)},
  libopen(d){go('libitem',{ex:d.id,pick:V.pick,id:V.tab==='library'?V.id:undefined,day:V.day})},
  libpick(d){go('library',d.id==='day'?{pick:'day',id:V.id,day:V.day}:{pick:'session'})},
  lmuscle(d){V.lm=d.id;history.replaceState(V,'');render()},
  hback(){history.back()},
  libadd(d){
    const name=d.id,back=V.tab==='libitem'&&V.pick?-2:-1;
    if(V.pick==='day'){const day=curDay();if(!day)return;day.ex.push({id:uid(),name,sets:3,reps:''});save();toast(LANGI?libName(libFind(name))+' ✓':name+' ✓');history.go(back)}
    else if(S.draft){S.draft.ex.push({name,reps:'',sets:mkSets(name,2)});pinEx(S.draft.ex.length-1);save();toast(libName(libFind(name))+' ✓');if(V.pick)history.go(back);else go('session')}
  },
  setlang(d){
    if(d.id===LANG)return;
    S.lang=d.id;save();try{sessionStorage.setItem('carga.tab',V.tab)}catch(e){}location.reload();
  },
  region(d){V.region=V.region===d.id?'':d.id;render()},
  mmode(d){V.mmode=d.id;render()},
  mdim(d){S.map3d=d.id==='3d';save();render()},
  mview(d){
    if(d.id==='reset'){M3.yaw=M3.pitch=0;M3.zoom=1;M3.pan=[0,0];if(V.region){V.region='';render();return}}
    else{M3.yaw=d.id==='back'?Math.PI:0;M3.pitch=0}
    m3dDraw();
  },
  async plates(d){
    const e=S.draft.ex[d.i],j=Math.max(0,e.sets.findIndex(t=>!t.ok)),p=last(e.name)?.sets[j];
    const typed=num(e.sets[j]?.w),w=typed||(p?uw(lightNow()?lighter(p.w):p.w):0)||0;
    const t=await prompt2(`Anilhas: peso total em ${U()}`,w?fmt(w):'');if(!t)return;
    const total=num(t);
    for(;;){
      const bar=isLb()?S.barLb||45:S.bar||20,r=total==null?null:platesFor(total,bar);
      const text=!r?`Informe um peso a partir de ${bar} ${U()} (o peso da barra).`:!r.out.length?`Só a barra de ${bar} ${U()}.`:`Em cada lado: ${r.out.map(x=>fmt(x)).join(' + ')} ${U()} (barra de ${bar} ${U()}).`+(r.rest?` Faltam ${fmt(r.rest)} ${U()} por lado.`:'');
      const a=await ask('Anilhas',text,[['Trocar peso da barra'],['Ok','pri']]);
      if(a.i!==0)return;
      await new Promise(f=>setTimeout(f,220));
      const b=await ask('Peso da barra','',[...BARS().map(x=>[x+' '+U()]),['Cancelar']]);
      if(b.i>2)return;
      if(isLb())S.barLb=BARS()[b.i];else S.bar=BARS()[b.i];save();await new Promise(f=>setTimeout(f,220));
    }
  },
  async exrest(d){
    const name=S.draft.ex[d.i].name,k=norm(name),opts=[60,90,120,180];
    const a=await ask('Descanso deste exercício',name,[...opts.map(t=>[mmss(t),restOf(name)===t?'pri':'']),['Usar o padrão ('+(S.restSecs?mmss(S.restSecs):'desligado')+')'],['Sem descanso'],['Cancelar']]);
    if(a.i>opts.length+1)return;
    S.rest=S.rest||{};
    if(a.i===opts.length)delete S.rest[k];else S.rest[k]=a.i<opts.length?opts[a.i]:0;
    save();render();
  },
  unit(d){
    if(d.id===U())return;
    const sets=S.draft?S.draft.ex.flatMap(e=>e.sets):[],kg=sets.map(t=>t.w===''?null:toKg(num(t.w))),kg2=sets.map(t=>t.w2==null||t.w2===''?null:toKg(num(t.w2)));
    S.unit=d.id;sets.forEach((t,i)=>{if(kg[i]!=null)t.w=fmt(uw(kg[i]));if(kg2[i]!=null)t.w2=fmt(uw(kg2[i]))});save();render();
  },
  csv(){
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csvText()],{type:'text/csv;charset=utf-8'}));
    a.download='carga-treinos-'+new Date().toISOString().slice(0,10)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  },
  exopen:d=>go('exercise',{ex:d.id}),
  month(d){V.month=(V.month||0)+ +d.n;V.sel=null;render()},
  pick(d){V.sel=+d.id;V.open=null;render()},
  photo:()=>document.getElementById('photo').click(),
  pname:()=>go('welcome'),
  async wsave(){
    const v=id=>document.getElementById(id).value.trim();
    const name=v('w_name'),a=v('w_age'),t=v('w_height');
    const k=v('w_weight'),weight=k?toKg(num(k)):null;
    let age=a?num(a):null,height=t?num(t):null;
    if(height&&height<3)height=Math.round(height*100);
    const err=!name?'Informe seu nome.':a&&!(Number.isInteger(age)&&age>=5&&age<=120)?'Idade deve ser um número inteiro.':t&&!(height>=80&&height<=250)?'Altura deve ser em centímetros, ex.: 175.':k&&!okWeight(weight)?'Peso deve ser em kg, ex.: 75,5.':'';
    if(err){await ask('Confira os dados',err,[['Ok','pri']]);return}
    const prev=weights().at(-1);if(weight&&(!prev||fw(prev.v)!==fw(weight)))logWeight(weight);
    const first=!S.profile.done;S.profile={...S.profile,name,age,height,done:true};save();go(first?(IMP.shared?'importer':S.draft?'session':noRoutine()?'templates':'home'):'profile');
  },
  wskip(){S.profile={...S.profile,done:true};save();go(IMP.shared?'importer':S.draft?'session':noRoutine()?'templates':'home')},
  async ipaste(){
    try{const t=await navigator.clipboard.readText();if(!t.trim())throw 0;IMP.text=t;render()}
    catch(e){await ask('Não consegui colar','Toque e segure no campo "Treino" e escolha Colar.',[['Ok','pri']])}
  },
  ifile:()=>document.getElementById('txt').click(),
  async iprompt(){
    const q='Transcreva o treino do arquivo que estou enviando para texto simples. Uma linha com o nome de cada sessão (com o dia da semana antes, se houver, ex.: "Segunda - Push") e, abaixo, um exercício por linha no formato "Nome 3x8-12". Linha em branco entre sessões. Não invente nada e não escreva mais nada além disso.';
    const qt=tr(q);try{await navigator.clipboard.writeText(qt);await ask('Pedido copiado','Cole no assistente e anexe a foto ou o PDF.',[['Ok','pri']])}
    catch(e){await ask('Copie o pedido',qt,[['Ok','pri']])}
  },
  icreate(){
    const days=parseSplit(IMP.text).map(d=>({id:uid(),name:d.name,wd:d.wd,ex:d.ex.map(e=>({id:uid(),...e}))}));
    if(!days.length||days.some(d=>!d.ex.length))return;
    const week=Array(7).fill('');days.forEach(d=>{if(d.wd!=null)week[d.wd]=d.id;delete d.wd});
    const s={id:uid(),name:IMP.name.trim()||'Split importado',days,week};
    dropPlaceholder();S.splits.push(s);if(IMP.use||S.splits.length===1)S.activeSplitId=s.id;save();Object.assign(IMP,{name:'',text:'',use:true,shared:false});go('split',{id:s.id});
  },
  async wlog(){
    const t=await prompt2(`Peso de hoje (${U()})`);if(!t)return;const v=toKg(num(t));
    if(!okWeight(v)){await ask('Confira o peso',`Informe em ${U()}, ex.: 75,5.`,[['Ok','pri']]);return}
    logWeight(v);save();render();goalCheer();
  },
  async msave(){
    const vals={};let bad=false;
    MEAS.forEach(([k])=>{const t=document.getElementById('m_'+k).value.trim();if(!t)return;const n=k==='weight'?toKg(num(t)):num(t);if(!n||(k==='weight'&&!okWeight(n)))bad=true;else vals[k]=n});
    if(bad||!Object.keys(vals).length){await ask('Confira as medidas','Preencha ao menos um campo com números maiores que zero. Peso em kg, ex.: 75,5.',[['Ok','pri']]);return}
    S.measures.push({id:uid(),date:Date.now(),vals});save();render();goalCheer();
  },
  mdel(d){const back=take(S.measures,S.measures.findIndex(m=>m.id===d.id));save();render();toast('Registro excluído',back)},
  start:d=>start(d.id),
  back:()=>V.tab==='day'?up('split',{id:V.id}):up('splits'),
  check(d){
    const e=S.draft.ex[d.i],t=e.sets[d.j];
    if(!t.ok){
      const p=last(e.name)?.sets[d.j];
      const w=t.w!==''?num(t.w):(p?uw(lightNow()?lighter(p.w):p.w):0),r=t.r!==''?num(t.r):(p&&!e.up?p.r:null);
      if(w==null||r==null||r<1||!Number.isInteger(r)){ask('Confira a série','Preencha o número de repetições (inteiro) e, se usar carga, o peso.',[['Ok','pri']]);return}
      if(isUni(e.name)){
        const typed=v=>v!=null&&v!=='';
        const w2=typed(t.w2)?num(t.w2):typed(t.w)||p?.w2==null?w:uw(lightNow()?lighter(p.w2):p.w2),r2=typed(t.r2)?num(t.r2):typed(t.r)||p?.r2==null||e.up?r:p.r2;
        if(w2==null||r2==null||r2<1||!Number.isInteger(r2)){ask('Confira a série','Preencha o número de repetições (inteiro) e, se usar carga, o peso.',[['Ok','pri']]);return}
        t.w2=fmt(w2);t.r2=String(r2);
      }
      t.w=fmt(w);t.r=String(r);
    }
    t.ok=!t.ok;
    pinEx(+d.i);
    S.draft.ex.forEach(x=>x.sets.forEach(y=>{delete y.ask;delete y.editRir}));
    if(t.ok){if(!isMini(t)&&!isMini(e.sets[+d.j+1]))t.ask=true;S.draft.lastAt=Date.now();afterCheck(+d.i,+d.j);navigator.vibrate?.(35)}else delete t.rir;
    const next=t.ok&&advanceEx(+d.i);
    save();render();if(next)showOpen();
  },
  rir(d){const t=S.draft.ex[d.i].sets[d.j];t.rir=+d.n;delete t.ask;delete t.editRir;pinEx(+d.i);const next=advanceEx(+d.i);save();render();if(next)showOpen()},
  rirfix(d){S.draft.ex[d.i].sets[d.j].editRir=true;render()},
  deload(d){
    if(d.id==='start'){S.deloadUntil=Date.now()+7*864e5;toast('Semana leve ligada por 7 dias')}
    else if(d.id==='stop'){S.deloadUntil=0;S.deloadSnooze=Date.now()+14*864e5}
    else S.deloadSnooze=Date.now()+14*864e5;
    save();render();
  },
  ghost(){S.ghost=!S.ghost;save();render()},
  riron(){S.rirOn=!S.rirOn;save();render()},
  warm(d){
    const e=S.draft.ex[d.i],w=warmSets(workWeight(e),e.name);
    if(!w.length){toast('Digite a carga da 1ª série (acima de 2,5 kg)');return}
    e.warm=w;save();render();
  },
  warmdel(d){const e=S.draft.ex[d.i],old=e.warm;delete e.warm;save();render();toast('Aquecimento removido',()=>{e.warm=old})},
  wcheck(d){const t=S.draft.ex[d.i].warm[d.j];t.ok=!t.ok;if(t.ok)navigator.vibrate?.(20);save();render()},
  sharecard(d){const s=S.sessions.find(x=>x.id===d.id);if(s)shareCard(s)},
  wscope(d){S.autoWarm=d.id!=='off';S.warmAll=d.id==='all';save();render()},
  wpreset(d){S.warmSteps=WARM_PRESETS[d.id][1].map(x=>[...x]);save();render()},
  wstepadd(){const a=warmSteps().map(x=>[...x]),top=Math.max(...a.map(x=>x[0]));a.push([Math.min(95,top+10),3]);S.warmSteps=a;save();render()},
  wstepdel(d){const a=warmSteps().map(x=>[...x]);if(a.length<2)return;a.splice(+d.i,1);S.warmSteps=a;save();render()},
  sadd(d){pinEx(+d.i);S.draft.ex[d.i].sets.push({w:'',r:'',ok:false});save();render()},
  sdel(d){
    const a=S.draft.ex[d.i].sets;if(!a.length)return;
    const back=take(a,a.length-1);save();render();toast('Série removida',back);
  },
  xdel(d){
    const list=S.draft.ex,i=+d.i,gone=list[i],prev=list[i-1],link=prev&&prev.ss&&!gone.ss,back=take(list,i);
    if(link)prev.ss=false;save();render();toast(gone.name+' removido',()=>{back();if(link)prev.ss=true});
  },
  async xadd(){const n=await prompt2('Nome do exercício');if(n){S.draft.ex.push({name:n,reps:'',sets:mkSets(n,2)});pinEx(S.draft.ex.length-1);save();render()}},
  async swap(d){
    const e=S.draft.ex[d.i],n=await prompt2('Trocar ou renomear exercício',e.name);if(!n||n===e.name)return;
    const old=e.name;e.name=n;if(norm(old)!==norm(n)){delete e.warm;delete e.up;delete e.orig}await rename(old,n);save();render();
  },
  finish,
  discard(){
    const old=S.draft;S.draft=null;save();go('home');
    toast('Treino descartado',()=>{if(!S.draft){S.draft=old;V={tab:'session'}}});
  },
  edit:d=>go('split',{id:d.id}),
  use(d){S.activeSplitId=d.id;save();render()},
  dup(d){const c=JSON.parse(JSON.stringify(S.splits.find(s=>s.id===d.id)));c.id=uid();c.name+=' (cópia)';c.days.forEach(x=>{const old=x.id;x.id=uid();x.ex.forEach(e=>e.id=uid());if(c.week)c.week=c.week.map(v=>v===old?x.id:v)});S.splits.push(c);save();render()},
  spdel(d){
    const i=S.splits.findIndex(s=>s.id===d.id),active=S.activeSplitId,back=take(S.splits,i);
    if(active===d.id)S.activeSplitId=S.splits[0].id;
    save();render();toast('Split excluído',()=>{back();S.activeSplitId=active});
  },
  async spnew(){const n=await prompt2('Nome do novo split');if(n){const s={id:uid(),name:n,days:[]},empty=!split().days.length;dropPlaceholder();S.splits.push(s);if(empty)S.activeSplitId=s.id;save();go('split',{id:s.id})}},
  dup_(d){move(curSplit().days,+d.i,+d.n);save();render()},
  dedit:d=>go('day',{id:V.id,day:d.id}),
  ddel(d){
    const s=curSplit(),week=s.week?[...s.week]:undefined,gone=s.days[d.i].id,back=take(s.days,d.i);
    if(s.week)s.week=s.week.map(v=>v===gone?'':v);
    save();render();toast('Treino excluído',()=>{back();if(week)s.week=week});
  },
  async dnew(){const n=await prompt2('Nome do treino (ex.: Push)');if(n){const x={id:uid(),name:n,ex:[]};curSplit().days.push(x);save();go('day',{id:V.id,day:x.id})}},
  emove(d){move(curDay().ex,+d.i,+d.n);save();render()},
  edel(d){const back=take(curDay().ex,d.i);save();render();toast('Exercício removido',back)},
  async enew(){const n=await prompt2('Nome do exercício');if(n){curDay().ex.push({id:uid(),name:n,sets:3,reps:''});save();render()}},
  toggle(d){V.open=V.open===d.id?null:d.id;render()},
  hdel(d){
    const s=S.sessions.find(s=>s.id===d.id);S.sessions=S.sessions.filter(x=>x!==s);S.deleted.push(d.id);save();render();
    toast('Treino excluído do histórico',()=>{S.sessions.push(s);S.sessions.sort((a,b)=>a.date-b.date);S.deleted=S.deleted.filter(x=>x!==s.id)});
  },
  awake(){S.awake=!S.awake;save();render();wake()},
  export(){
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,1)],{type:'application/json'}));
    a.download='carga-backup-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
    markBackup();render();
  },
  async copy(){
    const o=document.getElementById('out');o.value=JSON.stringify(S);
    try{await navigator.clipboard.writeText(o.value);markBackup();await ask('Copiado','Cole numa nota ou mensagem para você mesmo.',[['Ok','pri']])}
    catch(e){o.hidden=false;o.select()}
  },
  import:()=>document.getElementById('file').click(),
  paste:()=>restore(document.getElementById('in').value)
};
