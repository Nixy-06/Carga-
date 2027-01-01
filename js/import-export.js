'use strict';
/* ---------- importar por foto ou PDF: a leitura acontece no próprio celular ---------- */
const CDN=window.CARGA_CDN||'https://cdn.jsdelivr.net/npm/';
const TESS_SRI='sha384-2BQ3U3OdKOb0Uczxqr41I9UvZkzr4V9Hv8uSzMMZAlmhsFClvdZX5wi5fDCzG+tM';
const REP_OPTIONS=['6-8','7-9','10-12','12-15'];
const SCAN={job:0,busy:false,msg:'',pct:0,worker:null};
let tessLoading=null;
function loadTess(){
  if(window.Tesseract)return Promise.resolve();
  return tessLoading=tessLoading||new Promise((res,rej)=>{
    const s=document.createElement('script');s.src=CDN+'tesseract.js@7.0.0/dist/tesseract.min.js';s.integrity=TESS_SRI;s.crossOrigin='anonymous';
    s.onload=res;s.onerror=()=>{s.remove();tessLoading=null;rej(new Error('net'))};document.head.appendChild(s);
  });
}
function scanStatus(msg,pct){
  SCAN.msg=msg;SCAN.pct=pct;const el=document.getElementById('scanmsg');
  if(el){el.textContent=msg;document.getElementById('scanbar').style.width=pct+'%'}
}
function newCanvas(w,h){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c}
/* tons de cinza, fundo claro e tamanho adequado para a leitura */
function prepare(src,w,h){
  const big=Math.max(w,h),k=big>2400?2400/big:big<1400?Math.min(3,1400/big):1;
  const c=newCanvas(w*k,h*k),g=c.getContext('2d',{willReadFrequently:true});
  g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(src,0,0,c.width,c.height);
  const im=g.getImageData(0,0,c.width,c.height),d=im.data;let sum=0;
  for(let i=0;i<d.length;i+=4){d[i]=d[i]*.299+d[i+1]*.587+d[i+2]*.114;sum+=d[i]}
  const dark=sum/(d.length/4)<115;
  for(let i=0;i<d.length;i+=4){const v=dark?255-d[i]:d[i];d[i]=d[i+1]=d[i+2]=v}
  g.putImageData(im,0,0);return c;
}
async function imageCanvas(file){
  let img,url;
  try{img=await createImageBitmap(file,{imageOrientation:'from-image'})}
  catch(e){
    url=URL.createObjectURL(file);img=new Image();img.src=url;
    try{await img.decode()}catch(err){URL.revokeObjectURL(url);throw new Error('image')}
  }
  const c=prepare(img,img.width,img.height);if(url)URL.revokeObjectURL(url);return c;
}
/* PDF com texto é lido direto; PDF escaneado vira imagem */
async function pdfPages(file){
  let lib;
  try{lib=await import(CDN+'pdfjs-dist@4.10.38/legacy/build/pdf.min.mjs')}catch(e){throw new Error('net')}
  lib.GlobalWorkerOptions.workerSrc=CDN+'pdfjs-dist@4.10.38/legacy/build/pdf.worker.min.mjs';
  const doc=await lib.getDocument({data:await file.arrayBuffer(),isEvalSupported:false}).promise,out=[];
  for(let n=1;n<=Math.min(5,doc.numPages);n++){
    const page=await doc.getPage(n),items=(await page.getTextContent()).items.filter(i=>i.str?.trim());
    const rows=[];
    items.forEach(i=>{const y=i.transform[5],x=i.transform[4];let r=rows.find(r=>Math.abs(r.y-y)<4);if(!r)rows.push(r={y,c:[]});r.c.push([x,i.str])});
    const text=rows.sort((a,b)=>b.y-a.y).map(r=>r.c.sort((a,b)=>a[0]-b[0]).map(c=>c[1]).join(' ').replace(/\s+/g,' ')).join('\n');
    if(text.replace(/\s/g,'').length>20){out.push({text});continue}
    const v=page.getViewport({scale:2}),c=newCanvas(v.width,v.height);
    await page.render({canvasContext:c.getContext('2d'),viewport:v}).promise;out.push({canvas:prepare(c,c.width,c.height)});
  }
  return out;
}
/* baixa tudo o que a leitura de foto e PDF usa, rodando o leitor uma vez; o service worker guarda os arquivos */
const READER={busy:false,has:false};
async function checkReader(){
  try{const c=await caches.open('libs-carga'),urls=(await c.keys()).map(r=>r.url);
    READER.has=['tesseract.min.js','worker.min.js','tesseract-core','por.traineddata','eng.traineddata','spa.traineddata','pdf.min.mjs','pdf.worker.min.mjs'].every(n=>urls.some(u=>u.includes(n)));
  }catch(e){READER.has=false}
  const el=document.getElementById('reader');if(el)el.innerHTML=readerBody();
}
const readerBody=()=>READER.busy?'<div class="mut" role="status" style="margin-top:8px">Baixando o leitor…</div>'
  :READER.has?'<div class="mut" style="margin-top:8px">Leitor de foto e PDF baixado ✓</div>'
  :btn('dlreader','Baixar leitor de foto e PDF (cerca de 12 MB)','wide');
function offlineCard(){
  const sw='serviceWorker' in navigator&&window.caches;
  return `<div class="card"><h2>Sem internet</h2><div class="mut">${sw?'O app abre e registra treinos sem internet. Só o YouTube e as atualizações precisam de rede.':'Este navegador não permite uso sem internet.'}</div>${sw?`<div id="reader">${readerBody()}</div>`:''}</div>`;
}
async function downloadReader(){
  if(READER.busy)return;
  if(!navigator.serviceWorker?.controller){toast('Feche e abra o app uma vez e tente de novo');return}
  READER.busy=true;checkReader();
  let worker;
  try{
    await loadTess();
    /* os idiomas ficam também no cache do app, mesmo que o leitor já os tenha guardado por conta própria */
    const langUrl=l=>window.CARGA_CDN?CDN+'lang/'+l+'.traineddata.gz':CDN+'@tesseract.js-data/'+l+'/4.0.0_best_int/'+l+'.traineddata.gz';
    for(const l of ['por','eng','spa']){const r=await fetch(langUrl(l));if(!r.ok)throw new Error('net');await r.arrayBuffer()}
    const opts={workerPath:CDN+'tesseract.js@7.0.0/dist/worker.min.js',corePath:CDN+'tesseract.js-core@7.0.0',cacheMethod:'none'};
    if(window.CARGA_CDN)opts.langPath=CDN+'lang';
    worker=await Tesseract.createWorker(['por','eng','spa'],1,opts);
    const lib=await import(CDN+'pdfjs-dist@4.10.38/legacy/build/pdf.min.mjs');
    const w=await fetch(CDN+'pdfjs-dist@4.10.38/legacy/build/pdf.worker.min.mjs',{mode:'cors'});if(!w.ok)throw new Error('net');await w.arrayBuffer();
    navigator.storage?.persist?.();
  }catch(e){toast('Não consegui baixar. Confira a internet.')}
  finally{worker?.terminate();READER.busy=false;await checkReader();if(READER.has)toast('Leitor de foto e PDF baixado ✓')}
}
async function ocr(canvases,job){
  scanStatus('Baixando o leitor de texto (só na primeira vez)…',5);
  await loadTess();
  const langs=LANG==='es'?['spa','por','eng']:['por','eng'];
  let n=0;
  const opts={workerPath:CDN+'tesseract.js@7.0.0/dist/worker.min.js',corePath:CDN+'tesseract.js-core@7.0.0',
    logger:m=>{if(job===SCAN.job&&m.status==='recognizing text')scanStatus('Lendo a imagem…',Math.round(30+70*(n+m.progress)/canvases.length))}};
  if(window.CARGA_CDN)opts.langPath=CDN+'lang';
  let worker;
  try{worker=await Tesseract.createWorker(langs,1,opts)}catch(e){throw new Error('net')}
  if(job!==SCAN.job){worker.terminate();return []}
  SCAN.worker=worker;
  try{
    await worker.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'1'});
    const out=[];
    for(;n<canvases.length;n++){scanStatus('Lendo a imagem…',Math.round(30+70*n/canvases.length));out.push((await worker.recognize(canvases[n])).data.text)}
    return out;
  }finally{SCAN.worker=null;worker.terminate()}
}
/* parecido o bastante com um exercício da biblioteca (corrige erros de leitura) */
function editDistance(a,b){
  let row=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){let prev=row[0];row[0]=i;for(let j=1;j<=b.length;j++){const t=row[j];row[j]=Math.min(row[j]+1,row[j-1]+1,prev+(a[i-1]===b[j-1]?0:1));prev=t}}
  return row[b.length];
}
function libMatch(name){
  const exact=libFind(name);if(exact)return exact;
  const q=plain(name);if(q.length<6)return null;
  let best=null,d=99,tie=false;
  LIB.forEach(x=>x.slice(0,3).forEach(n=>{const k=editDistance(q,plain(n));if(k<d){d=k;best=x;tie=false}else if(k===d&&x!==best)tie=true}));
  return !tie&&d<=Math.floor(q.length*.13)?best:null;
}
/* arruma o texto lido antes de interpretar: ruído, tabelas, exercícios sem séries e títulos */
function cleanScan(text){
  const out=[];
  for(let l of String(text).split('\n')){
    l=l.replace(/[|¦\[\]{}_=~“”"<>]+/g,' ').replace(/(\d)\s*[×✕✖*]\s*(?=\d)/g,'$1x').replace(/(\d)[Oo](?![a-zà-ú])/g,'$10')
      .replace(/^[^0-9A-Za-zÀ-ú#]+/,'').replace(/\s+/g,' ').replace(/[\s.,;'`´\\\/-]+$/,m=>m.includes(':')?':':'').trim();
    if((l.match(/[A-Za-zÀ-ú]/g)||[]).length<3)continue;
    if(/^((exerc[ií]cios?|exercises?|ejercicios?|s[ée]ries?|sets?|reps?|repeti[çc][õo]es|repeticiones|carga|peso|load|weight|descanso|rest)\b[\s\/x×.-]*)+$/i.test(l))continue;
    const table=l.match(/^(.*?[A-Za-zÀ-ú)°])[\s:–-]+(\d{1,2})\s+(\d{1,3}(?:\s*(?:-|a)\s*\d{1,3})?)(?:\s*reps?)?(?:\s+\d+(?:[.,]\d+)?\s*kg)?$/i);
    if(table&&+table[2]<=10&&!SETSANY.test(l))l=`${table[1]} ${table[2]}x${table[3].replace(/\s/g,'')}`;
    if(!SETSANY.test(l)&&!/:$/.test(l)){
      if(/^(treino|dia|day|workout|d[ií]a|entreno)\b/i.test(l))l+=':';
      else if(libMatch(l))l+=' 3x';
      else if(l===l.toUpperCase()&&l.length<30)l+=':';
    }
    out.push(l);
  }
  return out.join('\n');
}
function scanDays(texts){
  return parseSplit(texts.map(cleanScan).join('\n')).filter(d=>d.ex.length).map(d=>({name:d.name,wd:d.wd??null,
    ex:d.ex.map(e=>{const x=libMatch(e.name);return{name:x?x[0]:e.name,sets:e.sets,reps:e.reps}})}));
}
async function scanFiles(files){
  const list=[...files].slice(0,6);if(!list.length||SCAN.busy)return;
  const job=++SCAN.job;SCAN.busy=true;scanStatus('Preparando…',2);render();
  try{
    const texts=[],canvases=[];
    for(const f of list){
      if(f.size>25e6)throw new Error('big');
      if(f.type==='application/pdf'||/\.pdf$/i.test(f.name)){for(const p of await pdfPages(f))p.text?texts.push(p.text):canvases.push(p.canvas)}
      else canvases.push(await imageCanvas(f));
    }
    if(job!==SCAN.job)return;
    if(canvases.length)texts.push(...await ocr(canvases,job));
    if(job!==SCAN.job)return;
    const days=scanDays(texts);
    SCAN.busy=false;
    if(!days.length){render();await ask('Não encontrei exercícios','Tente uma foto reta, bem iluminada e com o texto ocupando a imagem. Letra de mão pode não ser reconhecida.',[['Ok','pri']]);return}
    IMP.review={name:'',use:true,days};
    if(V.tab==='importer')go('review');else{render();toast('Treino lido. Revise em Importar meu treino.')}
  }catch(e){
    if(job!==SCAN.job)return;
    SCAN.busy=false;render();
    const why={net:'O leitor precisa de internet na primeira vez. Verifique a conexão e tente de novo.',image:'Este formato de imagem não abriu neste celular. Envie em JPG ou PNG, ou tire a foto pelo app.',big:'O arquivo passa de 25 MB. Envie um menor.'}[e.message];
    await ask('Não deu para ler',why||'Algo falhou na leitura. Tente outra foto.',[['Ok','pri']]);
  }
}
function scanCard(){
  const body=SCAN.busy
    ?`<div class="mut" id="scanmsg" role="status" style="margin-top:8px">${esc(SCAN.msg)}</div><div class="bar"><i id="scanbar" style="width:${SCAN.pct}%"></i></div>${btn('scancancel','Cancelar leitura','wide')}`
    :`<div class="row" style="margin-top:10px">${btn('camera','Tirar foto','pri grow')}${btn('gallery','Escolher arquivo','grow')}</div>${IMP.review?btn('tab','Revisar treino lido','wide','data-id="review"'):''}`;
  return `<div class="card"><h2>Importar por foto ou PDF</h2><div class="mut">JPG, PNG, WEBP, HEIC ou PDF. A leitura é feita no seu celular; a imagem não é enviada a ninguém.</div>${body}</div>`;
}
function reviewScreen(){
  const R=IMP.review;
  if(!R)return{title:'Revisar treino',act:backHist(),html:empty('dumb','Nenhum treino lido')};
  const missing=R.days.some(d=>d.ex.some(e=>!e.reps));
  const chips=(a,on,data)=>`<div class="chips reps">${REP_OPTIONS.map(v=>btn(a,v.replace('-',' a '),on===v?'pri':'',`data-v="${v}" ${data} aria-pressed="${on===v}"`)).join('')}</div>`;
  let h=`<div class="card"><div class="mut">Confira o que foi lido e corrija o que precisar.</div><label class="mut" style="display:block;margin-top:10px">Nome do split<input data-rv="split" maxlength="60" placeholder="ex.: Meu PPL" value="${esc(R.name)}"></label>
  <label class="row mut" style="margin-top:10px"><input type="checkbox" data-rv="use" style="width:20px;height:20px" ${R.use?'checked':''}> Usar como split ativo</label></div>`;
  if(missing)h+=`<div class="card"><h2>Faltam repetições</h2><div class="mut">Toque para preencher todos os que estão sem.</div>${chips('rvall','','')}</div>`;
  R.days.forEach((d,i)=>{
    h+=`<div class="sec">Treino</div><input data-rv="day" data-i="${i}" maxlength="40" value="${esc(d.name)}" aria-label="Nome do treino">`;
    d.ex.forEach((e,j)=>{
      const ij=`data-i="${i}" data-j="${j}"`;
      h+=`<div class="card rvx"><div class="row"><input class="grow" data-rv="name" ${ij} maxlength="60" value="${esc(e.name)}" aria-label="Nome do exercício">${btn('rvdel',ic('x'),'del',ij,'Remover exercício')}</div>
      <div class="row rvs"><span class="mut">Séries</span>${btn('rvsets','−','',`${ij} data-n="-1"`,'Menos uma série')}<b>${e.sets}</b>${btn('rvsets','+','',`${ij} data-n="1"`,'Mais uma série')}<span class="grow"></span><span class="mut">Reps</span><input data-rv="reps" ${ij} maxlength="20" inputmode="text" placeholder="?" value="${esc(e.reps)}" aria-label="Repetições"></div>
      ${chips('rvreps',e.reps,ij)}${libFind(e.name)?'':btn('rvtitle','Isto é um título de treino','link',ij)}</div>`;
    });
    h+=btn('rvadd','+ Adicionar exercício','wide',`data-i="${i}"`);
  });
  h+=btn('rvsave','Salvar nos meus splits','pri wide')+btn('rvdrop','Descartar leitura','del wide');
  return{title:'Revisar treino',act:backHist(),html:h};
}
function myTemplates(){
  if(!S.myTemplates?.length)return'';
  return `<div class="sec">Meus splits importados</div>`+S.myTemplates.map(t=>`<div class="card"><h2 translate="no">${esc(t.name)}</h2><div class="mut">${t.days.map(d=>esc(d.name)).join(', ')}</div>${btn('mytpl','Usar este','pri wide',`data-id="${t.id}"`)}${btn('mytpldel','Excluir','del wide',`data-id="${t.id}"`)}</div>`).join('')+'<div class="sec">Modelos do app</div>';
}
/* cria um split a partir de dias {name,wd,ex} */
function splitFrom(name,days){
  const week=Array(7).fill(''),list=days.map(d=>{const x={id:uid(),name:d.name,ex:d.ex.map(e=>({...e,id:uid(),reps:e.reps||''}))};if(d.wd!=null)week[d.wd]=x.id;return x});
  return{id:uid(),name,days:list,week};
}
/* ---------- planilha (CSV) no formato que o Excel em português abre direto ---------- */
function csvText(){
  const cell=v=>{let t=String(v??'');if(/^[=+\-@\t\r]/.test(t))t="'"+t;return /[";\n\r]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t};
  const rows=[['Data','Treino','Exercício','Série',`Carga (${U()})`,'Reps','Reps na reserva','Tipo','Peso direito','Reps direito','Tempo (min)','Distância (km)','Calorias'].map(tr)];
  S.sessions.forEach(s=>s.ex.forEach(e=>e.sets.forEach((t,i)=>rows.push([new Date(s.date).toLocaleDateString(LOCALE),tr(s.dayName),tr(e.name),i+1,fw(t.w||0),t.r,t.rir??'',t.k||'',t.r2!=null?fw(t.w2||0):'',t.r2??'']))));
  cardioSessions().forEach(s=>rows.push([new Date(s.date).toLocaleDateString(LOCALE),tr(s.dayName),'Cardio','','','','','','','',fmt(Math.round(s.cardio.secs/6)/10),s.cardio.dist?fmt(s.cardio.dist):'',s.cardio.cal??'']));
  return '\ufeff'+rows.map(r=>r.map(cell).join(';')).join('\r\n');
}
/* ---------- importar treino por texto ---------- */
const REPS=String.raw`\d{1,3}(?:\s*(?:-|–|a|até|\/|,)\s*\d{1,3})*|falha|m[aá]x(?:imo)?`;
const SETS=String.raw`(\d{1,2})\s*(?:(?:s[eé]ries?|sets?)(?:\s*(?:de|x|×))?|[x×])\s*(${REPS})?\s*(?:reps?|repeti[çc][õo]es)?`;
const SETSANY=/\d\s*(?:[x×]|s[eé]ries?|sets?)/i;
const AFTER=new RegExp(String.raw`^((?:.*?\D)??)[\s:;,|\-–—]*${SETS}\s*\.?$`,'i');
const BEFORE=new RegExp(String.raw`^${SETS}[\s:\-–—]+(\D.*)$`,'i');
const EXTRA=new RegExp(String.raw`(\d\s*(?:[x×]|s[eé]ries?(?:\s*de)?|sets?(?:\s*de)?)\s*(?:${REPS})?(?:\s*(?:reps?|repeti[çc][õo]es))?)(?:\s*\([^)]*\)|(?:\s*[-–—@|;x×]\s*|\s*,\s+|\s*com\s+|\s*c\/\s*|\s+)\d+(?:[.,]\d+)?\s*(?:kg|lbs?)\b.*)$`,'i');
const LIST=/^(.*[^\d\s,\/])[\s:\-–—]+(\d{1,2}(?:\s*[,\/]\s*\d{1,2}){2,})$/;
const ENDDAY=/^(.+?)\s*[\-–—|(:]\s*(segunda|ter[çc]a|quarta|quinta|sexta|s[áa]bado|domingo|monday|tuesday|wednesday|thursday|friday|saturday|sunday|lunes|martes|mi[ée]rcoles|jueves|viernes)(?:[- ]feira)?\s*\)?\s*:?$/i;
const dayIndex=w=>[/^(seg|mon|lun)/,/^(ter|tue|mar)/,/^(qua|wed|mie)/,/^(qui|thu|jue)/,/^(sex|fri|vie)/,/^(sab|sat)/,/^(dom|sun)/].findIndex(re=>re.test(w.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()));
const title1=s=>s===s.toUpperCase()?s.charAt(0)+s.slice(1).toLowerCase():s;
const IMP={name:'',text:'',use:true,shared:false};
const KNOWN=/^(push|pull|legs?|upper|lower|full ?body|peito|costas|pernas?|ombros?|bra[çc]os?|b[ií]ceps|tr[ií]ceps|gl[uú]teos?|treino\s+\S{1,3}|dia\s+\d)(\s*(e|\+|\/|&)\s*[a-zà-ú]+)?(\s+[a-c12])?$/i;
const WEEKDAY=/^(segunda|ter[çc]a|quarta|quinta|sexta|s[áa]bado|domingo|monday|tuesday|wednesday|thursday|friday|saturday|sunday|lunes|martes|mi[ée]rcoles|jueves|viernes)(?:[- ]feira)?(?![a-zà-ú])\s*[:\-–—|(]?\s*(.*?)\)?\s*:?$/i;
function parseSplit(text){
  const days=[];let cur=null,gap=true;
  const open=(name,w)=>{cur={name:name.slice(0,40),ex:[],wd:w};days.push(cur)};
  for(const raw of String(text).split('\n')){
    let l=raw.trim();if(!l){gap=true;continue}
    const bullet=/^(?:[•·▪◦*-]|\d{1,2}[.)])\s+/.test(l),mark=/^#/.test(l);
    l=l.replace(/^(?:[•·▪◦*-]|\d{1,2}[.)]|#+)\s*(?=\s|\D)/,'').replace(/\*/g,'').trim();
    if(!l)continue;
    const w=l.match(WEEKDAY);
    if(w&&!SETSANY.test(l)){
      const i=dayIndex(w[1]);
      if(/^(descanso|off|rest|folga)$/i.test(w[2]))cur=null;
      else open(title1(w[2]||w[1][0].toUpperCase()+w[1].slice(1).toLowerCase()),i);
      gap=false;continue;
    }
    const e=!bullet&&l.match(ENDDAY);
    if(e&&!SETSANY.test(l)){open(title1(e[1].trim()),dayIndex(e[2]));gap=false;continue}
    l=l.replace(EXTRA,'$1').replace(EXTRA,'$1').trim();
    let name,sets,reps,m;
    if(cur&&(m=l.match(LIST))){[,name,reps]=m;reps=reps.replace(/\s|\//g,c=>c==='/'?',':'');sets=reps.split(',').length}
    else if((m=l.match(BEFORE))){[,sets,reps,name]=m}
    else if((m=l.match(AFTER))&&m[1].trim()){[,name,sets,reps]=m}
    else{
      const n=l.replace(/[:\-–—\s]+$/,'');if(!n)continue;
      const header=!bullet&&(mark||/:$/.test(l)||KNOWN.test(n)||!cur||(gap&&cur.ex.length));
      if(header){open(title1(n));gap=false;continue}
      name=n;sets=3;
    }
    if(!cur)open('Treino A');
    cur.ex.push({name:name.replace(/[\s:;,\-–—]+$/,'').slice(0,60),sets:Math.min(20,Math.max(1,+sets||1)),reps:(reps||'').slice(0,20)});
    gap=false;
  }
  return days;
}
function preview(){
  const days=parseSplit(IMP.text),bad=days.filter(d=>!d.ex.length);
  if(!days.length)return '';
  return `<div class="sec">Prévia</div>`+days.map(d=>`<div class="card"><div class="row"><h2 class="grow">${esc(d.name)}</h2><span class="tag">${d.wd!=null?WD[d.wd]:''}</span></div>${d.ex.length?d.ex.map(e=>`<div class="row" style="padding:3px 0"><span class="grow">${esc(e.name)}</span><span class="mut">${e.sets}×${esc(e.reps)}</span></div>`).join(''):'<div class="mut" style="color:var(--bad)">Sem exercícios. Escreva-os nas linhas abaixo deste nome.</div>'}</div>`).join('')
    +(bad.length?'':'<div style="margin-bottom:12px">'+btn('icreate','Criar split','pri wide')+'</div>');
}
async function restore(text){
  let o;try{o=JSON.parse(text)}catch(e){}
  if(!valid(o)||!o.splits.length){await ask('Backup inválido','O conteúdo não é um backup deste app.',[['Ok','pri']]);return}
  if(!await sure('Importar backup?',`Os dados atuais serão substituídos (${o.sessions.length} treinos no backup).`,'Importar'))return;
  const keep=new Set(o.sessions.map(s=>s.id)),gone=S.sessions.filter(s=>!keep.has(s.id)).map(s=>s.id);
  const del=[...new Set([...S.deleted,...gone])].filter(i=>!keep.has(i));
  hideToast();S=Object.assign(seed(),o,{deleted:del});
  S.sessions.forEach(s=>s.mod=Date.now());
  save();S.sessions.forEach(pushSession);gone.forEach(dropSession);push();go('home');
}
document.getElementById('file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(f)restore(await f.text())};
/* ---------- importar histórico de outros apps (CSV): Hevy, Strong, FitNotes, o próprio Carga ou planilha ---------- */
function parseCSV(text){
  text=String(text).replace(/^\ufeff/,'');
  const head=text.slice(0,text.indexOf('\n')+1||text.length),count=c=>head.split(c).length-1;
  const sep=[';','\t',','].sort((a,b)=>count(b)-count(a))[0];
  const rows=[];let row=[],cell='',q=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(q){if(c!=='"')cell+=c;else if(text[i+1]==='"'){cell+='"';i++}else q=false}
    else if(c==='"'&&cell==='')q=true;
    else if(c===sep){row.push(cell);cell=''}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);cell='';if(row.some(x=>x.trim()))rows.push(row);row=[]}
    else cell+=c;
  }
  row.push(cell);if(row.some(x=>x.trim()))rows.push(row);
  return rows;
}
const MONTHS={jan:0,ene:0,feb:1,fev:1,mar:2,apr:3,abr:3,may:4,mai:4,jun:5,jul:6,aug:7,ago:7,sep:8,set:8,oct:9,out:9,nov:10,dec:11,dez:11,dic:11};
function parseDate(s,monthFirst){
  s=String(s).trim();let y,mo,d,h=12,mi=0,m;
  const time=t=>{const x=t.match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*([ap])?\.?m?/i);if(x){h=+x[1];mi=+x[2];if(x[3])h=h%12+(x[3].toLowerCase()==='p'?12:0)}};
  if((m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(.*)$/))){[y,mo,d]=[+m[1],+m[2]-1,+m[3]];time(m[4])}
  else if((m=s.match(/^(\d{1,2})[\/.](\d{1,2})[\/.](\d{2,4})(.*)$/))){
    let a=+m[1],b=+m[2];const mf=a>12?false:b>12?true:monthFirst;
    [d,mo]=mf?[b,a-1]:[a,b-1];y=+m[3]<100?2000+ +m[3]:+m[3];time(m[4]);
  }else if((m=s.match(/^(\d{1,2})\s+(?:de\s+)?([a-zç]{3,})\.?,?\s+(?:de\s+)?(\d{4})(.*)$/i))){d=+m[1];mo=MONTHS[plain(m[2]).slice(0,3)];y=+m[3];time(m[4])}
  else if((m=s.match(/^([a-zç]{3,})\.?\s+(\d{1,2}),?\s+(\d{4})(.*)$/i))){d=+m[2];mo=MONTHS[plain(m[1]).slice(0,3)];y=+m[3];time(m[4])}
  if(mo==null||!(y>1990&&y<2100)||mo<0||mo>11||d<1||d>31)return null;
  return new Date(y,mo,d,h,mi).getTime();
}
function duration(s){
  s=String(s||'').trim().toLowerCase();if(!s)return 0;let m;
  if((m=s.match(/^(\d+):(\d{2}):(\d{2})$/)))return(+m[1]*3600+ +m[2]*60+ +m[3])*1000;
  if(/^\d+$/.test(s))return +s*1000;
  const h=+(s.match(/(\d+)\s*h/)?.[1]||0),mi=+(s.match(/(\d+)\s*m/)?.[1]||0);
  return(h*60+mi)*60000;
}
/* nomes usados por Hevy e Strong -> biblioteca do app: "nome|equipamento" */
const ALIAS={'bench press|barbell':'Supino reto barra','incline bench press|barbell':'Supino inclinado barra','incline bench press|dumbbell':'Supino inclinado com halteres','chest press|machine':'Supino reto máquina','incline chest press|machine':'Supino inclinado máquina',
'chest fly|machine':'Crucifixo / Peck Deck','butterfly|pec deck':'Crucifixo / Peck Deck','pec deck|machine':'Crucifixo / Peck Deck','chest fly|dumbbell':'Crucifixo com halteres','cable fly crossovers|':'Cross over','cable crossover|':'Cross over','push up|':'Flexão de braço','push up|bodyweight':'Flexão de braço',
'overhead press|barbell':'Desenvolvimento militar','strict military press|barbell':'Desenvolvimento militar','shoulder press|machine':'Desenvolvimento máquina','seated shoulder press|machine':'Desenvolvimento máquina','seated overhead press|dumbbell':'Desenvolvimento com halteres',
'lateral raise|dumbbell':'Elevação lateral com halteres','front raise|dumbbell':'Elevação frontal','rear delt reverse fly|machine':'Crucifixo inverso / Reverse Peck Deck','reverse fly|machine':'Crucifixo inverso / Reverse Peck Deck','upright row|barbell':'Remada alta',
'lat pulldown|cable':'Puxada alta','pull up|':'Barra fixa','pull up|bodyweight':'Barra fixa','bent over row|barbell':'Remada curvada','seated row|cable':'Remada baixa triângulo','seated cable row v grip|cable':'Remada baixa triângulo','seated cable row|':'Remada baixa triângulo',
'dumbbell row|':'Remada unilateral serrote','bent over one arm row|dumbbell':'Remada unilateral serrote','straight arm pulldown|cable':'Pull over na polia','shrug|dumbbell':'Encolhimento com halteres','back extension|':'Extensão lombar','back extension|hyperextension':'Extensão lombar',
'bicep curl|barbell':'Rosca direta','biceps curl|barbell':'Rosca direta','bicep curl|dumbbell':'Rosca alternada','hammer curl|dumbbell':'Rosca martelo','incline curl|dumbbell':'Rosca inclinada com halteres (45°)','seated incline curl|dumbbell':'Rosca inclinada com halteres (45°)','preacher curl|barbell':'Preacher Curl','preacher curl|machine':'Preacher Curl','bicep curl|cable':'Rosca na polia',
'triceps pushdown|':'Tríceps pulley','triceps pushdown|cable':'Tríceps pulley','triceps rope pushdown|':'Tríceps pulley','skullcrusher|barbell':'Tríceps testa','skull crusher|barbell':'Tríceps testa','overhead triceps extension|cable':'Tríceps francês na polia','triceps extension|cable':'Tríceps francês na polia',
'bench press close grip|barbell':'Supino fechado','close grip bench press|barbell':'Supino fechado','chest dip|':'Mergulho nas paralelas','triceps dip|':'Mergulho nas paralelas','squat|barbell':'Agachamento livre','squat|smith machine':'Agachamento Smith','hack squat|machine':'Hack','leg press|machine':'Leg Press',
'bulgarian split squat|dumbbell':'Agachamento búlgaro','lunge|dumbbell':'Afundo','leg extension|machine':'Cadeira extensora','seated leg curl|machine':'Cadeira flexora','lying leg curl|machine':'Mesa flexora','romanian deadlift|barbell':'Stiff (RDL)','deadlift|barbell':'Levantamento terra',
'hip thrust|barbell':'Hip Thrust','glute bridge|':'Elevação pélvica','hip abduction|machine':'Cadeira abdutora','hip adduction|machine':'Cadeira adutora','standing calf raise|machine':'Panturrilha','seated calf raise|machine':'Panturrilha sentada','cable crunch|':'Abdominal na polia','crunch|':'Abdominal supra','lying leg raise|':'Abdominal infra','plank|':'Prancha','russian twist|':'Abdominal russo'};
function mapName(raw,mine){
  const k=norm(raw);if(mine.has(k))return mine.get(k);
  const exact=libFind(raw);if(exact)return exact[0];
  const m=raw.match(/^(.*?)\s*\(([^)]*)\)\s*$/),base=(m?m[1]:raw).replace(/-/g,' ').replace(/\s+/g,' ').trim(),eq=norm(m?m[2]:'');
  const hit=(eq&&libFind(eq+' '+base)?.[0])||ALIAS[norm(base)+'|'+eq]||(['','cable','bodyweight'].includes(eq)&&libFind(base)?.[0]);
  return hit?(mine.get(norm(hit))||hit):raw.trim().slice(0,60);
}
const COLS={w2:['peso direito','right weight','peso derecho'],r2:['reps direito','right reps','reps derecho'],date:['start_time','date','data','fecha','workout date'],end:['end_time'],dur:['duration','duracao','duracion','duration (sec)'],
  day:['title','workout name','workout','treino','entrenamiento','rutina'],ex:['exercise_title','exercise name','exercise','exercicio','ejercicio'],
  w:['weight_kg','weight_lbs','weight','weight (kg)','weight (kgs)','weight (lbs)','weight (lb)','carga (kg)','carga (lb)','carga','peso','peso (kg)','load','load (kg)','weight(kg)','weight(lbs)'],
  unit:['weight unit'],reps:['reps','repetitions','repeticoes','repeticiones'],type:['set_type','tipo','type'],order:['set order','serie','set','set_index'],rpe:['rpe'],rir:['reps na reserva','reps in reserve','reps en reserva'],ss:['superset_id']};
function readHistory(text){
  const rows=parseCSV(text);if(rows.length<2)throw new Error('empty');
  const head=rows[0].map(h=>plain(h)),at={};
  for(const k in COLS)at[k]=head.findIndex(h=>COLS[k].includes(h));
  if(at.date<0||at.ex<0||at.reps<0)throw new Error('cols');
  const app=head.includes('exercise_title')?'Hevy':head.includes('set order')&&head.includes('exercise name')?'Strong':head.includes('category')?'FitNotes':head.includes('serie')||head.includes('reps in reserve')?'Carga':'Planilha';
  const get=(r,k)=>at[k]<0?'':String(r[at[k]]??'').trim().replace(/^'(?=[=+\-@])/,'');
  const wh=at.w<0?'':head[at.w],known=/kg/.test(wh)?'kg':/lb/.test(wh)?'lb':'';
  const monthFirst=app!=='Carga'?app!=='Planilha'||LANG==='en':LANG==='en';
  const days=new Map();let skipped=0,unitSeen='';
  for(const r of rows.slice(1)){
    const date=parseDate(get(r,'date'),monthFirst),ex=get(r,'ex'),reps=Math.round(num(get(r,'reps'))||0),type=plain(get(r,'type')),order=plain(get(r,'order'));
    if(!date||!ex||reps<1||reps>999||type==='warmup'||order==='w'){skipped++;continue}
    const day=get(r,'day')||'Treino',key=date+'|'+norm(day);
    let s=days.get(key);
    if(!s){const end=at.end>=0?parseDate(get(r,'end'),monthFirst):null;days.set(key,s={date,day,end:end&&end>date&&end-date<864e5?end:date+Math.min(duration(get(r,'dur')),12*36e5),ex:new Map()})}
    const ss=get(r,'ss'),ek=norm(ex);
    let e=s.ex.get(ek);if(!e)s.ex.set(ek,e={name:ex,ss,sets:[]});
    const u=plain(get(r,'unit'));if(u)unitSeen=/lb/.test(u)?'lb':'kg';
    const set={w:num(get(r,'w'))||0,r:reps};const r2=Math.round(num(get(r,'r2'))||0);if(r2>0&&r2<=999){set.r2=r2;set.w2=num(get(r,'w2'))||0}if(u)set.u=/lb/.test(u)?'lb':'kg';
    const k=type==='dropset'||order==='d'||type==='d'?'d':type==='failure'||order==='f'||type==='f'?'f':['c','m','r'].includes(type)?type:'';
    if(k)set.k=k;
    const rir=get(r,'rir'),rpe=num(get(r,'rpe'));
    if(rir!==''&&num(rir)!=null)set.rir=Math.min(3,num(rir));else if(rpe>=6&&rpe<=10)set.rir=Math.min(3,Math.round(10-rpe));
    e.sets.push(set);
  }
  const list=[...days.values()].sort((a,b)=>a.date-b.date);
  if(!list.length)throw new Error('empty');
  return{app,list,skipped,unit:known||unitSeen,ask:!known&&!unitSeen&&list.some(s=>[...s.ex.values()].some(e=>e.sets.some(t=>t.w>0)))};
}
