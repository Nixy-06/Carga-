'use strict';
/* ---------- músculos em 3D: WebGL sem bibliotecas; modelo CC BY-SA 4.0 (ver CREDITOS-MODELO.txt) ---------- */
const M3D_FILE='assets/models/musculos-v1.glb';
/* peça do modelo → região do mapa; o que não está aqui fica cinza */
const M3D_MAP={pec_major_upper:'chestUp',pec_major_lower:'chest',anterior_delt:'deltF',lateral_delt:'deltS',posterior_delt:'deltR',upper_traps:'traps',mid_traps:'trapsMid',lower_traps:'trapsMid',rhomboids:'upperBack',rotator_cuff:'infra',teres_major:'teres',upper_lats:'lats',lower_lats:'lats',erector_spinae:'lowBack',biceps:'biceps',brachialis:'biceps',triceps_long:'triceps',triceps_lateral:'triceps',triceps_medial:'triceps',brachioradialis:'forearm',forearm_flexors:'forearm',forearm_extensors:'forearm',rectus_abdominis:'abs',transverse_abdominis:'abs',obliques:'obliques',glute_max:'glutes',glute_med:'glutes',rectus_femoris:'quads',vastus_group:'quads',adductors:'adductors',medial_hamstrings:'hams',lateral_hamstrings:'hams',gastrocnemius:'calves',soleus:'calves'};
const M3={cv:null,gl:null,parts:[],loc:null,center:[0,0,0],height:2,yaw:0,pitch:0,zoom:1,pan:[0,0],queued:false,loading:null,error:'',level:()=>0,sel:''};
function m3dBuild(data){
  const gl=M3.gl,u=new Uint8Array(data),len=new DataView(data).getUint32(12,true),j=JSON.parse(new TextDecoder().decode(u.subarray(20,20+len))),bin=20+len+8;
  const sh=(t,src)=>{const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s};
  const prog=gl.createProgram();
  gl.attachShader(prog,sh(gl.VERTEX_SHADER,'attribute vec3 p,n;attribute vec4 c;uniform mat4 m;uniform mat3 r;varying vec3 vn;varying vec4 vc;void main(){vn=r*n;vc=c;gl_Position=m*vec4(p,1.);}'));
  gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,'precision mediump float;uniform vec3 col;uniform float flatc,skin;varying vec3 vn;varying vec4 vc;void main(){if(flatc>.5){gl_FragColor=vec4(col,1.);return;}vec3 n=normalize(vn);if(!gl_FrontFacing)n=-n;float l=.45+.55*max(dot(n,normalize(vec3(.35,.45,1.))),0.);gl_FragColor=vec4(col*vc.rgb*l,skin>.5?vc.a*.5:1.);}'));
  gl.linkProgram(prog);gl.useProgram(prog);
  const loc={p:gl.getAttribLocation(prog,'p'),n:gl.getAttribLocation(prog,'n'),c:gl.getAttribLocation(prog,'c')};
  for(const k of ['m','r','col','flatc','skin'])loc[k]=gl.getUniformLocation(prog,k);
  const SIZE={VEC3:3,VEC4:4,SCALAR:1},lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9],parts=[];
  const buf=(i,target)=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],bytes={5126:4,5123:2,5125:4,5121:1}[a.componentType],b=gl.createBuffer();
    const stride=v.byteStride||0,size=stride?stride*(a.count-1)+bytes*SIZE[a.type]:a.count*SIZE[a.type]*bytes,start=bin+(v.byteOffset||0)+(a.byteOffset||0);
    gl.bindBuffer(target,b);gl.bufferData(target,u.subarray(start,start+size),gl.STATIC_DRAW);return{b,size:SIZE[a.type],type:a.componentType,norm:!!a.normalized,stride,count:a.count}};
  if(j.accessors.some(a=>a.componentType===5125))gl.getExtension('OES_element_index_uint');
  for(const node of j.nodes){if(node.mesh==null)continue;
    for(const pr of j.meshes[node.mesh].primitives){
      const a=j.accessors[pr.attributes.POSITION];for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],a.min[k]);hi[k]=Math.max(hi[k],a.max[k])}
      parts.push({name:node.name,p:buf(pr.attributes.POSITION,gl.ARRAY_BUFFER),n:buf(pr.attributes.NORMAL,gl.ARRAY_BUFFER),c:pr.attributes.COLOR_0!=null?buf(pr.attributes.COLOR_0,gl.ARRAY_BUFFER):null,i:buf(pr.indices,gl.ELEMENT_ARRAY_BUFFER)});
    }
  }
  M3.center=lo.map((v,k)=>(v+hi[k])/2);M3.height=hi[1]-lo[1];
  parts.sort((a,b)=>(a.name==='context_skin')-(b.name==='context_skin'));
  M3.parts=parts;M3.loc=loc;
}
/* cor do tema (qualquer formato de CSS) em [r,g,b] de 0 a 1 */
function rgbOf(v){
  const g=(M3.tmp=M3.tmp||newCanvas(1,1).getContext('2d',{willReadFrequently:true}));
  g.clearRect(0,0,1,1);g.fillStyle='#888';g.fillStyle=v;g.fillRect(0,0,1,1);
  return [...g.getImageData(0,0,1,1).data].slice(0,3).map(x=>x/255);
}
function m3dRender(pick){
  const {gl,cv,loc}=M3,d=Math.min(2,devicePixelRatio||1),w=Math.round(cv.clientWidth*d),h=Math.round(cv.clientHeight*d);
  if(!w||!h)return;
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  const bg=rgbOf(css('--card')),acc=rgbOf(css('--acc')),light=bg[0]+bg[1]+bg[2]>1.8;
  const gray=light?[.66,.66,.69]:[.42,.42,.45],hi=[1,.62,.04];
  const colorOf=name=>{
    if(name==='context_bone'||name==='context_tendon')return[.62,.6,.56];
    if(name==='body_context'||name==='context_skin')return light?[.75,.75,.78]:[.36,.36,.39];
    const k=M3D_MAP[name];if(k&&k===M3.sel)return hi;
    const l=k?M3.level(k):0;return l?acc.map((v,i)=>gray[i]+(v-gray[i])*l):gray;
  };
  gl.viewport(0,0,w,h);gl.enable(gl.DEPTH_TEST);
  if(pick)gl.clearColor(0,0,0,1);else gl.clearColor(bg[0],bg[1],bg[2],1);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const cy=Math.cos(M3.yaw),sy=Math.sin(M3.yaw),cx=Math.cos(M3.pitch),sx=Math.sin(M3.pitch);
  const R=[[cy,0,sy],[sx*sy,cx,-sx*cy],[-cx*sy,sx,cx*cy]];
  const asp=w/h,f=1/Math.tan(.25),dist=M3.height*.55*f/Math.min(1,asp*2.1)/M3.zoom,near=.05,far=50;
  const t=R.map((row,i)=>-(row[0]*M3.center[0]+row[1]*M3.center[1]+row[2]*M3.center[2])+[M3.pan[0],M3.pan[1],-dist][i]);
  const Vm=[...R.map((row,i)=>[...row,t[i]]),[0,0,0,1]],P=[[f/asp,0,0,0],[0,f,0,0],[0,0,(far+near)/(near-far),2*far*near/(near-far)],[0,0,-1,0]];
  const m=new Float32Array(16);for(let r=0;r<4;r++)for(let c=0;c<4;c++){let s=0;for(let k=0;k<4;k++)s+=P[r][k]*Vm[k][c];m[c*4+r]=s}
  gl.uniformMatrix4fv(loc.m,false,m);gl.uniformMatrix3fv(loc.r,false,new Float32Array([0,1,2].flatMap(c=>[R[0][c],R[1][c],R[2][c]])));
  gl.uniform1f(loc.flatc,pick?1:0);
  const attr=(l,b)=>{gl.bindBuffer(gl.ARRAY_BUFFER,b.b);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,b.size,b.type,b.norm,b.stride,0)};
  M3.parts.forEach((q,i)=>{
    const skin=q.name==='context_skin';if(skin&&pick)return;
    if(skin){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)}
    gl.uniform1f(loc.skin,skin?1:0);
    gl.uniform3fv(loc.col,pick?[M3D_MAP[q.name]?(i+1)/255:0,0,0]:colorOf(q.name));
    attr(loc.p,q.p);attr(loc.n,q.n);if(q.c)attr(loc.c,q.c);else{gl.disableVertexAttribArray(loc.c);gl.vertexAttrib4f(loc.c,1,1,1,1)}
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,q.i.b);gl.drawElements(gl.TRIANGLES,q.i.count,q.i.type,0);
    if(skin){gl.disable(gl.BLEND);gl.depthMask(true)}
  });
}
function m3dDraw(){
  if(M3.queued||!M3.parts.length)return;M3.queued=true;
  requestAnimationFrame(()=>{M3.queued=false;if(M3.cv?.isConnected)m3dRender(false)});
}
/* região tocada em (x,y) da janela; '' se for fora de um músculo */
function m3dPick(x,y){
  const {gl,cv}=M3,r=cv.getBoundingClientRect();m3dRender(true);
  const px=new Uint8Array(4);gl.readPixels(Math.floor((x-r.left)/r.width*cv.width),Math.floor((r.bottom-y)/r.height*cv.height),1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
  m3dRender(false);return px[0]?M3D_MAP[M3.parts[px[0]-1]?.name]||'':'';
}
function m3dCanvas(){
  const cv=document.createElement('canvas');cv.setAttribute('role','img');cv.setAttribute('aria-label','Modelo 3D dos músculos');
  const gl=cv.getContext('webgl',{antialias:true});if(!gl)throw new Error('webgl');
  const pts=new Map();let moved=0,multi=false;
  const clampZoom=z=>Math.max(.8,Math.min(4,z));
  cv.addEventListener('pointerdown',e=>{if(!pts.size){moved=0;multi=false}else multi=true;pts.set(e.pointerId,[e.clientX,e.clientY]);try{cv.setPointerCapture(e.pointerId)}catch(_){}});
  cv.addEventListener('pointermove',e=>{
    const old=pts.get(e.pointerId);if(!old)return;
    const dx=e.clientX-old[0],dy=e.clientY-old[1];moved+=Math.abs(dx)+Math.abs(dy);
    if(pts.size===1&&!multi){M3.yaw+=dx*.01;if(e.pointerType==='mouse')M3.pitch=Math.max(-.6,Math.min(.6,M3.pitch+dy*.006))}
    else if(pts.size===2){
      const other=[...pts].find(([id])=>id!==e.pointerId)[1],a=Math.hypot(old[0]-other[0],old[1]-other[1]),b=Math.hypot(e.clientX-other[0],e.clientY-other[1]);
      if(a>10)M3.zoom=clampZoom(M3.zoom*b/a);
      const k=M3.height*1.1/M3.zoom/cv.clientHeight/2;M3.pan[0]+=dx*k;M3.pan[1]-=dy*k;
    }
    pts.set(e.pointerId,[e.clientX,e.clientY]);m3dDraw();
  });
  const end=e=>{
    if(!pts.delete(e.pointerId))return;
    if(e.type==='pointerup'&&!pts.size&&!multi&&moved<10){const k=m3dPick(e.clientX,e.clientY);if(k!==(V.region||'')){V.region=k;render()}}
  };
  cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
  cv.addEventListener('wheel',e=>{e.preventDefault();M3.zoom=clampZoom(M3.zoom*(e.deltaY<0?1.1:.9));m3dDraw()},{passive:false});
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();M3.cv=M3.gl=null;M3.parts=[];if(V.tab==='muscles')setTimeout(render,300)});
  new ResizeObserver(()=>m3dDraw()).observe(cv);
  M3.cv=cv;M3.gl=gl;
}
function m3dMessage(t){const el=document.getElementById('m3dmsg');if(el){el.textContent=t;el.hidden=!t}}
/* a tela é redesenhada a cada toque: o mesmo canvas volta para o lugar, sem recarregar o modelo */
async function m3dMount(){
  const box=document.getElementById('m3d');if(!box)return;
  try{
    if(!M3.cv)m3dCanvas();
    box.prepend(M3.cv);
    if(!M3.parts.length){
      M3.loading=M3.loading||fetch(M3D_FILE).then(r=>{if(!r.ok)throw new Error('net');return r.arrayBuffer()}).then(m3dBuild).finally(()=>{M3.loading=null});
      await M3.loading;
    }
    m3dMessage('');m3dDraw();
  }catch(e){
    m3dMessage(e.message==='webgl'?'Este aparelho não abriu o 3D. Use o mapa 2D.':'Não consegui carregar o modelo 3D. Confira a internet e abra de novo.');
  }
}
function body3d(data,mode,sel){
  M3.level=k=>mapLevel(data,mode,k);M3.sel=sel;
  return `<div id="m3d"><div id="m3dmsg" role="status">Carregando modelo…</div></div>
  <div class="row m3dbar" style="margin:8px 0">${btn('mview','Frente','grow','data-id="front"')}${btn('mview','Costas','grow','data-id="back"')}${btn('mview','Centralizar','grow','data-id="reset"')}</div>
  <div class="mut">Arraste para girar, use dois dedos para aproximar e toque num músculo. Em cinza: sem séries ou fora da contagem.</div>`;
}
const m3dCredit=()=>`<div class="mut credit">Modelo: Z-Anatomy e BodyParts3D, via <a href="https://github.com/kalibismail/hoik-muscle-model" target="_blank" rel="noopener">hoik-muscle-model</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a></div>`;
function mapLevel(data,mode,k){
  const r=data[k];
  if(mode==='rest'){const d=r.last?daysAgo(r.last):99;return d<=1?1:d===2?.65:d===3?.35:0}
  return r.sets?.25+.75*Math.min(1,r.sets/10):0;
}
function bodyMap(data,mode,sel){
  const level=k=>mapLevel(data,mode,k);
  const info=k=>mode==='rest'?agoText(data[k].last):setsText(data[k].sets);
  const mirror=x=>`${x}<g transform="matrix(-1 0 0 1 120 0)">${x}</g>`;
  const draw=(side,label)=>{
    const base=`<g style="fill:var(--line);fill-opacity:.4"><ellipse cx="60" cy="17" rx="10" ry="12"/><rect x="53.5" y="27" width="13" height="10"/>${mirror(`<path d="${SHAPES.body}"/>`)}</g>`;
    const parts=Object.entries(SHAPES[side]).map(([k,d])=>{
      const l=level(k),style=(l?`fill:var(--acc);fill-opacity:${l.toFixed(2)}`:'fill:var(--mut);fill-opacity:.28')+(sel===k?';stroke:var(--text);stroke-width:1.2':';stroke:var(--card);stroke-width:.7');
      return `<g data-a="region" data-id="${k}" data-m="${k}" role="button" tabindex="0" aria-label="${REGIONS[k]}: ${info(k)}" aria-pressed="${sel===k}" style="${style};cursor:pointer">${mirror(d.map(p=>`<path d="${p}"/>`).join(''))}</g>`;
    }).join('');
    return `<div><svg viewBox="6 2 108 242" role="group" aria-label="${label}">${base}${parts}</svg><span class="mut">${label}</span></div>`;
  };
  return `<div class="bodies">${draw('front','Frente')}${draw('back','Costas')}</div>`;
}
