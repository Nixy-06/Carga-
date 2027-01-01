'use strict';
/* ---------- instalação ---------- */
let installEvent=null;
const installed=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
function browserName(){
  const u=navigator.userAgent;
  if(/iPhone|iPad|iPod/.test(u))return 'safari';
  if(/Firefox|FxiOS/.test(u))return 'firefox';
  if(navigator.brave)return 'brave';
  if(/Chrome|CriOS/.test(u))return 'chrome';
  return /Safari/.test(u)?'safari':'';
}
const GUIDES=[
  ['chrome','Chrome (Android)',['Toque no menu <b>⋮</b>, no canto superior direito.','Toque em <b>Adicionar à tela inicial</b> (ou <b>Instalar app</b>).','Escolha <b>Instalar</b>, não "Criar atalho".'],'O Carga aparece na gaveta de apps, como qualquer outro.'],
  ['firefox','Firefox (Android)',['Toque no menu <b>⋮</b>.','Toque em <b>Adicionar app à tela inicial</b> (ou <b>Instalar</b>). Pode estar dentro de "Mais".','Confirme em <b>Adicionar</b>.'],'No Firefox o ícone pode ficar só na tela inicial.'],
  ['brave','Brave (Android)',['Toque no menu <b>⋮</b>.','Toque em <b>Adicionar à tela inicial</b>.','Escolha <b>Instalar</b>, se aparecer.'],'Se a opção não estiver no menu, procure em "Personalizar menu". Em alguns aparelhos o Brave cria apenas um atalho; nesse caso, use o Chrome.'],
  ['safari','Safari (iPhone)',['Toque em <b>Compartilhar</b> (em alguns iPhones, primeiro em <b>⋯</b>).','Role e toque em <b>Adicionar à Tela de Início</b>.','Se aparecer <b>Abrir como App da Web</b>, deixe ligado.','Toque em <b>Adicionar</b>.'],'No iPhone, instale antes de registrar treinos: o app instalado guarda os dados separados do Safari.']
];
const installCard=()=>installed()?'':`<div class="card"><h2>Use como aplicativo</h2><div class="mut">Ícone próprio, tela cheia e funcionamento sem internet.</div>${btn('tab','Como instalar','wide','data-id="install"')}</div>`;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;if(V.tab==='install')render()});
addEventListener('appinstalled',()=>{installEvent=null;toast('Carga instalado')});
