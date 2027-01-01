'use strict';
const KEY='carga.v1';
function seed(){
  const s={id:PLACEHOLDER,name:'Meu split',days:[]};
  return {v:1,updatedAt:0,splits:[s],activeSplitId:s.id,notes:{},draft:null,sessions:[],deleted:[],muscles:{},rest:{},uni:{},cardio:null,myTemplates:[],goals:[],unit:'kg',barLb:45,incLb:5,lastBackup:0,backupEvery:14,backupSnooze:0,bar:20,autoWarm:true,ghost:true,rirOn:true,deloadUntil:0,deloadSnooze:0,profile:{name:'',photo:'',age:null,height:null,done:false},measures:[],restSecs:90,awake:true,inc:2.5};
}
const valid=o=>o&&Array.isArray(o.splits)&&o.splits.every(s=>s&&Array.isArray(s.days)&&s.days.every(d=>d&&Array.isArray(d.ex)))&&(!o.measures||Array.isArray(o.measures))&&(!o.goals||Array.isArray(o.goals))&&Array.isArray(o.sessions)&&o.sessions.every(x=>x&&x.id&&Array.isArray(x.ex));
let S=seed();
try{const o=JSON.parse(localStorage.getItem(KEY));if(valid(o))S=Object.assign(seed(),o)}catch(e){}
/* ---------- armazenamento: cópia no aparelho + cópia privada na conta ---------- */
let cloudState='';
function setSync(t){cloudState=t;document.getElementById('sync').textContent=t}
function local(){try{localStorage.setItem(KEY,JSON.stringify(S));setSync('');return true}catch(e){setSync('⚠ não salvou');return false}}
function save(){S.updatedAt=Date.now();local()}
const push=()=>local(),pushSession=()=>{},dropSession=()=>{};
