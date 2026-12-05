/* Deterministic terrain geography and regional natural resources for each campaign seed. */
function world10Rng(seed){
 let a=seed>>>0;return ()=>{a=(Math.imul(a,1664525)+1013904223)>>>0;return a/4294967296;};
}
function world10Biome(x,y){
 const seed=S?.seed10??0, shift=((seed>>>11)%301)*.018;
 const f=Math.sin(x*.075+shift)+Math.cos(y*.089-shift*.76)+.37*Math.sin((x+y)*.13);
 if(Math.abs(x-riverX(y))<6.4)return 'river';
 return f>1.06?'forest':f< -1.04?'dry':f<-.54?'snow':'grass';
}
region=function(x,y){const t=world10Biome(x,y);return t==='river'?'grass':t;};
function world10Sources(s,positions){
 const rng=world10Rng(s.seed10), unitRand=(a,b)=>a+(b-a)*rng();
 const near=(x,y,thing,distSq)=>(thing.x-x)**2+(thing.y-y)**2<distSq;
 function candidate(t,x,y,gap=1.35,base=false){
  if(x<3||y<3||x>N-3||y>N-3||water(x,y)!==(t==='Balık'))return null;
  if(t!=='Balık'&&positions.some(p=>near(x,y,p,base?24:138)))return null;
  if(S.r.some(o=>near(x,y,o,gap*gap)))return null;
  node(t,x,y);return S.r.at(-1);
 }
 function cluster(t,x,y,count,r,base=false){
  let got=0;
  for(let tries=0;tries<count*9&&got<count;tries++){
   const angle=unitRand(0,Math.PI*2),d=Math.sqrt(rng())*r;
   if(candidate(t,x+Math.cos(angle)*d,y+Math.sin(angle)*d,t==='Odun'?1.22:t==='Av'?2.3:1.42,base))got++;
  }
 }
 for(const p of positions){
  const e=p.x>N/2?1:-1, v=p.y>N/2?-1:1;
  cluster('Odun',p.x+e*6,p.y-v*5,14,3.7,true);
  cluster('Gıda',p.x-e*4,p.y+v*6,3,2.5,true);
  cluster('Av',p.x-e*7,p.y-v*5,2,2.2,true);
  for(const [t,x,y] of [['Altın',p.x-e*9,p.y-v*2],['Taş',p.x+e*3,p.y+v*9]])if(!candidate(t,x,y,3,true))cluster(t,x,y,1,2.8,true);
 }
 const districts=[];
 for(let yy=12;yy<N-10;yy+=13)for(let xx=12;xx<N-10;xx+=13){
   const x=xx+unitRand(-4,4),y=yy+unitRand(-4,4),kind=world10Biome(x,y);
   if(positions.some(p=>near(x,y,p,18**2)))continue;
   districts.push({x,y,kind});
   if(kind==='forest'){cluster('Odun',x,y,17,4.8);cluster('Av',x+3,y,2,3.1);}
   if(kind==='dry'){if(rng()>.38){candidate('Altın',x,y,4);candidate('Altın',x+4,y+3,4);candidate('Taş',x-3,y-3,4);}}
   if(kind==='snow'){if(rng()>.28){candidate('Demir',x,y,4);candidate('Taş',x+4,y+2,4);candidate('Demir',x-4,y+3,4);}if(rng()>.54)cluster('Odun',x+4,y-4,6,3.6);}
   if(kind==='grass'){if(rng()>.44){cluster('Gıda',x,y,4,3.7);cluster('Av',x-3,y+4,2,3.2);}else if(rng()>.5)cluster('Odun',x,y,7,4.6);}
 }
 for(let y=6;y<N-6;y+=6.5){const x=riverX(y)+unitRand(-1.6,1.6);candidate('Balık',x,y,2,true);}
 return districts;
}
function world10Start(){
 const ids=[+$('civ').value,...[...$('rivals').querySelectorAll('input:checked')].slice(0,4).map(b=>+b.value)];
 if(ids.length<2){alert('En az bir rakip seç.');return;}
 N=+$('mapsize').value;
 const resources={az:[165,170,50,55,0],normal:[250,250,100,100,0],bol:[390,390,190,180,50]}[$('startResources10')?.value]||[250,250,100,100,0];
 const seed=(Math.random()*4294967295)>>>0;
 S={id:1,time:0,peace:+$('peace').value*60,diff:$('diff').selectedIndex,u:[],b:[],r:[],p:ids.map(c=>({c,r:[...resources],age:1,alive:true})),ai:0,size:N,seed10:seed,
    popLimit:+($('popCap10')?.value||100),originVersion:10};
 const positions=[[22,22],[N-22,N-22],[N-22,22],[22,N-22],[N*.25,N*.53]].map(([x,y])=>({x,y}));
 const used=positions.slice(0,ids.length);
 used.forEach((p,k)=>{
  const {x,y}=p;
  building('Merkez',x,y,k);
  for(let j=0;j<5;j++)unit('Köylü',x+(j-2)*1.45,y+3.8+(j%2)*.62,k);
  for(let j=0;j<2;j++){
   const u=unit('Süvari',x+5+j*2.2,y-3,k);
   if(typeof military10Start==='function')military10Start(u,true);
  }
 });
 S.regions10=world10Sources(S,used);
 enter();
}
newgame=world10Start;
$('start').onclick=()=>newgame();

relocateLode=function(r){
 const old={x:r.x,y:r.y},rng=world10Rng((r.id*1234567+Math.floor(S.time/30)+(S.seed10||0))>>>0);
 for(let i=0;i<72;i++){
  const d=5+i*.72,angle=rng()*Math.PI*2,x=old.x+Math.cos(angle)*d,y=old.y+Math.sin(angle)*d;
  const kind=world10Biome(x,y);
  const fits=r.t==='Altın'?kind==='dry':r.t==='Demir'?kind==='snow':kind==='dry'||kind==='snow';
  if(!fits||x<3||y<3||x>N-3||y>N-3||water(x,y))continue;
  if(S.b.some(o=>dist(o,{x,y})<4.5)||S.r.some(o=>o!==r&&o.qty>0&&dist(o,{x,y})<4.2))continue;
  r.x=x;r.y=y;return true;
 }
 return false;
};
