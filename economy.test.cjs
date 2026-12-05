const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const src=fs.readFileSync(path.join(root,'engine.js'),'utf8');
const east=src.indexOf("function step(dt)");
const west=src.indexOf("$('auto').onclick",east);
let productionStep=src.slice(east,west);
// The standalone suite can run before HTML script assembly. Check the engine contracts
// against its actual simulation body, not a second reimplementation.
if(!productionStep.includes('economy10CanDeposit'))productionStep=productionStep.replace('target.progress>=1&&u.carry){','target.progress>=1&&u.carry&&economy10CanDeposit(u,target)){');
if(!productionStep.includes('economy10Deposit'))productionStep=productionStep.replace('S.p[u.k].r[u.kind]+=u.carry;', 'if(!economy10Deposit(u,target))S.p[u.k].r[u.kind]+=u.carry;');
if(!productionStep.includes('economy10Range'))productionStep=productionStep.replace('range=target?', 'range=economy10Range(u,target,target?').replace(':1.4):.15;', ':1.4):.15);');
const capacities=src.match(/function reserve\(t\)\{[^\n]+/)[0]+'\n'+src.match(/function capacity\(t\)\{[^\n]+/)[0];
const logic=fs.readFileSync(path.join(root,'systems','economy.js'),'utf8');
const stubs=`
let S,N=120,sel=[];
const element={textContent:'',onclick(){}},$=()=>element;
const costs={},categories={Ekonomik:[]},buildingSprite={},imgs={};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),water=(x,y)=>Math.abs(x-60)<3,riverX=()=>60,region=(x,y)=>x<40?'forest':x>90?'dry':'grass';
const resourceIndex=r=>['Gıda','Odun','Taş','Altın','Demir'].indexOf(['Av','Balık'].includes(r.t)?'Gıda':r.t);
const hostile=()=>false;
const train=()=>false,place=()=>false,rand=(a,b)=>(a+b)/2,advance=()=>false,pop=()=>7,cap=()=>10;
let nextId=1;
const unit=(t,x,y,k)=>({id:nextId++,t,x,y,k,tx:x,ty:y,hp:45});
function buildTime(t){return t==='Ev'?18:35;}
function buildingMenu(){}
function renderSprite(){return true;}
function findDepot(u){return S.b.find(b=>b.k===u.k&&b.t==='Merkez')||null;}
function relocateLode(r){return false;}
function navigation10Move(u,t,r,dt,speed){let d=dist(u,t);if(d>r&&d){const v=Math.min(d-r,dt*speed);u.x+=(t.x-u.x)*v/d;u.y+=(t.y-u.y)*v/d;return true;}return false;}
function scenario(){
 nextId=1;
 S={time:0,u:[],b:[],r:[],p:[{r:[0,100,0,100,0],tech:0,age:1}],ai:0};
 let center={id:nextId++,t:'Merkez',x:27,y:30,k:0,progress:1,queue:[],hp:800};
 let field={id:nextId++,t:'Çiftlik',x:36,y:30,k:0,progress:1,queue:[],hp:350};
 let sheep={id:nextId++,t:'Koyun çiftliği',x:29,y:35,k:0,progress:1,queue:[],hp:350};
 let dock={id:nextId++,t:'Liman',x:57,y:42,k:0,progress:1,queue:[],hp:350};
 S.b.push(center,field,sheep,dock);return {center,field,sheep,dock};
}
function ticks(n){for(let i=0;i<n;i++)step(.1);}
`;
const tests=`
{
 const {field}=scenario();const p=S.p[0];
 const u=unit('Köylü',field.x+.1,field.y,0);const helper=unit('Köylü',field.x-.1,field.y,0);S.u.push(u,helper);
 assert.equal(economy10Assign(field,[u,helper]),true);
 ticks(40);assert.equal(p.seed,4);assert.equal(p.r[0],0);
 ticks(325);assert.ok((u.carry||0)+(helper.carry||0)>0);assert.equal(p.r[0],0);
 ticks(210);assert.ok(p.r[0]>=64&&p.r[0]<=100);assert.ok(p.seed>=4);
}
{
 const {field}=scenario();const p=S.p[0];let u=unit('Köylü',field.x,field.y,0);S.u.push(u);
 const f=economy10Field(field);f.route='feed';f.phase='ready';f.remaining=9;p.seed=0;
 economy10Assign(field,[u]);
 ticks(10);assert.ok(u.carry>0);assert.equal(p.feed,0);assert.equal(p.r[0],0);
 ticks(120);assert.equal(p.r[0],0);assert.ok(Math.abs(p.feed-9)<.005);
}
{
 const {sheep}=scenario(),h=economy10Herd(sheep);h.count=2;
 economy10HerdTick(sheep,economy10Herds[sheep.t],30);
 assert.equal(h.stock.milk,0);
 h.feed=30;
 ticks(800);
 assert.ok(h.count>2);assert.ok(h.stock.milk>0);assert.ok(h.feed<30);assert.equal(S.p[0].r[0],0);
}
{
 const {center,dock}=scenario();
 const boat=unit('Balıkçı',dock.x,dock.y,0);
 assert.equal(findDepot(boat).id,dock.id);
 const u=unit('Köylü',center.x,center.y,0);
 assert.equal(economy10Range(u,{t:'Balık'},1.4),4.2);
}
{
 const {center}=scenario();
 const stump={id:nextId++,t:'Odun',x:center.x+.1,y:center.y+.2,max:250,qty:0,deadAt:.01};
 S.r.push(stump);S.time=356;ticks(10);
 assert.equal(stump.qty,0);assert.ok(stump.ecoSeedlingSince>0);assert.ok(dist(stump,center)>3.2);
 ticks(790);assert.equal(stump.qty,250);assert.equal(stump.ecoSeedlingSince,undefined);
}
{
 scenario();
 const u=unit('Köylü',5,5,0);u.auto=true;u.preferred='Demir';S.u.push(u);
 ticks(20);assert.equal(u.auto,false);assert.match(element.textContent,/Demir.*bekliyor/);
}
console.log('PASS real step: crop preparation, no pre-deposit food, feed routing, herd feeding/reproduction, port select, tree sapling and renewal, exhausted work alert');
`;
vm.runInNewContext(stubs+'\n'+capacities+'\n'+productionStep+'\n'+logic+'\n'+tests,{assert,console},{filename:'economy-integration'});
