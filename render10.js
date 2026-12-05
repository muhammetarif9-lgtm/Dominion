/* DOMINION: physical-style materials, relief, ford deck and building renderer.
   No network fetch beyond local packaged WebP artwork. */
(function(){
 'use strict';
 const localMap = typeof BB10 !== 'undefined' ? BB10 : typeof BB9 !== 'undefined' ? BB9 : null;
 const art = new Map(), samples = new Map(), silhouettes = new WeakMap();
 const load = key => new Promise(resolve=>{
  const im=new Image();im.onload=()=>{art.set(key,im);resolve(im)};im.onerror=()=>resolve(null);
  im.src=localMap?.[key] || 'assets/'+key+'.webp';
 });
 const terrainArt=['rock','river','shore','frost'];
 const structures={
  'Şehir kapısı':['gate',78],'Kapı':['gate',78],'Gözetleme kulesi':['tower',52],'Kule':['tower',52],
  'Üniversite':['university',91],'Liman':['dock',91],'Askerî liman':['dock',102],
  'Demirci':['forge',65],'Mancınık':['trebuchet',54],'Kuşatma makinesi':['trebuchet',54]
 };
 for(const name of new Set(Object.values(structures).map(v=>v[0])))load('r10-'+name);
 for(const name of ['hen','fishing','abbey','yurt','kominka','songhouse']){
  load('r10-'+name).then(im=>{if(im&&name==='hen'&&typeof editionImages!=='undefined')editionImages.set('hen10',im);});
 }
 Promise.all(terrainArt.map(name=>load('r10-'+name).then(im=>{
  if(!im)return;
  const c=document.createElement('canvas');c.width=c.height=128;
  const g=c.getContext('2d');g.drawImage(im,0,0,128,128);
  samples.set(name,g.getImageData(0,0,128,128).data);
 }))).then(()=>{if(typeof S!=='undefined'&&S&&terrainCanvas)makeWorld()});
 const sm=(a,b,x)=>{const q=Math.min(1,Math.max(0,(x-a)/(b-a)));return q*q*(3-2*q)};
 const relief=(x,y)=>Math.sin(x*.142+y*.11)*.50+Math.cos(y*.174-x*.092)*.31+
  Math.sin(x*.049+y*.065)*.55+Math.sin(x*.33-y*.18)*.12;
 function getFords(){
  if(typeof navigation10Crossings==='function'){
   const f=navigation10Crossings();return Array.isArray(f)?f.map(y=>typeof y==='number'?y:y.y).filter(Number.isFinite):[];
  }
  return [N*.22,N*.5,N*.78];
 }
 function materialDepth(){
  const c=terrainCanvas,w=c.width,h=c.height,scale=w/N,g=c.getContext('2d');
  const im=g.getImageData(0,0,w,h),data=im.data;
  // Calculate height and light at world-grid resolution and interpolate per pixel.
  const heights=new Float32Array((N+2)*(N+2)),m=N+2,coldMap=new Uint8Array(m*m);
  for(let y=0;y<m;y++)for(let x=0;x<m;x++){heights[y*m+x]=relief(x,y);coldMap[y*m+x]=['snow','cold','highland'].includes(region(x,y));}
  const rivers=new Float32Array(h);
  for(let y=0;y<h;y++)rivers[y]=riverX(y/scale);
  const mirror=(k)=>{const p=k&255;return p<128?p:255-p};
  const xi=new Float32Array(w),samX=new Int32Array(w),gx=new Int32Array(w);
  for(let x=0;x<w;x++){const xx=x/scale;xi[x]=xx%1;gx[x]=xx|0;samX[x]=mirror(x);}
  const river=samples.get('river'),shore=samples.get('shore'),rock=samples.get('rock'),frost=samples.get('frost');
  const meadow=typeof groundSamples!=='undefined'?groundSamples.meadow9:null,
   woodland=typeof groundSamples!=='undefined'?groundSamples.woodland9:null,
   gravel=typeof groundSamples!=='undefined'?groundSamples.gravel9:null;
  const wrpX=new Int32Array(w);
  for(let x=0;x<w;x++)wrpX[x]=(Math.sin(x*.013)*32+Math.sin(x*.039)*14)|0;
  for(let y=0,p=0;y<h;y++){
   const wy=y/scale,iy=wy|0,f=wy%1,row=iy*m,idxY=mirror(y)*128,mid=rivers[y];
   const wrpY=(Math.sin(y*.020)*31+Math.sin(y*.005)*41)|0;
   const coastBend=Math.sin(wy*.52)*.19+Math.sin(wy*1.37)*.12;
   for(let x=0;x<w;x++,p+=4){
    const fx=xi[x],j=row+gx[x],wx=gx[x]+fx,dist=Math.abs(wx-mid),mask=dist-3,
     a=heights[j],b=heights[j+1],d=heights[j+m],e=heights[j+m+1];
    const gradX=(b-a)*(1-f)+(e-d)*f,gradY=(d-a)*(1-f)+(e-b)*fx;
    const elev=(a+(b-a)*fx)*(1-f)+(d+(e-d)*fx)*f;
    const sample=(idxY+samX[x])*4,patch=(mirror(y+wrpX[x]+256)*128+mirror(x+wrpY+256))*4,light=Math.max(.76,Math.min(1.17,1+(gradY+gradX)*1.20+elev*.025));
    let material=null,weight=0,sun=light;
    if(mask<-.12){
     material=river;weight=.56*sm(.1,.6,-mask);
     sun=.92+sm(-.02,2.4,2.8-dist)*.10;
    } else if(mask<1.05+coastBend){
     material=shore;weight=.37*sm(-.12,.24,mask)*(1-sm(.34,1.05+coastBend,mask));
    } else {
     const hill=sm(.62,1.18,elev), cold=coldMap[j];
     if(cold&&elev>.25){material=frost;weight=.48*sm(.25,1.05,elev);}
     else if(hill>.015){material=rock;weight=.46*hill;}
    }
    // Cross-warped vegetation replaces visible texture repetitions without a regular grid.
    const variation=.5+.5*Math.sin(wx*.38+wy*.19+Math.sin(wy*.25)*1.8);
    for(let k=0;k<3;k++){
     let value=data[p+k]*sun;
     if(mask>=1.05+coastBend&&meadow&&woodland&&gravel){
      const moss=woodland[patch+k],grass=meadow[patch+k],dust=gravel[patch+k];
      const blended=variation<.58?grass*(.78+variation*.31)+moss*(.22-variation*.31):grass*(1-(variation-.58)*.87)+dust*(variation-.58)*.87;
      value=(value*.68+blended*.32*sun)*(1+.05*elev);
     }
     if(material&&weight>0)value=value*(1-weight)+material[sample+k]*sun*weight;
     data[p+k]=value;
    }
   }
  }
  g.putImageData(im,0,0);
 }
 function paintFords(){
  const g=terrainCanvas.getContext('2d'),q=terrainCanvas.width/N;
  g.save();g.lineCap='round';g.lineJoin='round';
  for(const y of getFords()){
   const x=riverX(y),span=3.9,w=1.70;
   function band(x1,x2,lineWidth,color,offset=0){
    g.strokeStyle=color;g.lineWidth=lineWidth*q;
    g.beginPath();g.moveTo(x1*q,(y+offset)*q);g.lineTo(x2*q,(y+offset)*q);g.stroke();
   }
   band(x-span-2.1,x+span+2.1,1.58,'#8062328c');
   band(x-span-1.72,x+span+1.72,1.10,'#b9965e');
   g.fillStyle='#14262280';g.fillRect((x-span+.28)*q,(y-w*.65+.14)*q,span*2*q,w*1.3*q);
   g.fillStyle='#55402a';g.fillRect((x-span)*q,(y-w*.48)*q,span*2*q,w*.96*q);
   for(let i=0;i<20;i++){
    const a=x-span+i*(span*2/20)+.04,ww=span*2/20-.065;
    g.fillStyle=['#94734c','#836541','#a27e52','#765b3d','#8d6945'][i%5];
    g.fillRect(a*q,(y-w*.43)*q,ww*q,w*.86*q);
    band(a+.03,a+ww-.01,.052,'#c797604e',((i*13)%8-4)*.08);
   }
   band(x-span,x+span,.075,'#bc9968',-w*.49);
   band(x-span,x+span,.075,'#684a31',w*.49);
   g.fillStyle='#c2b49d';
   for(const p of [-1,1])for(const s of [-1,1])g.fillRect((x+p*(span-.20)-.12)*q,(y+s*(w*.46)-.13)*q,.24*q,.26*q);
  }
  g.restore();
 }
 const makeBefore=makeWorld;
 makeWorld=function(){
  makeBefore();
  // Base terrain has already incorporated regional ground assets and local tracks.
  materialDepth();paintFords();
 };
 const fogBefore=drawFog;
 drawFog=function(){
  if(fogCanvas&&editionQuality!=='light'&&editionQuality!=='low'&&typeof fogAt==='function'){
   ctx.save();
   ctx.lineWidth=Math.max(.65,z*.65);ctx.lineCap='round';
   const t=S.time,side=cv.width>=cv.height?Math.ceil(cv.width/(21*z)):Math.ceil(cv.height/(21*z)),limit=side+4;
   const c=inv(cv.width*.5,cv.height*.5),from=Math.max(1,Math.floor(c.y-limit)),to=Math.min(N-2,Math.ceil(c.y+limit));
   for(let y=from;y<to;y+=1.8){
    const mid=riverX(y);
    if(fogAt(mid,y)===0)continue;
    for(let j=0;j<3;j++){
     const offset=Math.sin(y*6.3+j*45)*2.1,x=mid+offset,yy=y+Math.sin(t*.64+j*1.2+y)*.22;
     const a=proj(x-.2,yy),b=proj(x+.36,yy+.11);
     if(a[0]<-25||a[0]>cv.width+25||a[1]<-25||a[1]>cv.height+25)continue;
     ctx.strokeStyle='rgba(217,237,201,'+(.12+.08*Math.sin(t*1.2+j*1.45+y))+')';
     ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();
    }
   }
   ctx.restore();
  }
  fogBefore();
 };
 function entry(o){
  if(o.qty!==undefined)return null;
  if(o.t==='Ev'&&o.progress!==undefined){
   const c=S.p[o.k]?.c,key={2:'yurt',8:'songhouse',9:'kominka'}[c];
   if(key)return [key,c===2?61:65];
  }
  if(o.t==='İbadethane'&&[3,4,5].includes(S.p[o.k]?.c))return ['abbey',77];
  if(o.progress===undefined&&(/Balıkçı teknesi|Ticaret gemisi/.test(o.t)||o.t==='Balıkçı'&&water(o.x,o.y)))return ['fishing',52];
  return structures[o.t];
 }
 function silhouette(im){
  if(silhouettes.has(im))return silhouettes.get(im);
  const c=document.createElement('canvas');c.width=im.width;c.height=im.height;
  const g=c.getContext('2d');g.drawImage(im,0,0);g.globalCompositeOperation='source-in';
  g.fillStyle='#192513';g.fillRect(0,0,c.width,c.height);silhouettes.set(im,c);
  return c;
 }
 function groundShadow(im,w,h,strength){
  if(!im||editionQuality==='low'||editionQuality==='light')return;
  ctx.save();
  ctx.globalAlpha*=strength;
  // Consistent soft light from north-west. The negative height maps upward objects into rightward ground shadows.
  ctx.transform(1,0,-.56,.27,4,4);
  ctx.drawImage(silhouette(im),-w*.46,-h,w*.92,h);
  ctx.restore();
 }
 const sizeBefore=spriteSize,renderBefore=renderSprite;
 const structureSize=o=>{
  const info=entry(o),im=info&&art.get('r10-'+info[0]);
  return im?[im,info[1],info[1]*im.height/im.width]:null;
 };
 spriteSize=function(o){const s=structureSize(o);return s?[s[1],s[2]]:sizeBefore(o)};
 renderSprite=function(o){
  const s=structureSize(o);
  if(!s){
   // The retained regional tree/building art also casts geometry-based ground shadows.
   if(o.t==='Odun'||o.progress===1){
    const a=typeof editionArt==='function'&&editionArt(o),texture=a?.key?editionAsset(a.key):imgs[asset(o)];
    if(texture?.complete&&texture?.naturalWidth){const [w,h]=sizeBefore(o);groundShadow(texture,w,h,.23);}
   }
   return renderBefore(o);
  }
  const [im,w,h]=s,c=Math.min(1,Math.max(0,o.progress??1));
  ctx.save();
  oval(4,3,w*.4,w*.14,'#11201c43');
  if(c>=1)groundShadow(im,w,h,.29);
  if(c<1){
   // Layout footings at first, then reveal the rendered structure from its base.
   poly([[-w*.53,0],[0,-w*.25],[w*.52,0],[0,w*.27]],'#78654b');
   poly([[-w*.38,0],[0,-w*.18],[w*.38,0],[0,w*.18]],'#a29471');
   for(let i=0;i<4;i++){
    const x=-w*.38+i*w*.22,y=(i%2?1:-1)*w*.10;
    line(x,y,x,y-Math.max(4,h*(c*.27+.10)),'#594432',2);
    line(x-.8,y,x-.8,y-Math.max(4,h*(c*.27+.10)),'#c29c68');
   }
   ctx.save();ctx.beginPath();ctx.rect(-w/2,-h*c+6,w,h*c);ctx.clip();
  }
  const spin=(o.progress===undefined&&o.dir<0)?-1:1;ctx.scale(spin,1);
  ctx.drawImage(im,-w/2,-h+6,w,h);
  if(c<1)ctx.restore();
  ctx.restore();
  flag(o,w,h);
  if(c===1&&o.t==='Demirci'&&editionQuality!=='low'&&editionQuality!=='light'){
   ctx.save();
   for(let i=0;i<4;i++){const f=(S.time*.28+i*.25)%1,dx=Math.sin(f*2.45+i)*3+8;
    ctx.fillStyle='rgba(142,148,143,'+((1-f)*.17)+')';ctx.beginPath();ctx.ellipse(dx,-h*.96-f*22,1.6+5*f,1.3+4*f,0,0,Math.PI*2);ctx.fill();}
   ctx.restore();
  }
  if(c<1){ctx.fillStyle='#15212a';ctx.fillRect(-w*.36,9,w*.72,4);ctx.fillStyle='#e5bd70';ctx.fillRect(-w*.36,9,w*.72*c,4)}
  return true;
 };
 window.render10Ready=()=>({art:art.size,samples:samples.size});
})();
