'use strict';
/* movimento: segue o celular, a menos que a pessoa escolha no app (S.motion: 'on' ou 'off') */
const reduceQ=matchMedia('(prefers-reduced-motion:reduce)');
const calm={get matches(){return S.motion==='off'||(S.motion!=='on'&&reduceQ.matches)}};
const applyMotion=()=>document.documentElement.classList.toggle('calm',calm.matches);
/* [nome, fundo, cartão, destaque, animação própria] */
const THEMES={carga:['Preto e azul','#000','#1c1c1e','#0a84ff','pulso'],brasa:['Brasa','#0c0605','#1e130f','#ff7a33','faiscas'],floresta:['Floresta','#050b07','#111d15','#3ddc84','folhas'],neon:['Neon','#08040f','#170e27','#e65cff','neon'],oceano:['Oceano','#031018','#0b202e','#2fd6d0','bolhas'],claro:['Claro','#f2f2f7','#fff','#0066d6','confete'],ouro:['Preto e dourado','#000','#14120c','#d4af37','ouro']};
const FXNAMES={pulso:'Pulso',faiscas:'Faíscas',folhas:'Folhas',neon:'Neon',bolhas:'Bolhas',confete:'Confete',ouro:'Ouro'};
const themeId=()=>Object.hasOwn(THEMES,S.theme)?S.theme:'carga';
const fxId=()=>Object.hasOwn(FXNAMES,S.fx)?S.fx:THEMES[themeId()][4];
function applyTheme(){
  document.documentElement.dataset.theme=themeId();
  document.querySelector('meta[name=theme-color]').content=THEMES[themeId()][1];
}
applyTheme();
applyMotion();
const motionCard=()=>reduceQ.matches&&!S.motion?`<div class="card"><h2>Animações desligadas</h2><div class="mut">Seu celular está pedindo para reduzir animações (acessibilidade ou economia de energia).</div>${btn('motion','Ligar no Carga','pri wide','data-id="on"')}${btn('motion','Manter desligadas','link wide','data-id="off"')}</div>`:'';
