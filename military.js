/* DOMINION military balance and faction bonuses. Pure helpers intentionally use serializable game state. */
const military10Roles={
 'Köylü':{role:'worker',hp:45,armor:0,range:1.4,speed:2,damage:0},
 'Balıkçı':{role:'worker',hp:50,armor:0,range:1.55,speed:2.6,damage:0,naval:true},
 'Piyade':{role:'infantry',hp:90,armor:2,range:1.4,speed:2.5,damage:15},
 'Mızraklı':{role:'spear',hp:83,armor:1,range:1.75,speed:2.32,damage:13},
 'Ağır piyade':{role:'infantry',hp:135,armor:6,range:1.43,speed:1.98,damage:20},
 'Okçu':{role:'archer',hp:63,armor:0,range:5.8,speed:2.32,damage:12},
 'Arbaletçi':{role:'archer',hp:75,armor:1,range:6.35,speed:1.95,damage:15,penetration:.7},
 'Süvari':{role:'cavalry',hp:105,armor:2,range:1.43,speed:3.5,damage:16},
 'Ağır süvari':{role:'cavalry',hp:162,armor:6,range:1.5,speed:2.9,damage:23},
 'Atlı okçu':{role:'mountedRanged',hp:90,armor:1,range:4.8,speed:3.45,damage:13},
 'Mancınık':{role:'siege',hp:110,armor:2,range:8.5,speed:1.05,damage:21},
 'Koçbaşı':{role:'siege',hp:200,armor:5,range:1.8,speed:.85,damage:24},
 'Topçu':{role:'siege',hp:130,armor:2,range:9.1,speed:.9,damage:34},
 'Savaş gemisi':{role:'naval',hp:175,armor:2,range:6.2,speed:2.9,damage:20,naval:true},
 'Şifacı':{role:'healer',hp:65,armor:0,range:1.75,speed:2.05,damage:0},
 'Ticaret kervanı':{role:'logistics',hp:65,armor:0,range:1.5,speed:2.3,damage:0},
 'Ticaret gemisi':{role:'logistics',hp:100,armor:1,range:1.7,speed:2.9,damage:0,naval:true}
};
const military10Units={
 'Ağır piyade':{req:'Kışla',age:2,cost:[95,0,0,40,10],time:15},
 'Arbaletçi':{req:'Okçuluk merkezi',age:3,cost:[55,35,0,35,0],time:15},
 'Ağır süvari':{req:'Ahır',age:3,cost:[115,0,0,65,25],time:17},
 'Atlı okçu':{req:'Ahır',age:3,cost:[80,25,0,45,5],time:16},
 'Koçbaşı':{req:'Kuşatma atölyesi',age:3,cost:[0,120,20,30,10],time:20},
 'Topçu':{req:'Kuşatma atölyesi',age:4,cost:[0,130,0,110,60],time:26},
 'Savaş gemisi':{req:'Askerî liman',age:3,cost:[0,155,0,50,20],time:22}
};
const military10Tech=[
 {id:'axe',name:'Çelik Balta',desc:'Odun toplama hızı +%18.',age:2,cost:[65,35,0,20,0],building:'Oduncu kampı'},
 {id:'mine',name:'Derin Madencilik',desc:'Taş, altın ve demir toplama hızı +%18.',age:2,cost:[50,30,0,45,0],building:'Maden kampı'},
 {id:'farm',name:'Ekim Nöbeti',desc:'Tarlada ürün verimi +%20.',age:2,cost:[70,25,0,0,0],building:'Değirmen'},
 {id:'stock',name:'Damızlık Seçimi',desc:'Hayvancılık verimi +%20.',age:2,cost:[60,40,0,0,0],building:'Hayvan çiftliği'},
 {id:'market',name:'Tartı ve Ölçü',desc:'Kervan ve ticaret gemisi teslimat getirisi +%25.',age:3,cost:[70,50,0,50,0],building:'Pazar'},
 {id:'weapons',name:'Dövme Çelik',desc:'Kara birlikleri saldırısı +%16.',age:2,cost:[85,0,0,70,20],building:'Demirci'},
 {id:'armor',name:'Katmanlı Zırh',desc:'Askerî birlikler +2 zırh kazanır.',age:3,cost:[90,0,0,65,30],building:'Demirci'},
 {id:'horse',name:'Nallama',desc:'Süvari ve atlı okçu hareketi +%12.',age:2,cost:[70,0,0,50,15],building:'Ahır'},
 {id:'siege',name:'Denge Ağırlıkları',desc:'Kuşatma birliklerinin saldırısı +%20.',age:3,cost:[0,120,30,70,20],building:'Kuşatma atölyesi'},
 {id:'defense',name:'Tahkimat',desc:'Kule ve kale saldırısı +%22.',age:3,cost:[0,60,85,50,0],building:'Üniversite'},
 {id:'tradition',name:'Yerel Savaş Geleneği',desc:'Medeniyete özel birlik +%20 saldırı ve +1 zırh.',age:4,cost:[130,0,0,100,50],building:'Kale'}
];
function military10Profile(p){const id=typeof p==='number'?p:p?.c;return military10Civs[id]||military10Civs[0];}
function military10Player(k){return (typeof S!=='undefined'&&S?.p?.[k])||null;}
function military10Has(k,id){return !!military10Player(k)?.tech10?.[id];}
function military10IsMounted(role){return role==='cavalry'||role==='mountedRanged';}
function military10UnitName(o){return o?.variant|| (o?.t==='Özel'?military10Profile(military10Player(o.k)).unique:o?.t)||'';}
function military10Stats(o){
 if(!o)return military10Roles.Piyade;
 if(o.progress!==undefined)return {role:'building',hp:o.max||350,armor:o.t==='Sur'?7:o.t==='Şehir kapısı'?6:o.t==='Kale'?5:2,range:['Kale','Kule'].includes(o.t)?7:0,speed:0,damage:['Kale','Kule'].includes(o.t)?14:0};
 const p=military10Player(o.k), f=military10Profile(p), raw=o.t==='Özel'?f.elite:military10Roles[o.t]||military10Roles.Piyade;
 const a={...raw};
 const roleBonus=f.role?.[a.role]||(a.role==='mountedRanged'?f.role?.cavalry:null);
 for(const [key,val] of Object.entries(roleBonus||{}))a[key]+=val;
 if(o.initialMounted)for(const [key,val] of Object.entries(f.mount||{}))a[key]+=val;
 if((a.role==='spear'||a.role==='infantry')&&f===military10Civs[9]&&a.role==='spear')a.damage*=1.1;
 if(a.role!=='worker'&&a.role!=='healer'&&a.role!=='logistics'){
   if(military10Has(o.k,'weapons')&&a.role!=='naval')a.damage*=1.16;
   if(military10Has(o.k,'armor'))a.armor+=2;
   if(military10Has(o.k,'horse')&&military10IsMounted(a.role))a.speed*=1.12;
   if(military10Has(o.k,'siege')&&a.role==='siege')a.damage*=1.20;
   if(military10Has(o.k,'tradition')&&o.t==='Özel'){a.damage*=1.2;a.armor++;}
 }
 if(o.t==='Özel'&&f===military10Civs[0])a.damage*=1.15;
 a.armor=Math.max(0,a.armor);
 return a;
}
function military10Damage(attacker,target){
 const a=military10Stats(attacker), b=military10Stats(target);
 if(!a.damage)return 0;
 let attack=a.damage;
 if(a.role==='spear'&&military10IsMounted(b.role))attack*=2.05;
 if(a.role==='siege')attack*=b.role==='building'?(attacker.t==='Koçbaşı'?3.2:2.4):(attacker.t==='Koçbaşı'?.10:.56);
 if(a.role==='archer'&&b.role==='building')attack*=.48;
 if(a.role==='cavalry'&&b.role==='archer')attack*=1.23;
 if(a.role==='building'&&military10Has(attacker.k,'defense'))attack*=1.22;
 const armor=b.armor*(1-(a.penetration||0));
 return Math.max(1,(attack-armor)*(1+Math.min(5,military10Player(attacker.k)?.tech||0)*.12));
}
function military10Start(o,initial=false){
 if(!o)return o;
 if(o.t==='Süvari'&&initial){o.initialMounted=true;o.variant=military10Profile(military10Player(o.k)).mounted;}
 if(o.t==='Özel')o.variant=military10Profile(military10Player(o.k)).unique;
 if(o.progress!==undefined)return o;
 const st=military10Stats(o),h=st.hp;if(o._military10Version!==h){
  const ratio=o.max>0?Math.max(0,Math.min(1,(o.hp??o.max)/o.max)):1;o.max=h;o.hp=h*ratio;o._military10Version=h;
  if(st.naval&&typeof water==='function'&&!water(o.x,o.y)&&typeof riverX==='function'){o.y=Math.max(2,Math.min(N-3,o.y));o.x=riverX(o.y);o.tx=o.x;o.ty=o.y;}
 }
 return o;
}
function military10Gather(u,resource){
 const t=typeof resource==='string'?resource:resource?.t;
 let m=military10Profile(military10Player(u.k)).gather?.[t]||1;
 if(t==='Odun'&&military10Has(u.k,'axe'))m*=1.18;
 if(['Taş','Altın','Demir'].includes(t)&&military10Has(u.k,'mine'))m*=1.18;
 return m;
}
function military10Build(u){return military10Profile(military10Player(u.k)).build||1;}
function military10Farm(k){return (military10Profile(military10Player(k)).farm||1)*(military10Has(k,'farm')?1.2:1);}
function military10Livestock(k){return military10Has(k,'stock')?1.2:1;}
function military10Trade(k){return military10Has(k,'market')?1.25:1;}
function military10ResearchCost(k,id){
 const tech=military10Tech.find(t=>t.id===id);if(!tech)return [];
 return tech.cost.map(v=>Math.ceil(v*(military10Profile(military10Player(k)).research||1)));
}
function military10CanResearch(k,id){
 const p=military10Player(k),tech=military10Tech.find(t=>t.id===id);
 if(!p||!tech||tech.civ!==undefined&&tech.civ!==p.c)return {ok:false,reason:'Araştırma bu medeniyet için mevcut değil.'};
 if(military10Has(k,id))return {ok:false,reason:'Tamamlandı'};
 if(p.age<tech.age)return {ok:false,reason:'Gerekli çağ: '+tech.age};
 if(!S.b.some(b=>b.k===k&&b.t===tech.building&&b.progress>=1))return {ok:false,reason:'Gerekli bina: '+tech.building};
 if(military10ResearchCost(k,id).some((v,i)=>v>p.r[i]))return {ok:false,reason:'Kaynaklar yetersiz'};
 return {ok:true,reason:'Araştırılabilir'};
}
function military10Research(k,id){
 const action=military10CanResearch(k,id);if(!action.ok)return action;
 if(!pay(k,military10ResearchCost(k,id)))return {ok:false,reason:'Kaynaklar yetersiz'};
 const p=military10Player(k);(p.tech10??={})[id]=true;return {ok:true,reason:'Araştırma tamamlandı'};
}
function military10Training(k,t){
 const p=military10Player(k);
 const f=military10Profile(p),def=military10Units[t];
 const role=military10Stats({t,k}).role,klass=military10IsMounted(role)?'cavalry':role;
 const cost=(def?.cost||types[t]||[]).slice();if(f.cost?.[klass])cost[0]=Math.ceil(cost[0]*f.cost[klass]);
 return {cost,age:def?.age||({Özel:3,Süvari:2,Mancınık:3,Okçu:2}[t]||1),building:def?.req||req[t],time:((def?.time||({Köylü:8,Süvari:14,Özel:17,Mancınık:20}[t]||12))*(f.train?.[klass]||1))};
}
for(const [t,def] of Object.entries(military10Units)){types[t]=def.cost.slice();req[t]=def.req;}
train=function(t,k=0){
 const p=military10Player(k),info=military10Training(k,t);if(!p||p.age<info.age||!info.building||!info.cost.length)return false;
 const producers=S.b.filter(b=>b.k===k&&b.t===info.building&&b.progress>=1);
 const b=(k===0&&typeof selectedProducer!=='undefined'?producers.find(b=>b.id===selectedProducer):null)||producers.sort((x,y)=>(x.queue?.length||0)-(y.queue?.length||0))[0];
 if(!b||pop(k)+S.b.filter(b=>b.k===k).reduce((n,b)=>n+(b.queue?.length||0),0)>=Math.min(S.popLimit||S.populationLimit||100,cap(k))||!pay(k,info.cost))return false;
 (b.queue??=[]).push({t,left:info.time,total:info.time});return true;
};
const military10OldBuilding=building;
building=function(t,x,y,k){
 const b=military10OldBuilding(t,x,y,k), f=military10Profile(military10Player(k));
 const scale=f.structure||1;if(scale!==1){b.max=Math.ceil(b.max*scale);b.hp=Math.ceil(b.hp*scale);}return b;
};

/* Active diplomacy and trade. Gold is acquired only after completing a round trip. */
Object.assign(costs,{'Askerî liman':[0,170,45,0,0],'Şehir kapısı':[0,30,55,0,0],'Ticaret merkezi':[0,120,35,0,0]});
Object.assign(ages,{'Askerî liman':3,'Şehir kapısı':2,'Ticaret merkezi':2});
for(const [cat,t] of [['Askerî','Askerî liman'],['Askerî','Şehir kapısı'],['Ekonomik','Ticaret merkezi']])if(!categories[cat].includes(t))categories[cat].push(t);
Object.assign(military10Units,{
 'Ticaret kervanı':{req:'Pazar',age:1,cost:[25,65,0,10,0],time:15},
 'Ticaret gemisi':{req:'Liman',age:2,cost:[0,95,0,25,0],time:19}
});
for(const t of ['Ticaret kervanı','Ticaret gemisi']){types[t]=military10Units[t].cost.slice();req[t]=military10Units[t].req;}
const military10BaseBuildTime=buildTime;
buildTime=function(t){return ({'Askerî liman':50,'Şehir kapısı':36,'Ticaret merkezi':35})[t]||military10BaseBuildTime(t);};
function military10TreatyKey(a,b){return Math.min(a,b)+':'+Math.max(a,b);}
function military10Treaty(a,b){
 const current=S?.diplomacy10?.[military10TreatyKey(a,b)]||{};
 return {relation:S?.rel?.[a]?.[b]||'Savaş',trade:current.trade===true,until:current.until||0};
}
const military10HostileBase=hostile;
hostile=function(a,b){return military10HostileBase(a,b)&&military10Treaty(a,b).until<=S.time;};
function military10Diplomacy(a,b,action,{resource=0,amount=25,seconds=180}={}){
 const p=military10Player(a),q=military10Player(b);
 if(!p||!q||a===b||p.alive===false||q.alive===false||!S.rel?.[a]||!S.rel?.[b])return {ok:false,reason:'Geçerli bir medeniyet seç.'};
 const key=military10TreatyKey(a,b), t=military10Treaty(a,b);
 const upd=(patch)=>{const all=S.diplomacy10??={};all[key]={...all[key],...patch};};
 const relation=r=>{S.rel[a][b]=S.rel[b][a]=r;};
 if(action==='war'){relation('Savaş');upd({trade:false});return {ok:true,reason:t.until>S.time?'Savaş ilanı kaydedildi; geçici ateşkes bitene kadar saldırı yok.':'Savaş ilan edildi.'};}
 if(action==='peace'){relation('Barış');return {ok:true,reason:'Barış yürürlükte.'};}
 if(action==='alliance'){relation('İttifak');return {ok:true,reason:'İttifak kuruldu.'};}
 if(action==='trade'){
  if(t.relation==='Savaş')return {ok:false,reason:'Ticaret için önce barış veya ittifak gerekiyor.'};
  upd({trade:!t.trade});return {ok:true,reason:t.trade?'Ticaret anlaşması sona erdi.':'Ticaret anlaşması yürürlükte.'};
 }
 if(action==='truce'){
  const s=Math.min(600,Math.max(30,Number(seconds)||180));upd({until:Math.max(t.until,S.time+s)});
  return {ok:true,reason:Math.round(s/60*10)/10+' dakika geçici ateşkes başladı.'};
 }
 if(action==='send'){
  const r=Number(resource), n=Math.floor(Number(amount));
  if(!Number.isInteger(r)||r<0||r>4||!Number.isFinite(n)||n<=0||n>p.r[r])return {ok:false,reason:'Gönderilecek miktar veya kaynak uygun değil.'};
  p.r[r]-=n;q.r[r]+=n;return {ok:true,reason:n.toLocaleString('tr-TR')+' kaynak gönderildi.'};
 }
 return {ok:false,reason:'Diplomasi emri bulunamadı.'};
}
function military10RouteAnchor(b,naval){
 if(naval){let y=Math.max(2,Math.min(N-3,b.y));return{x:riverX(y),y};}
 // Outside the building footprint, on the side from which units train.
 return {x:b.x+1.9,y:b.y+1.9};
}
function military10Buildings(k,naval){
 return S.b.filter(b=>b.k===k&&b.progress>=1&&(naval?b.t==='Liman':['Pazar','Ticaret merkezi'].includes(b.t)));
}
function military10UpdateTrader(u){
 const naval=u.t==='Ticaret gemisi';
 const own=military10Buildings(u.k,naval);
 const stopRoute=()=>{if(u.trade10){u.tx=u.x;u.ty=u.y;u.target=null;}u.trade10=null;};
 if(!own.length){stopRoute();return;}
 let route=u.trade10, entry=route&&own.find(x=>x.id===route.home);
 let partner=route&&S.b.find(b=>b.id===route.remote&&b.progress>=1);
 if(!entry||!partner||!military10Treaty(u.k,partner.k).trade||military10Treaty(u.k,partner.k).relation==='Savaş'){
  entry=own.slice().sort((a,b)=>dist(a,u)-dist(b,u))[0]; partner=null;
  for(let k=0;k<S.p.length;k++){
   if(k===u.k||!military10Treaty(u.k,k).trade||military10Treaty(u.k,k).relation==='Savaş')continue;
   for(const b of military10Buildings(k,naval))if(dist(b,entry)>8&&(!partner||dist(b,entry)>dist(partner,entry)))partner=b;
  }
  if(!partner){stopRoute();return;}
  route=u.trade10={home:entry.id,remote:partner.id,returning:false};
 }
 u.target=null;u.auto=false;
 const arrival=military10RouteAnchor(route.returning?entry:partner,naval);
 if(dist(u,arrival)<1.1){
  if(route.returning){
    const value=Math.trunc(Math.min(130,6+dist(entry,partner)*.42)*military10Trade(u.k));S.p[u.k].r[3]+=value;u.tradeGold=value;route.returning=false;
  }else route.returning=true;
 }
 const goal=military10RouteAnchor(route.returning?entry:partner,naval);u.tx=goal.x;u.ty=goal.y;
}
function military10Tick(){
 if(!S||!S.p)return;
 for(const u of S.u)if(u.t==='Ticaret kervanı'||u.t==='Ticaret gemisi')military10UpdateTrader(u);
 if(S.time<(S.nextDip10||75))return;
 S.nextDip10=S.time+40;
 for(let i=1;i<S.p.length;i++){
   const p=S.p[i];
   const tech=military10TechFor(i).find(t=>military10CanResearch(i,t.id).ok);
   if(tech&&(S.diff>0||Math.floor(S.time/40)%2===0))military10Research(i,tech.id);
   for(let j=i+1;j<S.p.length;j++){
    let seed=(i*19+j*13+Math.floor(S.time/40))%11;
    if(seed===1)military10Diplomacy(i,j,'peace');
    if(seed===2&&military10Treaty(i,j).relation==='Barış')military10Diplomacy(i,j,'alliance');
    if(seed===5&&military10Treaty(i,j).relation!=='Savaş'&&!military10Treaty(i,j).trade)military10Diplomacy(i,j,'trade');
    if(seed===9&&S.time>=S.peace)military10Diplomacy(i,j,'war');
   }
   if(!S.u.some(u=>u.k===i&&u.t==='Ticaret kervanı')&&S.p.some((_,k)=>k!==i&&military10Treaty(i,k).trade))train('Ticaret kervanı',i);
 }
}
const military10StepBase=step;
step=function(dt){military10Tick();return military10StepBase(dt);};

/* Persistent stance orders. "hold" never chases; a patrol follows two user-chosen waypoints. */
function military10Order(ids,order,point=null){
 if(!['attack','guard','hold','patrol','retreat'].includes(order))return 0;
 const picked=new Set(ids), foes=S.u.filter(u=>u.k===0&&picked.has(u.id)&&military10Stats(u).damage>0);
 for(const u of foes){
  if(point&&(!Number.isFinite(point.x)||!Number.isFinite(point.y)))continue;
  u.order10={kind:order,origin:{x:u.x,y:u.y},to:point&&{x:Math.max(1,Math.min(N-2,point.x)),y:Math.max(1,Math.min(N-2,point.y))},outbound:true};
  u.auto=false;u.target=null;u.tx=u.x;u.ty=u.y;
 }
 return foes.length;
}
function military10StanceTick(){
 for(const u of S.u){
  const order=u.order10;if(!order||order.kind==='attack')continue;
  const stats=military10Stats(u);let goal=null,leash=0;
  if(order.kind==='retreat'){
   const f=S.b.find(b=>b.k===u.k&&b.t==='Merkez');if(f)goal={x:f.x+2.4,y:f.y+2.4};else goal=order.origin;
   if(dist(u,goal)<.8){u.order10={kind:'guard',origin:goal};}
  }else if(order.kind==='patrol'){
   goal=(order.outbound&&order.to)||order.origin;
   if(dist(u,goal)<.65&&order.to){order.outbound=!order.outbound;goal=order.outbound?order.to:order.origin;}
   leash=stats.range+.85;
  }else if(order.kind==='guard'){goal=order.origin;leash=stats.range+1.5;}
  else if(order.kind==='hold'){goal={x:u.x,y:u.y};leash=stats.range;}
  const enemy=leash&&S.u.find(e=>e.k!==u.k&&hostile(u.k,e.k)&&dist(e,u)<=leash&&(order.kind==='patrol'||dist(e,order.origin)<=Math.max(7,leash)));
  if(enemy){u.target=enemy.id;}else if(goal){u.target=null;u.tx=goal.x;u.ty=goal.y;}
 }
}
const military10DiplomaticStep=step;
step=function(dt){if(S?.u)military10StanceTick();return military10DiplomaticStep(dt);};

// One faction-specific unlock per civilization supplements the common technology tree.
for(const [civ,name,desc,building] of [
 [0,'Tımar Düzeni','Sipahi hasarı +%12, Yeniçeri zırhı +1.','Ahır'],
 [1,'Theodosius Mirası','Savunma binaları +2 zırh.','Üniversite'],
 [2,'Yam Ağı','Atlı birliklere +%8 hız, kervan gelirine +%15.','Pazar'],
 [3,'Uzun Yay Talimi','Okçulara +0,6 menzil.','Okçuluk merkezi'],
 [4,'Şövalyelik İmtiyazı','Süvari saldırısı +%12.','Ahır'],
 [5,'Lonca Ustalığı','Bina inşası +%12 hız.','Üniversite'],
 [6,'Kuzey Kıyısı','Balık toplama hızı +%15.','Liman'],
 [7,'Süvari Talimhanesi','Atlı okçulara +%14 saldırı.','Ahır'],
 [8,'Sulama Kanalları','Tarla ürünü +%15.','Değirmen'],
 [9,'Kılıç Disiplini','Yakın dövüş piyadesi +1 zırh, +%10 saldırı.','Kışla']
])military10Tech.push({id:'faction'+civ,civ,name,desc,age:3,cost:[90,65,0,90,20],building});
function military10TechFor(k=0){const p=military10Player(k);return military10Tech.filter(t=>t.civ===undefined||t.civ===p?.c);}

const military10BaseStats=military10Stats;
military10Stats=function(o){
 const stats=military10BaseStats(o);if(!o)return stats;
 const c=military10Player(o.k)?.c;if(!military10Has(o.k,'faction'+c))return stats;
 if(c===0){if(o.initialMounted)stats.damage*=1.12;if(o.t==='Özel')stats.armor++;}
 if(c===1&&['Sur','Kule','Şehir kapısı','Kale'].includes(o.t))stats.armor+=2;
 if(c===2&&military10IsMounted(stats.role))stats.speed*=1.08;
 if(c===3&&stats.role==='archer')stats.range+=.6;
 if(c===4&&stats.role==='cavalry')stats.damage*=1.12;
 if(c===7&&stats.role==='mountedRanged')stats.damage*=1.14;
 if(c===9&&['infantry','spear'].includes(stats.role)){stats.armor++;stats.damage*=1.1;}
 return stats;
};
const military10BaseGather=military10Gather;
military10Gather=function(u,resource){return military10BaseGather(u,resource)*((resource?.t??resource)==='Balık'&&military10Has(u.k,'faction6')?1.15:1);};
const military10BaseBuild=military10Build;
military10Build=function(u){return military10BaseBuild(u)*(military10Has(u.k,'faction5')?1.12:1);};
const military10BaseFarm=military10Farm;
military10Farm=function(k){return military10BaseFarm(k)*(military10Has(k,'faction8')?1.15:1);};
const military10BaseTrade=military10Trade;
military10Trade=function(k){return military10BaseTrade(k)*(military10Has(k,'faction2')?1.15:1);};

// Base new-game creates generic mounts for its first two cavalry; stamp their faction identity.
if(typeof newgame==='function'){
 const military10BaseNewGame=newgame;
 newgame=function(){
  const prev=S,r=military10BaseNewGame();
  if(S&&S!==prev)for(const u of S.u)if(u.t==='Süvari')military10Start(u,true);
  return r;
 };
}
