'use strict';
/* ---------- idiomas: o app é escrito em português; o texto que vai para a tela passa pelo dicionário ---------- */
const LANGS={pt:'Português',en:'English',es:'Español'},LOCALES={pt:'pt-BR',en:'en-US',es:'es-ES'};
const LANG=(()=>{try{const l=JSON.parse(localStorage.getItem('carga.v1')).lang;return Object.hasOwn(LANGS,l)?l:'pt'}catch(e){return'pt'}})();
const LANGI=['pt','en','es'].indexOf(LANG),LOCALE=LOCALES[LANG];
let PATTERNS=null;
const reEsc=t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function lookup(t,depth){
  if(Object.hasOwn(DICT,t))return DICT[t][LANGI-1];
  if(depth>3)return null;
  PATTERNS=PATTERNS||Object.keys(DICT).filter(k=>k.includes('{}')).sort((a,b)=>b.replace(/\{\}/g,'').length-a.replace(/\{\}/g,'').length)
    .map(k=>[new RegExp('^'+k.split('{}').map(reEsc).join('(.+?)')+'$','s'),k]);
  const run=list=>{for(const [re,k] of list){const m=t.match(re);if(!m)continue;let i=1;return DICT[k][LANGI-1].replace(/\{\}/g,()=>trIn(m[i++],depth+1))}return null};
  /* primeiro os modelos que já têm " · ", depois cada parte separada, por último os demais */
  const dot=t.includes(' · ');
  if(dot){const r=run(PATTERNS.filter(x=>x[1].includes(' · ')||x[1].includes('· ')));if(r!=null)return r;return t.split(' · ').map(p=>trIn(p,depth+1)).join(' · ')}
  const r=run(PATTERNS);if(r!=null)return r;
  if(t.includes(', '))  {const p=t.split(', ');if(p.every(x=>Object.hasOwn(DICT,x)))return p.map(x=>DICT[x][LANGI-1]).join(', ')}
  return null;
}
function trIn(text,depth){
  const t=text.trim();if(!t)return text;
  const r=lookup(t.replace(/\s+/g,' '),depth);
  return r==null?text:text.replace(t,()=>r);
}
const tr=text=>LANG==='pt'?text:trIn(String(text),0);
const ATTRS=['placeholder','aria-label','title'];
function translateNode(n){
  if(n.nodeType===3){
    const p=n.parentElement;if(!p||p.closest('textarea,script,style,[translate=no]'))return;
    const v=tr(n.data);if(v!==n.data)n.data=v;return;
  }
  if(n.nodeType!==1||n.matches('script,style,[translate=no]'))return;
  for(const a of ATTRS){const x=n.getAttribute(a);if(x){const v=tr(x);if(v!==x)n.setAttribute(a,v)}}
  if(n.tagName!=='TEXTAREA')n.childNodes.forEach(translateNode);
}
function startI18n(){
  document.documentElement.lang=LOCALE;
  if(LANG==='pt')return;
  translateNode(document.body);
  new MutationObserver(list=>list.forEach(m=>{
    if(m.type==='childList')m.addedNodes.forEach(translateNode);
    else if(m.type==='characterData')translateNode(m.target);
    else{const x=m.target.getAttribute(m.attributeName);if(x){const v=tr(x);if(v!==x)m.target.setAttribute(m.attributeName,v)}}
  })).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTRS});
}
const langChips=()=>`<div class="chips" translate="no">${Object.entries(LANGS).map(([k,n])=>btn('setlang',n,LANG===k?'pri':'',`data-id="${k}" aria-pressed="${LANG===k}"`)).join('')}</div>`;
const langCard=()=>`<div class="card"><h2>Idioma</h2>${langChips()}</div>`;
