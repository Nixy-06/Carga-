'use strict';
/* ---------- modais ---------- */
const modal=document.getElementById('modal'),mbody=document.getElementById('mbody');
let byeTimer=null;
function closeModal(){modal.classList.remove('on');modal.classList.add('bye');byeTimer=setTimeout(()=>modal.classList.remove('bye'),200)}
function ask(title,text,buttons,extra=''){
  return new Promise(res=>{
    mbody.innerHTML=`<h2>${esc(title)}</h2><p class="mut">${esc(text)}</p>${extra}`+buttons.map((b,i)=>`<button class="wide ${b[1]||''}" data-i="${i}">${esc(b[0])}</button>`).join('');
    clearTimeout(byeTimer);modal.classList.remove('bye');mbody.style.transform='';
    modal.classList.add('on');
    mbody.querySelectorAll('button[data-i]').forEach(b=>b.onclick=()=>{
      const v={i:+b.dataset.i,check:mbody.querySelector('#chk')?.checked,value:mbody.querySelector('#mval')?.value};
      closeModal();res(v);
    });
  });
}
const sure=async(t,x,ok='Excluir')=>(await ask(t,x,[[ok,'pri'],['Cancelar']])).i===0;
async function prompt2(t,val=''){
  const r=await ask(t,'',[['Salvar','pri'],['Cancelar']],`<input id="mval" class="wide" maxlength="60" value="${esc(val)}">`);
  return r.i===0?r.value.trim():'';
}
const toastBox=document.getElementById('toast');
let toastTimer=null,undoFn=null;
function toast(msg,undo){
  clearTimeout(toastTimer);undoFn=undo||null;
  toastBox.firstElementChild.textContent=msg;toastBox.lastElementChild.hidden=!undo;toastBox.hidden=false;
  toastTimer=setTimeout(hideToast,undo?7000:2500);
}
function hideToast(){clearTimeout(toastTimer);toastBox.hidden=true;undoFn=null}
toastBox.lastElementChild.onclick=()=>{const f=undoFn;hideToast();if(f){f();save();render()}};
/* remove um item da lista e devolve a função que o recoloca no mesmo lugar */
function take(list,i){const [x]=list.splice(+i,1);return()=>list.splice(+i,0,x)}
