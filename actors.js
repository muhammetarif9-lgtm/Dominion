/* Original pre-rendered animation cells; Canvas draws these over WebGL terrain. */
const actors10Images=new Map();
const actorName10=(name)=>'a10-'+name;
function actorImage10(name){
 const slug=actorName10(name);
 let i=actors10Images.get(slug);
 if(!i){
  i=new Image();
  i.src=typeof BB10!=='undefined'?BB10[slug]:'assets/'+slug+'.webp';
  actors10Images.set(slug,i);
 }
 return i.complete&&i.naturalWidth?i:null;
}
for(const f of ['sow0','sow1','harvest','grain','build0','build1','fish0','fish1','bow0','bow1','bow2','bow3','blade0','blade1','blade2','blade3','run0','run1','fall0','fall1','mount0','mount1','mount2','mount3',...Array.from({length:10},(_,j)=>'civ'+j)])actorImage10(f);
function actorFrame10(o){
 if(o.qty!==undefined||o.progress!==undefined)return null;
 const role=typeof military10Stats==='function'?military10Stats(o).role:'';
 const time=S.time,cycle=(v,len)=>Math.floor((time+o.id*.04)*v)%len;
 const moving=Math.hypot((o.prevX??o.x)-o.x,(o.prevY??o.y)-o.y)>.012;
 const fighting=o.actionUntil10>=time;
 let name,w=27,h=33,flip=o.dir===-1;
 if(o.ecoTask==='sow')name='sow'+cycle(3,2);
 else if(o.ecoTask==='harvest')name=cycle(4,3)===1?'harvest':'sow1';
 else if(o.ecoCargo&&o.carry>0)name='grain';
 else if(o.t==='Köylü'||o.t==='Balıkçı'){
  const t=o.target&&(S.r.find(r=>r.id===o.target)||S.b.find(r=>r.id===o.target));
  if(t){
   if(t.t==='Av'&&!t.shot&&((o.aim||0)>0||(o.arrowUntil||0)>time)){name=o.arrowUntil>time?'bow3':o.aim>.77?'bow2':'bow1';w=38;h=35;}
   else if(t.t==='Balık'&&!moving){name='fish'+cycle(3,2);w=44;h=34;}
   else if(t.progress<1&&!moving){name='build'+cycle(5,2);h=39;}
  }
 }else if(o.t==='Özel'){name='civ'+(S.p[o.k]?.c??0);w=['cavalry','mountedRanged'].includes(role)?46:31;h=39;}
 else if(['cavalry','mountedRanged'].includes(role)){name='mount'+(moving?[1,2,3,2][cycle(8,4)]:0);w=48;h=41;}
 else if(role==='archer'){
  name=fighting?(o.projectile10?.end>time?'bow3':'bow'+(1+cycle(5,2))):'bow0';w=38;h=35;
 }else if(['infantry','spear'].includes(role)){
  if(role==='spear'&&!fighting&&!moving)return null;
  name=fighting?'blade'+(1+cycle(7,2)):moving?'run'+cycle(8,2):['guard','hold'].includes(o.order10?.kind)?'blade3':'blade0';
  w=fighting?38:30;h=38;
 }
 return name?{name,w,h,flip}:null;
}
const actors10PriorSize=spriteSize,actors10PriorArt=renderSprite;
spriteSize=function(o){
 const a=actorFrame10(o);return a&&actorImage10(a.name)?[a.w,a.h]:actors10PriorSize(o);
};
renderSprite=function(o){
 const a=actorFrame10(o),i=a&&actorImage10(a.name);
 if(!i)return actors10PriorArt(o);
 const sc=Math.min(a.w/i.naturalWidth,a.h/i.naturalHeight),w=i.naturalWidth*sc,h=i.naturalHeight*sc;
 ctx.save();oval(2,2,Math.min(16,w*.47),4,'#10161165');
 if(a.flip)ctx.scale(-1,1);
 const idle=o.prevX===o.x&&o.prevY===o.y&&!o.target;
 const breathing=idle?Math.sin(S.time*3+o.id)*.35:0;
 ctx.drawImage(i,-w/2,-h+3+breathing,w,h);ctx.restore();flag(o,w,h);return true;
};
const actor10PriorDraw=draw;
draw=function(){
 actor10PriorDraw();
 for(const item of deathMarks10){
  if(item.game!==S||item.at+3.6<S.time||fogAt(item.x,item.y)!==2)continue;
  const i=actorImage10(S.time-item.at<.35?'fall0':'fall1');if(!i)continue;
  const [x,y]=proj(item.x,item.y);if(x< -50||y< -50||x>cv.width+50||y>cv.height+50)continue;
  const sc=Math.min(40/i.naturalWidth,30/i.naturalHeight),w=i.naturalWidth*sc*z,h=i.naturalHeight*sc*z;
  ctx.save();ctx.globalAlpha=Math.min(.88,(item.at+3.6-S.time)*.7);ctx.drawImage(i,x-w/2,y-h,w,h);ctx.restore();
 }
 for(const u of S.u){
   const p=u.projectile10;if(!p||p.end<S.time||fogAt(u.x,u.y)!==2)continue;
   const t=(S.time-p.start)/(p.end-p.start);if(t<0||t>1)continue;
   const [x,y]=proj(p.x+(p.tx-p.x)*t,p.y+(p.ty-p.y)*t);
   const [x1,y1]=proj(p.tx,p.ty),[x0,y0]=proj(p.x,p.y),a=Math.atan2(y1-y0,x1-x0);
   const lift=8*z+Math.sin(t*Math.PI)*15*z;
   ctx.save();ctx.strokeStyle='#f1dab0';ctx.lineWidth=Math.max(1,z*.95);ctx.beginPath();ctx.moveTo(x-Math.cos(a)*7*z,y-lift-Math.sin(a)*7*z);ctx.lineTo(x+Math.cos(a)*3*z,y-lift+Math.sin(a)*3*z);ctx.stroke();ctx.restore();
 }
};

const civicArt10={Hastane:['hospital',71],Han:['inn',69],Meydan:['square',73],Saray:['palace',110],'Kütüphane':['library',73],'Çeşme':['fountain',42]};
const beforeCivicArt10=renderSprite,beforeCivicSize10=spriteSize;
function civicArtSpec10(o){
 const spec=o.progress!==undefined&&civicArt10[o.t],im=spec&&actorImage10(spec[0]);if(!im)return null;
 return {im,w:spec[1],h:spec[1]*im.naturalHeight/im.naturalWidth};
}
spriteSize=function(o){const s=civicArtSpec10(o);return s?[s.w,s.h]:beforeCivicSize10(o);};
renderSprite=function(o){
 const s=civicArtSpec10(o);if(!s)return beforeCivicArt10(o);
 const {im,w,h}=s;
 ctx.save();oval(5,4,w*.47,w*.16,'#15231868');
 if(o.progress<1){
  poly([[-w*.48,1],[0,-w*.24],[w*.48,1],[0,w*.23]],'#927b58');
  const visible=Math.max(.08,o.progress),srcH=im.naturalHeight*visible;
  ctx.drawImage(im,0,im.naturalHeight-srcH,im.naturalWidth,srcH,-w/2,7-h*visible,w,h*visible);
  ctx.fillStyle='#17232a';ctx.fillRect(-w*.4,9,w*.8,4);
  ctx.fillStyle='#ebc981';ctx.fillRect(-w*.4,9,w*.8*o.progress,4);
 }else ctx.drawImage(im,-w/2,-h+7,w,h);
 ctx.restore();flag(o,w,h);
 return true;
};
for(const [key] of Object.values(civicArt10))actorImage10(key);

const buildList10=$('choices');
const icons10=new MutationObserver(()=>{
 for(const btn of buildList10.querySelectorAll('button:not([data-asset10])')){
  const name=btn.textContent.split(' · ')[0],found=Object.hasOwn(costs,name)||temples.includes(name);
  if(!found)continue;
  const spec=civicArt10[name],key=spec?actorName10(spec[0]):temples.includes(name)?'mosque':buildingSprite[name]||'house';
  btn.dataset.asset10=key;const i=new Image();i.alt='';i.src=typeof BB10!=='undefined'?BB10[key]:'assets/'+key+'.webp';
  if(i.src)btn.prepend(i);
 }
});
icons10.observe(buildList10,{childList:true,subtree:false});
