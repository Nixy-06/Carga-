'use strict';
/* ---------- cartão do treino (imagem para compartilhar) ---------- */
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
function drawCard(s){
  const c=document.createElement('canvas');c.width=1080;c.height=1350;const g=c.getContext('2d');
  const prs=prsOf(s.ex,S.sessions.filter(x=>x.date<s.date));
  const font=(px,wt=400)=>g.font=`${wt} ${px}px system-ui,Roboto,sans-serif`;
  const fit=(t,max)=>{if(g.measureText(t).width<=max)return t;while(t&&g.measureText(t+'…').width>max)t=t.slice(0,-1);return t+'…'};
  const write=(t,x,y,color,px,wt,max=920,align='left')=>{font(px,wt);g.fillStyle=color;g.textAlign=align;g.fillText(fit(tr(String(t)),max),x,y)};
  const box=(x,y,w,h,r,color)=>{g.fillStyle=color;g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.fill()};
  box(0,0,1080,1350,1,css('--bg'));
  g.strokeStyle=css('--txt');g.lineWidth=12;g.lineCap='round';g.beginPath();g.arc(112,112,31,Math.PI*.25,Math.PI*1.75);g.stroke();
  g.fillStyle=css('--acc');g.beginPath();g.arc(112,112,9,0,7);g.fill();
  write('CARGA',170,126,css('--txt'),38,700);
  write(s.dayName,80,260,css('--txt'),80,800);
  write(day(s.date),80,316,css('--mut'),36);
  [['Duração',mins(s)+' min'],['Volume',fbig(volume(s))+' '+U()],['Séries',nsets(s)]].forEach(([l,v],k)=>{const x=80+k*312;box(x,360,296,150,32,css('--card'));write(l,x+28,414,css('--mut'),30);write(v,x+28,474,css('--txt'),46,700,250)});
  const maxRows=prs.length?8:11;let y=590;
  s.ex.slice(0,maxRows).forEach(e=>{
    const top=e.sets.flatMap(sides).sort((a,b)=>b.w-a.w||b.r-a.r)[0];
    write(work(e.sets).length+'× '+e.name,80,y,css('--txt'),36,500,640);
    write(top.w?fw(top.w)+' '+U()+' × '+top.r:top.r+' reps',1000,y,css('--mut'),34,400,270,'right');y+=60;
  });
  if(s.ex.length>maxRows){write('+ '+(s.ex.length-maxRows)+' exercícios',80,y,css('--mut'),32);y+=60}
  if(prs.length){
    y+=30;write('RECORDES',80,y,css('--gold'),30,800);y+=54;
    prs.slice(0,3).forEach(([n,t])=>{write('★ '+n+' · '+t,80,y,css('--txt'),34,500);y+=52});
  }
  return c;
}
async function shareCard(s){
  if(s.cardio)return shareImage(drawCardio(s),'carga-'+new Date(s.date).toISOString().slice(0,10)+'.png');
  const blob=await new Promise(res=>drawCard(s).toBlob(res,'image/png'));if(!blob)return;
  const name='carga-'+new Date(s.date).toISOString().slice(0,10)+'.png';
  try{
    const file=new File([blob],name,{type:'image/png'});
    if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});return}
  }catch(e){if(e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  toast('Imagem salva nos downloads');
}
/* ---------- imagens para compartilhar ---------- */
function poster(){
  const c=document.createElement('canvas');c.width=1080;c.height=1350;const g=c.getContext('2d');
  const font=(px,wt=400)=>g.font=`${wt} ${px}px system-ui,Roboto,sans-serif`;
  const fit=(t,max)=>{if(g.measureText(t).width<=max)return t;while(t&&g.measureText(t+'…').width>max)t=t.slice(0,-1);return t+'…'};
  const write=(t,x,y,color,px,wt,max=920,align='left')=>{font(px,wt);g.fillStyle=color;g.textAlign=align;g.fillText(fit(tr(String(t)),max),x,y)};
  const box=(x,y,w,h,r,color)=>{g.fillStyle=color;g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.fill()};
  box(0,0,1080,1350,1,css('--bg'));
  g.strokeStyle=css('--txt');g.lineWidth=12;g.lineCap='round';g.beginPath();g.arc(112,112,31,Math.PI*.25,Math.PI*1.75);g.stroke();
  g.fillStyle=css('--acc');g.beginPath();g.arc(112,112,9,0,7);g.fill();
  write('CARGA',170,126,css('--txt'),38,700);
  const tiles=(list,y)=>list.forEach(([l,v],k)=>{const x=80+(k%3)*312,top=y+Math.floor(k/3)*166;box(x,top,296,150,32,css('--card'));write(l,x+28,top+54,css('--mut'),30,400,250);write(v,x+28,top+114,css('--txt'),46,700,250)});
  return{c,write,tiles};
}
async function shareImage(canvas,name){
  const blob=await new Promise(res=>canvas.toBlob(res,'image/png'));if(!blob)return;
  try{
    const file=new File([blob],name,{type:'image/png'});
    if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});return}
  }catch(e){if(e.name==='AbortError')return}
  download(blob,name);toast('Imagem salva nos downloads');
}
function drawCardio(s){
  const{c,write,tiles}=poster();
  write(s.dayName,80,260,css('--txt'),80,800);
  write(day(s.date),80,316,css('--mut'),36);
  tiles(cardioStats(s),360);
  return c;
}
