/* V9: independent view, gesture, and presentation layer. V8 keeps the game rules and saves. */
const editionImages = new Map();
const editionFiles = ['laborer','gatherer','miner','spearman','bowman','horseman',
 'tree0','tree1','tree2','tree3','tree4','tree5','walk0','walk1','walk2','mine0','mine1','mine2','axe0','axe1','axe2','gather0','gather1','gather2','deer0','deer1','deer2','deer3','sheep9','cow9','house9','barracks9','stable9','quarry9','gold9','iron9'];
for (const key of editionFiles) {const i=new Image();i.src='assets/'+key+'.webp';editionImages.set(key,i);}
const editionAsset=key=>{const i=editionImages.get(key);return i?.complete&&i.naturalWidth?i:null;};
let editionQuality='auto';
try{editionQuality=localStorage.getItem('dominion-gfx')||'auto';}catch{}
const groundEl=$('ground');
let groundGl, groundTex, groundSamp, groundMatrix, groundState=0, groundSource;
function setupGround(){
 if(groundState)return groundState===1;
 try{
   const g=groundEl.getContext('webgl',{alpha:false,antialias:false});if(!g)throw Error('WebGL unavailable');
   const sh=(t,s)=>{const v=g.createShader(t);g.shaderSource(v,s);g.compileShader(v);if(!g.getShaderParameter(v,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(v));return v};
   const p=g.createProgram();
   g.attachShader(p,sh(g.VERTEX_SHADER,'attribute vec2 uv; uniform mat3 screen; uniform vec2 size; varying vec2 v; void main(){vec3 px=screen*vec3(uv,1.);vec2 at=px.xy/size;gl_Position=vec4(at.x*2.-1.,1.-at.y*2.,0.,1.);v=uv;}'));
   g.attachShader(p,sh(g.FRAGMENT_SHADER,'precision mediump float; uniform sampler2D terrain; varying vec2 v; void main(){gl_FragColor=texture2D(terrain,v);}'));
   g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));g.useProgram(p);
   const buf=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,new Float32Array([0,0,0,1,1,0,1,1]),g.STATIC_DRAW);
   const pos=g.getAttribLocation(p,'uv');g.enableVertexAttribArray(pos);g.vertexAttribPointer(pos,2,g.FLOAT,false,0,0);
   groundTex=g.createTexture();g.bindTexture(g.TEXTURE_2D,groundTex);
   for(const a of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,a,g.CLAMP_TO_EDGE);
   for(const a of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,a,g.LINEAR);
   groundMatrix=g.getUniformLocation(p,'screen');groundSamp=g.getUniformLocation(p,'size');
   groundState=1;groundGl=g;return true;
 }catch{groundState=2;return false}
}
groundEl.addEventListener('webglcontextlost',e=>{e.preventDefault();groundState=2;groundSource=null;});
groundEl.addEventListener('webglcontextrestored',()=>{groundState=0;groundSource=null;});
function renderGround(src){
 if(editionQuality==='light'||!setupGround()){groundEl.hidden=true;return false}
 groundEl.hidden=false;
 const g=groundGl;
 if(groundEl.width!==cv.width)groundEl.width=cv.width;
 if(groundEl.height!==cv.height)groundEl.height=cv.height;
 if(groundSource!==src){g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,src);groundSource=src;}
 const [x,y]=proj(0,0),a=16*z*N,b=8*z*N;
 g.viewport(0,0,cv.width,cv.height);g.clearColor(.047,.086,.102,1);g.clear(g.COLOR_BUFFER_BIT);
 g.uniformMatrix3fv(groundMatrix,false,new Float32Array([a,b,0,-a,b,0,x,y+8*z,1]));g.uniform2f(groundSamp,cv.width,cv.height);g.drawArrays(g.TRIANGLE_STRIP,0,4);
 return true;
}
const oldRenderEdition=renderSprite,oldSizeEdition=spriteSize;
const oreArt={'Taş':'quarry9','Altın':'gold9','Demir':'iron9'};
const buildArt={'Ev':'house9','Kışla':'barracks9','Ahır':'stable9','Hayvan çiftliği':'stable9'};
function editionArt(o){
 if(o.qty!==undefined){if(o.t==='Av'){
   const key=o.shot?'deer3':Math.floor(S.time+o.id)%7<2?'deer1':'deer0';
   return {key,width:o.shot?38:34,obj:true};
 }if(o.t==='Odun'){const zone=region(o.x,o.y),idx=o.id%3;return {key:({forest:['tree0','tree1','tree2'],grass:['tree0','tree3','tree4'],snow:['tree2','tree4','tree4'],dry:['tree1','tree5','tree5']})[zone][idx],width:[55,51,58,64,55,47][o.id%6],obj:true};}const key=oreArt[o.t];return key&&{key,width:({Taş:81,Altın:72,Demir:73})[o.t],obj:true}}
 if(o.progress!==undefined){const key=buildArt[o.t];return key&&{key,width:o.t==='Ev'?59:68,obj:true}}
 const moving=Math.hypot((o.prevX??o.x)-o.x,(o.prevY??o.y)-o.y)>.009, work=!moving&&o.target&&workerTargets(o.target),phase=(S?.time||0)+o.id*.057;
 const frame=(speed)=>[0,1,2,1][Math.floor(phase*speed)%4];
 let key,width=23, height=31, action='';
 if(o.t==='Köylü'||o.t==='Balıkçı'){
  if(work&&['Taş','Demir','Altın'].includes(work.t)){key='mine'+frame(5);height=37;width=31;}
  else if(o.carry>0){key='gatherer';action='carry';}
  else if(work?.t==='Gıda'){key='gather'+frame(4);width=28;height=33;}
  else if(work?.t==='Odun'){key='axe'+frame(6);width=34;height=43;}
  else if(moving){key='walk'+frame(9);width=width+3;}
  else {key=o.id%3===0?'gatherer':o.id%3===1?'miner':'laborer';action=work?.t==='Odun'?'chop':work?.progress<1?'build':'';}
 }
 else if(o.t==='Süvari'){key='horseman';width=47;height=39;}
 else if(o.t==='Okçu'){key='bowman';width=28;}
 else if(['Mızraklı','Asker','Özel'].includes(o.t)){key='spearman';width=27;height=40;}
 return key&&{key,width,height,moving,action,phase};
}
function workerTargets(id){return S.r.find(r=>r.id===id&&r.qty>0)||S.b.find(b=>b.id===id&&b.progress<1);}
spriteSize=function(o){
 const a=editionArt(o),i=a&&editionAsset(a.key);
 return i?(a.obj?[a.width,a.width*i.height/i.width]:[a.width,a.height]):oldSizeEdition(o);
};
renderSprite=function(o){
 const a=editionArt(o),i=a&&editionAsset(a.key);
 if(!i)return oldRenderEdition(o);
 const [w,h]=a.obj?[a.width,a.width*i.height/i.width]:[a.width,a.height];
 ctx.save();
 oval(2,2,w*.39,w*.12,'#0d171662');
 if(o.qty===0&&oreArt[o.t]){ctx.globalAlpha=.52;ctx.filter='saturate(0.25) brightness(0.70)';}
 if(o.progress!==undefined&&o.progress<1){
   poly([[-w*.48,0],[0,-w*.24],[w*.48,0],[0,w*.24]],'#867659');
   for(let x of [-w*.35,w*.35])line(x,0,x,-h*.4*o.progress-5,'#75563a',2);
   ctx.globalAlpha=.25+o.progress*.65;
 }
 if(!a.obj&&o.dir<0)ctx.scale(-1,1);
 const turn=a.action==='collect'?.08+.11*Math.sin(a.phase*5):a.action==='chop'||a.action==='build'?.07*Math.sin(a.phase*8):0;
 if(turn)ctx.rotate(turn);
 if(a.obj)ctx.drawImage(i,-w/2,-h+7,w,h);
 else {
  const ii=Math.min(w/i.width,h/i.height),sw=i.width*ii,sh=i.height*ii,bob=a.moving?Math.abs(Math.sin(a.phase*10))*.8:0;
  ctx.drawImage(i,-sw/2,-sh+3-bob,sw,sh);
 }
 if(o.t==='Hayvan çiftliği'&&o.progress>=1&&o.animals>0){for(let j=0;j<Math.min(3,o.animals);j++){
   const an=editionAsset(j%2?'cow9':'sheep9');if(an){const w=17,h=w*an.height/an.width;ctx.drawImage(an,-24+j*17,14-h+Math.sin(S.time+j),w,h);}
 }}
 if(a.action==='carry'&&o.kind!==0){const pigment=['#b49a69','#855d35','#c7bea5','#d7ab49','#857870'][o.kind]||'#87633c';oval(2,-h*.43,4.3,2.4,pigment);}
 if((a.action==='chop'||a.action==='build')&&Math.sin(a.phase*8)>.64){
  line(4,-h*.46,12,-h*.69,'#705238',1.35);line(10,-h*.72,14,-h*.70,'#c9c1ae',2.2);
 }
 ctx.restore();flag(o,w,h);
 if(o.progress!==undefined&&o.progress<1){ctx.fillStyle='#15212a';ctx.fillRect(-w*.4,9,w*.8,4);ctx.fillStyle='#e5bd70';ctx.fillRect(-w*.4,9,w*.8*o.progress,4)}
 if(o.qty===0&&oreArt[o.t]){ctx.fillStyle='#dfd3b3';ctx.font='9px system-ui';ctx.textAlign='center';ctx.fillText('Tükendi',0,13);ctx.textAlign='start';}
 return true;
};
function relocateLode(r){
 const heading=(r.id*.73+Math.floor(S.time/120))%6.283;
 for(let i=0;i<12;i++){
  const a=heading+i*2.4,d=6+i*.75,x=r.x+Math.cos(a)*d,y=r.y+Math.sin(a)*d;
  if(x>3&&y>3&&x<N-3&&y<N-3&&!water(x,y)&&!S.b.some(b=>dist(b,{x,y})<5)&&!S.r.some(b=>b.id!==r.id&&b.qty>0&&dist(b,{x,y})<4)){r.x=x;r.y=y;return true}
 }return false;
}
function zoomView(factor,X=cv.width/2,Y=cv.height/2){
 const before=inv(X,Y);z=Math.max(.76,Math.min(2.5,z*factor));const after=inv(X,Y);
 cam.x=Math.max(0,Math.min(N,cam.x+before.x-after.x));cam.y=Math.max(0,Math.min(N,cam.y+before.y-after.y));
}
const finger=new Map();let pinch=null,multi=false;
const oldDownEdition=cv.onpointerdown,oldMoveEdition=cv.onpointermove,oldUpEdition=cv.onpointerup,oldCancelEdition=cv.onpointercancel;
function twoPointers(){const [a,b]=[...finger.values()];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}}
cv.onpointerdown=function(e){if(e.button>0)return;finger.set(e.pointerId,coordinates(e));
 if(finger.size===1&&!multi){oldDownEdition(e);return}
 cv.setPointerCapture(e.pointerId);multi=true;down=null;dragRect=null;if(finger.size===2)pinch=twoPointers();};
cv.onpointermove=function(e){if(!finger.has(e.pointerId))return;finger.set(e.pointerId,coordinates(e));
 if(!multi){oldMoveEdition(e);return}if(finger.size!==2)return;
 const p=twoPointers();if(pinch&&p.d>8&&pinch.d>8){
  zoomView(p.d/pinch.d,pinch.x,pinch.y);
  const a=inv(pinch.x,pinch.y),b=inv(p.x,p.y);cam.x=Math.max(0,Math.min(N,cam.x+a.x-b.x));cam.y=Math.max(0,Math.min(N,cam.y+a.y-b.y));
 }pinch=p;};
function endPointer(e,ok){if(!finger.has(e.pointerId))return;finger.delete(e.pointerId);
 if(!multi){if(ok&&mode&&down){const p=coordinates(e);if(Math.hypot(p.x-down.x,p.y-down.y)<=9){choosePlacement9(p);down=null;}else oldUpEdition(e);}else (ok?oldUpEdition:oldCancelEdition)(e);}
 if(!finger.size){pinch=null;multi=false;down=null;}}
cv.onpointerup=e=>endPointer(e,true);cv.onpointercancel=e=>endPointer(e,false);cv.onlostpointercapture=e=>endPointer(e,false);
cv.addEventListener('wheel',e=>{if(!S)return;e.preventDefault();const p=coordinates(e);zoomView(Math.exp(-e.deltaY*.0015),p.x,p.y)},{passive:false});
$('settingMenu').onclick=()=>{
 dialog('<h2>Görüntü ayarları</h2><p>Arazi çizimini cihazına göre seç. Binalar ve birim görselleri her modda aynı kalır.</p><label>Çizim modu <select id="quality9"><option value="auto">Otomatik · WebGL varsa kullan</option><option value="light">Uyumluluk · Canvas</option></select></label><p>Dokunmatik ekranda iki parmakla, bilgisayarda fare tekerleğiyle yakınlaştırabilirsin.</p>');
 const q=$('quality9');q.value=editionQuality;q.onchange=()=>{editionQuality=q.value;try{localStorage.setItem('dominion-gfx',q.value)}catch{}};
};

/* Use real ground samples blended with the existing biome masks. */
const groundProfiles=['meadow9','woodland9','gravel9','highland9'];
const groundSamples=Object.create(null);
Promise.allSettled(groundProfiles.map(key=>new Promise((resolve,reject)=>{
 const i=new Image();
 i.onload=()=>{
  const c=document.createElement('canvas');c.width=c.height=128;
  const g=c.getContext('2d');g.drawImage(i,0,0,128,128);
  const data=g.getImageData(0,0,128,128).data;
  groundSamples[key]=data;
  resolve();
 };
 i.onerror=reject;i.src='assets/'+key+'.webp';
}))).then(()=>{if(terrainCanvas&&Object.keys(groundSamples).length===4)makeWorld();});
const baseMakeV9=makeWorld;
makeWorld=function(){
 baseMakeV9();if(Object.keys(groundSamples).length!==4){paintRoads9();return;}
 const gr=terrainCanvas.getContext('2d',{willReadFrequently:true}),sz=terrainCanvas.width;
 const out=gr.getImageData(0,0,sz,sz), arr=out.data;
 const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
 const samples=groundProfiles.map(key=>groundSamples[key]);
 const seas=new Float32Array(sz);for(let x=0;x<sz;x++)seas[x]=Math.sin(x/7*.075);
 for(let Y=0,idx=0;Y<sz;Y++){
   const wy=Y/7,rx=riverX(wy),t=(Y%256<128?Y%128:127-Y%128),cy=Math.cos(wy*.089);
   for(let X=0;X<sz;X++,idx+=4){
     const wx=X/7,w=Math.abs(wx-rx);
     if(w<3.75)continue;
     const q=seas[X]+cy+.37*Math.sin((wx+wy)*.13),dry=1-smooth(-1.48,-.98,q),cold=(1-smooth(-.84,-.40,q))*(1-dry),forest=smooth(.72,1.55,q), grass=1-dry-cold-forest;
     const s=X%256<128?X%128:127-X%128,ii=(t*128+s)*4,opacity=.34*smooth(3.75,5,w);
     for(let k=0;k<3;k++){
       const col=grass*samples[0][ii+k]+forest*samples[1][ii+k]+dry*samples[2][ii+k]+cold*samples[3][ii+k];
       arr[idx+k]=arr[idx+k]*(1-opacity)+col*opacity;
     }
   }
 }
 gr.putImageData(out,0,0);paintRoads9();
};

let placement9=null;
const placeBox9=$('place9');
function canPlace9(t,p){
 const worker=S.u.some(o=>o.k===0&&o.t==='Köylü'), afford=costs[t]?.every((q,i)=>S.p[0].r[i]>=q);
 return fogAt(p.x,p.y)===2&&afford&&worker&&S.p[0].age>=(ages[t]||1)&&!S.b.some(o=>dist(o,p)<2.8)&&!S.r.some(o=>o.qty>0&&o.t!=='Balık'&&dist(o,p)<1.5)
  &&(['Liman','Askerî liman'].includes(t)?Math.abs(p.x-riverX(p.y))<=5:!water(p.x,p.y));
}
function choosePlacement9(p){
 const q=inv(p.x,p.y);placement9={x:Math.max(1,Math.min(N-1,q.x)),y:Math.max(1,Math.min(N-1,q.y)),t:mode};
 $('hint').textContent='Önizleme: yerini değiştirmek için noktaya dokun, hazırsa İnşa et.';
}
$('placeYes9').onclick=()=>{
 if(!placement9||placement9.t!==mode||!canPlace9(mode,placement9))return;
 if(place(mode,placement9,0)){mode=null;placement9=null;placeBox9.hidden=true;$('choices').replaceChildren();resize();}
};
$('placeNo9').onclick=()=>{mode=null;placement9=null;placeBox9.hidden=true;$('hint').textContent='Yerleşim iptal edildi.';};
const drawBase9=draw;
draw=function(){
 drawBase9();
 if(!mode||placement9?.t!==mode){placeBox9.hidden=true;placement9=null;return}
 const p=placement9,[x,y]=proj(p.x,p.y),t=p.t,c=canPlace9(t,p);
 placeBox9.hidden=false;$('placeLabel9').textContent=c?t:'Bu alan uygun değil';$('placeYes9').disabled=!c;
 ctx.save();ctx.translate(x,y);ctx.scale(z,z);
 const obj={x:p.x,y:p.y,k:0,t,progress:.35};ctx.globalAlpha=.65;renderSprite(obj);
 ctx.strokeStyle=c?'#edda95':'#f1917a';ctx.beginPath();ctx.ellipse(0,3,26,14,0,0,Math.PI*2);ctx.stroke();ctx.restore();
};

function paintRoads9(){
 const g=terrainCanvas.getContext('2d'), ratio=terrainCanvas.width/N;
 const curve=(a,b,nudge=0)=>{const dx=b.x-a.x,dy=b.y-a.y;g.beginPath();g.moveTo((a.x+nudge)*ratio,(a.y+nudge)*ratio);
  g.bezierCurveTo((a.x+dx*.3+dy*.11+nudge)*ratio,(a.y+dy*.27-dx*.11+nudge)*ratio,
    (a.x+dx*.76+dy*.10+nudge)*ratio,(a.y+dy*.83-dx*.10+nudge)*ratio,(b.x+nudge)*ratio,(b.y+nudge)*ratio);g.stroke();};
 g.save();g.lineCap='round';g.lineJoin='round';
 for(const center of S.b.filter(b=>b.t==='Merkez')){
   const interests=['Altın','Taş','Odun'].map(t=>S.r.filter(r=>r.t===t&&dist(r,center)<16).sort((x,y)=>dist(x,center)-dist(y,center))[0]).filter(Boolean);
   for(const node of interests){const a={x:center.x+.5,y:center.y+.5},b={x:node.x-.25,y:node.y-.25};
      g.strokeStyle='#745b3970';g.lineWidth=ratio*.69;curve(a,b);
      g.strokeStyle='#b69a60a1';g.lineWidth=ratio*.46;curve(a,b);
      g.strokeStyle='#d6ba7a77';g.lineWidth=ratio*.10;curve(a,b,.10);
   }
 }
 g.restore();
}
