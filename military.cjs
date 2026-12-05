const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const dir=join(__dirname,'..');
const code=['civilizations/data.js','systems/military.js'].map(s=>readFileSync(join(dir,s),'utf8')).join('\n');
const context=vm.createContext({assert,console});
vm.runInContext(`
let S={p:[{c:0,age:2,r:[500,500,500,500,500]},{c:1,age:3,r:[500,500,500,500,500]}],b:[],u:[],rel:[['İttifak','Savaş'],['Savaş','İttifak']],time:90,peace:60};
let N=100, selectedProducer=null;
const types={Süvari:[100,0,0,20,5],Köylü:[50,0,0,0,0]}, costs={},req={Süvari:'Ahır',Köylü:'Merkez'},ages={},categories={'Askerî':[],Ekonomik:[]};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),riverX=()=>50;
function building(t,x,y,k){const b={id:S.b.length+1,t,x,y,k,hp:350,max:350,progress:1,queue:[]};S.b.push(b);return b;}
function buildTime(){return 10;}
function hostile(a,b){return a!==b&&S.time>=S.peace&&S.rel[a][b]==='Savaş';}
function pay(k,c){if(c.some((v,i)=>v>S.p[k].r[i]))return false;c.forEach((v,i)=>S.p[k].r[i]-=v);return true;}
function pop(k){return S.u.filter(u=>u.k===k).length;}
function cap(){return 20;}
function train(){}
function step(dt){S.time+=dt;}
`+code+`
assert.equal(military10Civs.length,10);
assert.equal(new Set(military10Civs.map(c=>c.unique)).size,10);
assert.equal(new Set(military10Civs.map(c=>c.badge)).size,10);
assert.equal(new Set(military10Civs.map((_,i)=>military10Heraldry(i))).size,10);
assert.equal(military10TechFor(0).length,12);
assert.equal(military10CanResearch(0,'faction1').ok,false);
assert.equal(military10Stats({t:'Savaş gemisi',k:0}).naval,true);
const spahi=military10Start({t:'Süvari',k:0,max:100,hp:100},true);
assert.equal(spahi.variant,'Sipahi');assert.equal(spahi.hp,113);
const kato=military10Start({t:'Özel',k:1,max:100,hp:100});
assert.equal(kato.variant,'Katafrakt');assert.equal(kato.hp,162);
assert.equal(military10Stats(kato).role,'cavalry');
assert.ok(military10Damage({t:'Mızraklı',k:1},spahi)>military10Damage({t:'Piyade',k:1},spahi));
assert.ok(military10Build({k:0})===1);assert.equal(military10Gather({k:0},'Altın'),1.16);
assert.equal(military10CanResearch(0,'axe').ok,false);
building('Oduncu kampı',15,15,0);
const oldWood=military10Gather({k:0},'Odun'), oldGold=S.p[0].r[3];
assert.equal(military10Research(0,'axe').ok,true);
assert.equal(S.p[0].r[3],oldGold-20);
assert.equal(military10Gather({k:0},'Odun'),oldWood*1.18);
S.p[0].age=3; building('Ahır',12,16,0);const sip=military10Stats(spahi).damage;
assert.equal(military10Research(0,'faction0').ok,true);
assert.equal(military10Stats(spahi).damage,sip*1.12);
assert.equal(military10Research(0,'axe').ok,false);
const a=building('Pazar',10,10,0), b=building('Pazar',22,20,1);
assert.equal(b.max,413);
const pre=S.p[0].r[3];assert.equal(train('Ticaret kervanı'),true);assert.equal(a.queue[0].t,'Ticaret kervanı');
assert.equal(S.p[0].r[3],pre-10);
const merchant={id:60,k:0,t:'Ticaret kervanı',x:11.9,y:11.9};
assert.equal(military10Diplomacy(0,1,'trade').ok,false);
assert.equal(military10Diplomacy(0,1,'truce',{seconds:50}).ok,true);assert.equal(hostile(0,1),false);
S.time=141;assert.equal(hostile(0,1),true);
assert.equal(military10Diplomacy(0,1,'peace').ok,true);
assert.equal(military10Diplomacy(0,1,'trade').ok,true);
military10UpdateTrader(merchant);
assert.equal(merchant.trade10.remote,b.id);assert.equal(merchant.tx,23.9);
const startGold=S.p[0].r[3];
merchant.x=merchant.tx;merchant.y=merchant.ty;military10UpdateTrader(merchant);
assert.equal(S.p[0].r[3],startGold);
merchant.x=merchant.tx;merchant.y=merchant.ty;military10UpdateTrader(merchant);
assert.ok(S.p[0].r[3]>startGold);
assert.equal(military10Diplomacy(0,1,'send',{resource:1,amount:10}).ok,true);
assert.equal(military10Diplomacy(0,1,'war').ok,true);
military10UpdateTrader(merchant);
assert.equal(merchant.trade10,null);
assert.equal(merchant.tx,merchant.x);
const defender={id:62,t:'Piyade',k:0,x:8,y:8,tx:8,ty:8},enemy={id:63,t:'Süvari',k:1,x:12,y:8};
S.u.push(defender,enemy);assert.equal(military10Order([62],'hold'),1);
military10StanceTick();assert.equal(defender.target,null);
enemy.x=8.5;military10StanceTick();assert.equal(defender.target,63);
console.log('PASS: ten differentiated factions, initial cavalry, elite stats, counters, research cost and effect, trained caravan, trade arrival and payout, diplomacy, truce, resource transfer.');
`,context);
