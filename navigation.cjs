const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const src=fs.readFileSync(require('node:path').join(__dirname,'../engine/navigation.js'),'utf8');
const vmtest=vm.createContext({assert,console});
vm.runInContext(`
let N=80, S;
const water=(x,y)=>Math.abs(x-40)<3;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function start(u=[],b=[],r=[]){S={time:0,u,b,r};navigation10Reset();}
function walker(id,x,y,t='Köylü'){return{id,x,y,t,hp:100};}
function until(u,p,r,max=900){let min=Infinity, arrived=false, visited=[];
 for(let i=0;i<max;i++){S.time+=.1;const more=navigation10Move(u,p,r,.1,3);
  visited.push({x:u.x,y:u.y});min=Math.min(min,dist(u,p));
  if(!more){arrived=true;break;}
 }return{arrived,visited,min};}
`+src+`
{
 let u=walker(1,10,10),goal={x:24,y:10};
 let fort={id:10,t:'Kale',x:16,y:10,hp:100,progress:1};start([u],[fort]);
 const q=until(u,goal,.2);
 assert.ok(q.arrived,`+"\`route around fort, min \${q.min}\`"+`);assert.ok(q.visited.every(p=>dist(p,fort)>=1.27-1e-5));
}
{
 let u=walker(1,30,12),goal={x:50,y:8};start([u]);
 const q=until(u,goal,.2);assert.ok(q.arrived);assert.ok(q.visited.some(p=>water(p.x,p.y)));
 assert.ok(q.visited.filter(p=>water(p.x,p.y)).every(p=>navigation10Crossings().some(y=>Math.abs(y-p.y)<=1.15+1e-5)));
}
{
 let u=walker(1,8,11),tree={id:10,t:'Odun',x:15.35,y:11.45,qty:250};start([u],[],[tree]);
 const q=until(u,tree,1.4);assert.ok(q.arrived);assert.ok(dist(u,tree)>.55);assert.ok(dist(u,tree)<=1.425);
}
{
 let u=walker(1,40,11,'Balıkçı'),fish={x:40,y:30};
 start([u]);const q=until(u,fish,1.4);assert.ok(q.arrived);assert.ok(q.visited.every(p=>water(p.x,p.y)));
}
{
 const forms=['Hat','Kama','Kare','Sütun','Çember','Dağınık'];
 for(const f of forms){
  const points=Array.from({length:12},(_,i)=>navigation10Goal({x:45,y:45},i,12,f,.78));
  assert.equal(new Set(points.map(p=>p.x.toFixed(3)+'/'+p.y.toFixed(3))).size,12);
 }
 const u=[walker(2,10,10),walker(4,10,10),walker(6,10,10),walker(8,10,10)];
 start(u); const goals=u.map((x,i)=>navigation10Goal({x:24,y:25},i,u.length,'Kare',.78));
 for(let k=0;k<100;k++){S.time+=.1;u.forEach((x,i)=>navigation10Move(x,goals[i],.16,.1,3));}
 u.forEach((x,i)=>assert.ok(dist(x,goals[i])<.4));
 u.forEach((x,i)=>u.slice(i+1).forEach(y=>assert.ok(dist(x,y)>.65)));
}
{
 const u=Array.from({length:8},(_,i)=>walker(i+10,10+Math.cos(i*.9),10+Math.sin(i*.9)*3));
 const r={id:200,t:'Odun',x:16.2,y:12.4,qty:250};
 start(u,[],[r]);
 for(let k=0;k<150;k++){S.time+=.1;u.forEach(a=>navigation10Move(a,r,1.4,.1,2));}
 assert.ok(u.filter(a=>dist(a,r)<=1.425).length>=6);
}
{
 let u=walker(1,40,15,'Balıkçı'),dock={id:10,t:'Liman',x:36,y:27,hp:100,progress:1};start([u],[dock]);
 let q=until(u,dock,1.4,400);assert.ok(q.arrived);
}
console.log('Navigation: obstacle avoidance; bridge crossing; work range; naval continuity; six distinct formations and group spacing passed.');
`,vmtest);
