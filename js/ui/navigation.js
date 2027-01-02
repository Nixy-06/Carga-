'use strict';
let V={tab:'home'};
const CFGS={geral:['gear','Geral','Idioma, unidade e números do Início'],aparencia:['star','Aparência','Tema e animações'],treino:['dumb','Treino','Descanso, aquecimento e progressão'],dados:['clock','Backup e dados','Exportar, importar e arquivos'],app:['home','App','Sem internet e instalação']};
const ROOTS=['home','train','progress','profile'];
const VERSION='0.23.4';
const key=v=>[v.tab,v.id||'',v.day||''].join();
/* voltar para a tela anterior: usa o histórico; para outra tela: troca a atual */
function up(tab,o={}){
  if(history.state?.from===key({tab,...o}))history.back();
  else{const old=V;V={tab,...o,from:history.state?.from,n:old.n};history.replaceState(V,'');render();scrollTo(0,0);enter(old,V,true)}
}
function go(tab,o={}){const old=V;V={tab,...o,from:key(V),n:(old.n||0)+1};history.pushState(V,'');render();scrollTo(0,0);enter(old,V);wake()}
const move=(a,i,n)=>{const j=i+n;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]]};
/* ---------- eventos ---------- */
const curSplit=()=>S.splits.find(x=>x.id===V.id);
const curDay=()=>curSplit().days.find(x=>x.id===V.day);
