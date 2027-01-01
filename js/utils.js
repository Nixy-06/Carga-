'use strict';
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s).trim().toLowerCase().replace(/\s+/g,' ');
const num=v=>{const n=parseFloat(String(v).replace(',','.'));return isFinite(n)&&n>=0?n:null};
const fmt=n=>{if(n==null)return'–';const t=String(Math.round(n*100)/100);return LANG==='en'?t:t.replace('.',',')};
const day=t=>new Date(t).toLocaleDateString(LOCALE,{weekday:'short',day:'2-digit',month:'2-digit',year:'2-digit'});
const PLACEHOLDER='meu';
