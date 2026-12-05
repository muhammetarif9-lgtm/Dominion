/* Crops, livestock and renewal. Local fields do not credit the stockpile until delivery. */
const economy10Crops = {
  'Buğday': {growth:30, yield:105, rate:3.1, shade:'#dbb85c'},
  'Arpa': {growth:24, yield:88, rate:3.45, shade:'#c5a65b'}
};
const economy10Herds = {
  'Hayvan çiftliği': {animal:'İnek', price:45, max:5, period:22, feed:2, yield:9, product:'milk', meat:80, breed:80},
  'İnek çiftliği': {animal:'İnek', price:45, max:6, period:22, feed:2, yield:9, product:'milk', meat:80, breed:80},
  'Koyun çiftliği': {animal:'Koyun', price:24, max:10, period:18, feed:1, yield:4, product:'milk', meat:38, breed:62},
  'Tavuk kümesi': {animal:'Tavuk', price:12, max:14, period:13, feed:1, yield:3, product:'eggs', meat:16, breed:42},
  'Mera': {animal:'Koyun', price:24, max:8, period:24, feed:1, yield:3, product:'milk', meat:34, breed:64, grazing:true}
};
const economy10InventoryNames={milk:'Süt',eggs:'Yumurta',meat:'Et',feed:'Yem',seed:'Tohum'};
const economy10FieldLabel={fallow:'Sürülmeyi bekliyor',plough:'Toprak hazırlanıyor',growing:'Ekin büyüyor',ready:'Hasat hazır'};
for(const [t,c] of [['İnek çiftliği',100],['Koyun çiftliği',75],['Tavuk kümesi',55],['Mera',50]]) {
 costs[t]=[0,c,0,0,0];
 if(!categories.Ekonomik.includes(t))categories.Ekonomik.push(t);
 if(typeof buildingSprite!=='undefined')buildingSprite[t]=t==='Mera'?'farm':'stable';
}
const economy10BuildTime=buildTime;
buildTime=function(t){return economy10Herds[t]&&t!=='Hayvan çiftliği'?(t==='Mera'||t==='Tavuk kümesi'?16:25):economy10BuildTime(t);};
function economy10Inventory(k){
 const p=S.p[k];for(const [key,value] of Object.entries({seed:5,feed:0,milk:0,meat:0,eggs:0}))p[key]??=value;
 return p;
}
function economy10Field(b){
 if(!b.ecoField){
  const phase=b.harvest>0?'ready':b.seeded?'growing':'fallow';
  b.ecoField={phase,crop:'Buğday',remaining:phase==='ready'?b.harvest:0,
    clock:phase==='growing'?(b.crop||0):0, plough:0, route:'food'};
  b.seeded=false;b.harvest=0;b.crop=0;
 }
 return b.ecoField;
}
function economy10Herd(b){
 if(!b.ecoHerd){
  b.ecoHerd={count:b.animals||0,feed:b.feed||0,stock:{milk:b.milk||0,eggs:0,meat:0},clock:0,breed:0,grazed:0};
  b.animals=0;b.feed=0;b.milk=0;
 }
 return b.ecoHerd;
}
function economy10Message(v){const box=$('hint');if(box)box.textContent=v;}
function economy10Fertility(b){
 const banks=Math.abs(b.x-(typeof riverX==='function'?riverX(b.y):N/2));
 if(banks<=10)return 1.25;
 const r=typeof region==='function'?region(b.x,b.y):'grass';
 return r==='snow'?.64:r==='dry'?.80:r==='forest'?.95:1.08;
}
function economy10Assign(b, units){
 if(b?.t!=='Çiftlik'||b.progress<1)return false;
 let n=0;
 for(const u of units)if(u.k===b.k&&u.t==='Köylü'){
  u.ecoFarm=b.id;u.auto=false;u.ecoTask=null;u.preferred=null;delete u.depositOrder;
  if(u.carry>0){const depot=findDepot(u);if(depot){u.job=b.id;u.target=depot.id;n++;continue;}}
  u.target=b.id;u.job=null;n++;
 }
 return n>0;
}
function economy10Click(b, units){
 if(!economy10Assign(b,units))return false;
 economy10Message('Köylüler tarlaya gönderildi. Hasat depoya taşınacak.');
 return true;
}
function economy10Range(u,target,base){
 if(target?.t==='Balık'&&u.t==='Köylü')return Math.max(base,4.2);
 return base;
}
function economy10CanDeposit(u,target){
 if(target?.k!==u.k||target?.progress<1)return false;
 if(u.t==='Balıkçı')return target.t==='Liman';
 return target.t==='Merkez'||(u.kind===1&&target.t==='Oduncu kampı')||(u.kind>=2&&target.t==='Maden kampı')||(u.kind===0&&['Değirmen','Gıda deposu','Liman'].includes(target.t));
}
function economy10Deposit(u,target){
 if(!u.ecoCargo)return false;
 const p=economy10Inventory(u.k),amount=u.carry||0;
 const {product}=u.ecoCargo;
 if(product==='feed')p.feed+=amount;
 else p.r[0]+=amount;
 delete u.ecoCargo;
 return true;
}
if(!costs['Gıda deposu']){
 costs['Gıda deposu']=[0,45,0,0,0];categories.Ekonomik.push('Gıda deposu');
 if(typeof buildingSprite!=='undefined')buildingSprite['Gıda deposu']='mill';
}
const economy10FindDepot=findDepot;
findDepot=function(u){
 if(u.t==='Balıkçı'){
  let closest=null,d=Infinity;
  for(const b of S.b)if(b.t==='Liman'&&b.progress>=1&&b.k===u.k){const n=dist(u,b);if(n<d){closest=b;d=n;}}
  return closest;
 }
 const prev=economy10FindDepot(u);
 if(u.kind===0){
  let nearest=prev,d=prev?dist(u,prev):Infinity;
  for(const b of S.b)if(b.t==='Gıda deposu'&&b.progress>=1&&b.k===u.k){const n=dist(u,b);if(n<d){nearest=b;d=n;}}
  return nearest;
 }
 return prev;
};
function economy10FieldTick(b,f,dt){
 const fertility=economy10Fertility(b), spec=economy10Crops[f.crop]||economy10Crops.Buğday;
 if(f.phase==='growing'&&(f.clock+=dt*fertility)>=spec.growth){
  f.phase='ready';f.remaining=Math.floor(spec.yield*fertility*(typeof military10Farm==='function'?military10Farm(b.k):1));f.clock=0;f.flush=false;
  if(b.k===0)economy10Message(f.crop+' hasadı hazır.');
 }
}
function economy10HerdTick(b,rule,dt){
 const h=economy10Herd(b);
 if(!h.count)return;
 const need=Math.max(1,Math.ceil(h.count*rule.feed)), grazing=rule.grazing&&economy10Fertility(b)>=.95;
 h.clock+=dt;
 if(h.clock<rule.period)return;
 h.clock=0;
 if(grazing&&h.grazed<2){h.grazed++;}
 else if(h.feed>=need){h.feed-=need;h.grazed=0;}
 else {if(b.k===0&&!h.warned){economy10Message(rule.animal+' için yem gerekiyor. Üretim durdu.');h.warned=true;}return;}
 h.warned=false;
 h.stock[rule.product]=Math.min(200,h.stock[rule.product]+h.count*rule.yield);
 h.breed+=rule.period;
 if(h.count>=2&&h.count<rule.max&&h.breed>=rule.breed){h.breed=0;h.count++;}
}
function economy10Worker(u,b,dt){
 if(u.target!==b.id||b.progress<1||dist(u,b)>1.41){u.ecoTask=null;return;}
 const f=economy10Field(b),p=economy10Inventory(b.k),spec=economy10Crops[f.crop]||economy10Crops.Buğday;
 if(f.phase==='fallow'||f.phase==='plough'){
  u.ecoTask='sow';f.phase='plough';f.plough=Math.min(6,(f.plough||0)+dt);
  if(f.plough>=6&&p.seed>0){
   p.seed--;f.phase='growing';f.clock=0;f.plough=0;f.warned=false;
  }else if(f.plough>=6&&!f.warned&&b.k===0){f.warned=true;economy10Message('Tarlada tohum bitti. Tarlaya dokunup tohum al.');}
  return;
 }
 if(f.phase!=='ready'){u.ecoTask=null;return;}u.ecoTask='harvest';
 // Close out an already-full load before attempting another gather tick.
 if(u.carry>0&&!u.ecoCargo){
  const d=findDepot(u);if(d){u.target=d.id;u.job=b.id;}
  return;
 }
 const amount=Math.min(f.remaining,Math.max(0,35-(u.carry||0)),spec.rate*dt);
 if(amount>0){u.carry=(u.carry||0)+amount;u.kind=0;u.ecoCargo??={product:f.route};f.remaining-=amount;}
 if(f.remaining<.001){
  f.remaining=0;f.phase='fallow';f.plough=0;f.clock=0;
  p.seed++; // Seed recovered from a mature crop, not a duplicate food payment.
  f.flush=true;
 }
 if(u.carry>0&&(u.carry>=34.999||f.flush)){
  const d=findDepot(u);if(d){u.target=d.id;u.job=b.id;}
 }
}
const economy10BaseMenu=buildingMenu;
buildingMenu=function(b){
 if(b.progress<1||b.k!==0||b.t!=='Çiftlik'&&!economy10Herds[b.t])return economy10BaseMenu(b);
 if(b.t==='Çiftlik'){
  const f=economy10Field(b),p=economy10Inventory(0);
  const change=(name)=>{if(f.phase==='fallow'||f.phase==='plough'){f.crop=name;economy10Message(name+' ekilecek.');}else economy10Message('Yeni ürün seçmek için bu hasadı bitir.');};
  const opts=['İşçi ata','Buğday seç','Arpa seç',f.route==='food'?'Ürünü yeme ayır':'Ürünü gıdaya ayır','5 tohum al · 10 altın'];
  choices(opts,v=>{
   if(v===opts[0]){
    const selected=S.u.filter(u=>u.k===0&&u.t==='Köylü'&&sel.includes(u.id));
    const nearest=S.u.filter(u=>u.k===0&&u.t==='Köylü').sort((a,c)=>dist(b,a)-dist(b,c))[0];
    if(!economy10Click(b,selected.length?selected:nearest?[nearest]:[]))economy10Message('Tarla için köylü gerekli.');
   }else if(v===opts[1])change('Buğday');
   else if(v===opts[2])change('Arpa');
   else if(v===opts[3]){f.route=f.route==='food'?'feed':'food';economy10Message(f.route==='feed'?'Sonraki yük yem deposuna gidiyor.':'Sonraki yük gıda deposuna gidiyor.');}
   else if(v===opts[4]){
    if(p.r[3]>=10){p.r[3]-=10;p.seed+=5;economy10Message('5 tohum alındı.');}
    else economy10Message('10 altın gerekli.');
   }
   buildingMenu(b);
  });
  if(!f.menuPrimed){f.menuPrimed=true;economy10Message(f.crop+' · '+economy10FieldLabel[f.phase]+(f.remaining>0?' · '+Math.ceil(f.remaining)+' ürün':''));}
  return;
 }
 const p=economy10Inventory(0),h=economy10Herd(b),r=economy10Herds[b.t];
 const name=economy10InventoryNames[r.product],opts=[r.animal+' al · '+r.price+' altın','Yem yükle · 10 yem',name+' al','Et üret','Eti al','Süt/et/yumurtayı gıdaya çevir'];
 choices(opts,v=>{
  if(v===opts[0]&&p.r[3]>=r.price&&h.count<r.max){p.r[3]-=r.price;h.count++;}
  else if(v===opts[1]&&p.feed>=10){p.feed-=10;h.feed+=10;}
  else if(v===opts[2]&&h.stock[r.product]){p[r.product]+=h.stock[r.product];h.stock[r.product]=0;}
  else if(v===opts[3]&&h.count){h.count--;h.stock.meat+=r.meat;}
  else if(v===opts[4]&&h.stock.meat){p.meat+=h.stock.meat;h.stock.meat=0;}
  else if(v===opts[5]&&p.milk+p.meat+p.eggs>0){p.r[0]+=p.milk+p.meat+p.eggs;p.milk=p.meat=p.eggs=0;}
  else {economy10Message('Yeterli kaynak, hayvan veya ürün yok.');return;}
  economy10Message(r.animal+' '+h.count+'/'+r.max+' · Çiftlikte yem '+h.feed+' · '+name+' '+h.stock[r.product]+' · Et '+h.stock.meat);
  buildingMenu(b);
 });
};

function economy10SelectRenewal(r, radiusNear, radiusFar, spacing){
 const heading=(r.id*.76+Math.floor(S.time/37))%(2*Math.PI);
 for(let i=0;i<16;i++){
  const a=heading+i*2.39996,d=radiusNear+(radiusFar-radiusNear)*i/15,p={x:r.x+Math.cos(a)*d,y:r.y+Math.sin(a)*d};
  if(p.x<3||p.x>N-3||p.y<3||p.y>N-3||water(p.x,p.y)||S.b.some(b=>dist(b,p)<3.2)||S.r.some(b=>b.id!==r.id&&b.qty>0&&dist(b,p)<spacing))continue;
  return p;
 }
 return null;
}
function economy10Renewal(dt){
 for(const r of S.r){
  if(r.t==='Av'){
   if(r.qty<=0){r.ecoAnimalDepleted=true;continue;}
   if(r.ecoAnimalDepleted){
    const near=economy10SelectRenewal(r,2.7,7.5,1.9);
    if(near){r.x=near.x;r.y=near.y;}
    r.ecoAnimalX=r.x;r.ecoAnimalY=r.y;r.ecoAnimalHP=55;
    r.ecoAnimalDepleted=false;
   }
   r.ecoAnimalHP??=r.shot?0:55;
   if(r.shotAt&&S.time+dt+1e-8>=r.shotAt){
    r.ecoAnimalHP=Math.max(0,r.ecoAnimalHP-30);
    if(r.ecoAnimalHP===0)r.shot=1;
    r.shotAt=null;
   }
   if(r.qty>0&&!r.shot&&!r.shotAt){
    r.ecoAnimalX??=r.x;r.ecoAnimalY??=r.y;
    let phase=S.time*.26+r.id*2.39996;
    if(Math.sin(phase*.41)>.10){
     let nx=r.ecoAnimalX+Math.cos(phase)*1.25,ny=r.ecoAnimalY+Math.sin(phase)*1.25;
     if(!water(nx,ny)&&!S.b.some(b=>dist(b,{x:nx,y:ny})<2)){
      const f=Math.min(1,.57*dt);r.x+=(nx-r.x)*f;r.y+=(ny-r.y)*f;
     }
    }
   }
  }
  if(r.t!=='Odun'||r.qty>0)continue;
  r.ecoSpentAt??=r.deadAt??S.time;
  r.deadAt=S.time; // Prevent baseline instant renewal at the old coordinate.
  if(r.ecoSeedlingSince==null){
   if(S.time-r.ecoSpentAt<350||S.time-(r.ecoTriedAt??0)<8)continue;
   r.ecoTriedAt=S.time;
   const p=economy10SelectRenewal(r,2.7,6.5,1.7);
   if(p){r.x=p.x;r.y=p.y;r.ecoSeedlingSince=Math.max(.001,S.time);r.ecoSeedlingScale=.16;}
  }else if(S.b.some(b=>dist(b,r)<2.9)){
   delete r.ecoSeedlingSince;delete r.ecoSeedlingScale;
  }else{
   const growth=(S.time-r.ecoSeedlingSince)/78;
   r.ecoSeedlingScale=.16+growth*.79;
   if(growth>=1){r.qty=r.max;r.deadAt=null;delete r.ecoSeedlingSince;delete r.ecoSeedlingScale;delete r.ecoSpentAt;delete r.ecoTriedAt;}
  }
 }
}
let economy10At=0,economy10PriorState=null;
function economy10After(dt){
 if(S!==economy10PriorState){economy10PriorState=S;economy10At=0;}
 if(S.time<economy10At)return;
 economy10At=S.time+.9;
 const nodeById=new Map(S.r.map(r=>[r.id,r]));
 const buildingById=new Map(S.b.map(b=>[b.id,b]));
 for(const u of S.u){
  if(u.t!=='Köylü'&&u.t!=='Balıkçı')continue;
  if(u.ecoFarm!=null&&u.target!==u.ecoFarm&&u.job!==u.ecoFarm){delete u.ecoFarm;u.ecoTask=null;}
  if(!u.auto||!u.preferred||u.carry>0)continue;
  const resource=nodeById.get(u.target);
  if(resource?.qty>0||buildingById.has(u.target))continue;
  const nearby=S.r.some(r=>r.t===u.preferred&&r.qty>0&&dist(r,u)<30);
  if(nearby)continue;
  if(u.k!==0){u.preferred=null;u.target=null;continue;}
  const type=u.preferred;
  u.auto=false;u.preferred=null;u.target=null;u.tx=u.x;u.ty=u.y;
  economy10Message(type+' kaynağı kalmadı. Köylü yeni emir bekliyor.');
 }
 for(let k=1;k<S.p.length;k++){
  const b=S.b.find(b=>b.k===k&&b.t==='Çiftlik'&&b.progress>=1);
  if(!b||S.u.some(u=>u.k===k&&u.ecoFarm===b.id))continue;
  const u=S.u.filter(u=>u.k===k&&u.t==='Köylü'&&(!u.target||u.auto)&&!u.carry).sort((a,c)=>dist(a,b)-dist(c,b))[0];
  if(u)economy10Assign(b,[u]);
 }
}
const economy10Step=step;
step=function(dt){
 economy10Renewal(dt);
 const workers=S.u.filter(u=>u.ecoFarm!=null),bById=new Map(S.b.map(b=>[b.id,b]));
 for(const b of S.b)if(b.progress>=1){
  if(b.t==='Çiftlik')economy10FieldTick(b,economy10Field(b),dt);
  else if(economy10Herds[b.t])economy10HerdTick(b,economy10Herds[b.t],dt);
 }
 for(const u of workers){
  const b=bById.get(u.ecoFarm);
  if(!b){delete u.ecoFarm;continue;}
  const f=economy10Field(b);
  if(f.flush&&u.target===b.id&&u.ecoCargo&&u.carry>0){const d=findDepot(u);if(d){u.target=d.id;u.job=b.id;continue;}}
  economy10Worker(u,b,dt);
 }
 economy10Step(dt);
 economy10After(dt);
};
const economy10OldStop=$('stop').onclick;
$('stop').onclick=function(){
 for(const u of S.u)if(u.k===0&&sel.includes(u.id)&&u.ecoFarm!=null){delete u.ecoFarm;u.ecoTask=null;u.job=null;}
 economy10OldStop?.();
};
const economy10OldRender=renderSprite;
renderSprite=function(o){
 if(o.qty===0&&o.ecoSeedlingSince){
  const savedQty=o.qty;ctx.save();ctx.scale(o.ecoSeedlingScale,o.ecoSeedlingScale);
  o.qty=.1;try{return economy10OldRender(o);}finally{o.qty=savedQty;ctx.restore();}
 }
 if(o.t==='Çiftlik'&&o.progress>=1){
  const f=economy10Field(o),h=imgs?.farm;
  ctx.save();
  poly([[-29,2],[0,-14],[29,2],[0,17]],'#62442e');
  if(h?.complete&&h.naturalWidth){
   ctx.beginPath();ctx.moveTo(-29,2);ctx.lineTo(0,-14);ctx.lineTo(29,2);ctx.lineTo(0,17);ctx.closePath();ctx.clip();
   ctx.globalAlpha=.64;ctx.drawImage(h,-32,-22,64,43);ctx.globalAlpha=1;
  }
  const grow=f.phase==='growing'?Math.max(.10,Math.min(.98,f.clock/(economy10Crops[f.crop]?.growth||30))):f.phase==='ready'?1:0;
  for(let row=0;row<7;row++){
   const ax=-26+4.5*row, ay=1-2.3*row, bx=ax+26,by=ay+13;
   line(ax,ay,bx,by,f.phase==='fallow'?'#9a6a44a1':'#8b5f3cd9',.9);
   if(grow>0)for(let col=0;col<8;col++){
    const i=col/8,x=ax+(bx-ax)*i,y=ay+(by-ay)*i,h=2+grow*3;
    line(x,y,x+.25,y-h,f.phase==='ready'?(economy10Crops[f.crop]?.shade||'#d5ac59'):'#90ac58',1);
    line(x,y-h/3,x-1.5,y-h*.82,f.phase==='ready'?'#c1954c':'#658747',.6);
   }
  }
  ctx.restore();
  return true;
 }
 const result=economy10OldRender(o);
 if(o.progress>=1&&economy10Herds[o.t]){
  const h=economy10Herd(o),r=economy10Herds[o.t],sp=typeof editionAsset==='function'&&editionAsset(r.animal==='İnek'?'cow9':r.animal==='Koyun'?'sheep9':'hen10');
  if(sp)for(let i=0;i<Math.min(h.count,5);i++){
   const x=-23+i*11,y=11+Math.sin(i*7.5+S.time*.9)*3,w=r.animal==='İnek'?16:r.animal==='Koyun'?13:7,ht=w*sp.height/sp.width;
   ctx.drawImage(sp,x-w/2,y-ht,w,ht);
  }
 }
 return result;
};

if(typeof relocateLode==='function'){
 const economy10Relocation=relocateLode;
 relocateLode=function(r){
  if(typeof region!=='function')return economy10Relocation(r);
  if(S.time<(r.ecoOreRetry||0))return false;
  const suitable=r.t==='Altın'?['dry']:r.t==='Demir'?['snow']:['dry','snow'];
  const heading=(r.id*2.39996+Math.floor(S.time/17))%(2*Math.PI);
  for(let i=0;i<52;i++){
   const a=heading+i*2.39996,d=6+i*.51,x=r.x+Math.cos(a)*d,y=r.y+Math.sin(a)*d,p={x,y};
   if(x<4||x>=N-4||y<4||y>=N-4||!suitable.includes(region(x,y))||water(x,y)||S.b.some(b=>dist(b,p)<4.5)||S.r.some(b=>b.id!==r.id&&b.qty>0&&dist(b,p)<3.3))continue;
   r.x=x;r.y=y;delete r.ecoOreRetry;
   return true;
  }
  r.ecoOreRetry=S.time+17;
  return false;
 };
}
