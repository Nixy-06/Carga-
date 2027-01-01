'use strict';
/* ---------- lembrete de backup e arquivos no aparelho ---------- */
const backupEvery=()=>S.backupEvery??14;
function backupDue(){
  if(!backupEvery()||S.sessions.length<3||Date.now()<(S.backupSnooze||0))return false;
  return Date.now()-(S.lastBackup||S.sessions[0].date)>=backupEvery()*864e5;
}
const lastBackupText=()=>S.lastBackup?'Último backup: '+new Date(S.lastBackup).toLocaleDateString(LOCALE):'Você ainda não fez nenhum backup.';
const markBackup=()=>{S.lastBackup=Date.now();S.backupSnooze=0;save()};
const backupCard=()=>backupDue()?`<div class="card"><h2>Hora de guardar um backup</h2><div class="mut">${lastBackupText()} Seus treinos ficam só neste celular.</div>${btn('backupnow','Fazer backup','pri wide')}${btn('bsnooze','Lembrar em 3 dias','link wide')}</div>`:'';
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
function filesCard(){
  return `<div class="card"><h2>Arquivos no seu celular</h2><div class="mut">O app não cria pastas nem arquivos sozinho. Só vai para Downloads o que você pedir (backup, planilha ou imagem), sempre com o nome começando em "carga-".</div><div class="mut" id="stor" style="margin-top:8px"></div>${btn('clearocr','Apagar leitor de fotos baixado','wide')}</div>`;
}
async function showStorage(){
  try{
    const{usage}=await navigator.storage.estimate(),el=document.getElementById('stor');
    if(el&&usage!=null)el.textContent=tr(`Espaço usado pelo app: ${fmt(Math.round(usage/1048576*10)/10)} MB`);
  }catch(e){}
}
Object.assign(actions,{
  async backupnow(){
    const name='carga-backup-'+new Date().toISOString().slice(0,10),json=JSON.stringify({...S,lastBackup:Date.now()},null,1);
    try{
      /* o compartilhamento do Android só aceita alguns tipos; o backup vai como .txt */
      const file=new File([json],name+'.txt',{type:'text/plain'});
      if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});markBackup();render();toast('Backup enviado');return}
    }catch(e){if(e.name==='AbortError')return}
    download(new Blob([json],{type:'application/json'}),name+'.json');markBackup();render();toast('Backup salvo nos downloads');
  },
  bsnooze(){S.backupSnooze=Date.now()+3*864e5;save();render()},
  bevery(d){S.backupEvery=+d.id;save();render()},
  async clearocr(){
    if(!await sure('Apagar o leitor de fotos?','Libera espaço. Ele é baixado de novo na próxima foto. Seus treinos não são apagados.','Apagar'))return;
    try{indexedDB.deleteDatabase('keyval-store')}catch(e){}
    toast('Leitor apagado');
  }
});
