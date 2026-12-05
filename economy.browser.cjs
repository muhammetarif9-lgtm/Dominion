/* Run with Playwright; optionally set CHROMIUM_EXECUTABLE_PATH. */
const {chromium}=require('playwright');
const {strict:assert}=require('node:assert');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
 const args=['--allow-file-access-from-files','--no-sandbox'];
 let executablePath=process.env.CHROMIUM_EXECUTABLE_PATH;
 if(process.env.CHROMIUM_PACKAGE){
  const sp=require(process.env.CHROMIUM_PACKAGE).default;
  executablePath=await sp.executablePath();args.push(...sp.args);
 }
 const b=await chromium.launch({executablePath,args});
 const page=await b.newPage({viewport:{width:1000,height:650}});
 const errors=[];page.on('pageerror',err=>errors.push(err.message));
 try{
  await page.goto(pathToFileURL(path.join(__dirname,'../index.html')).href);
  await page.locator('#newMenu').click();await page.locator('#start').click();
  const result=await page.evaluate(()=>{
   paused=true;const k=0,c=S.b.find(b=>b.t==='Merkez'&&b.k===0);
   // Use real game-created player/city data, harvest on a clean dedicated test parcel.
   S.u=S.u.filter(u=>u.k!==0);S.b=S.b.filter(b=>b.k!==0||b===c);S.r=S.r.filter(r=>dist(r,c)>20);
   const t=building('Çiftlik',c.x+5.7,c.y+2.1,k);t.progress=1;t.queue=[];
   const h=building('Koyun çiftliği',c.x+1.2,c.y+4,k);h.progress=1;h.queue=[];
   const u=unit('Köylü',t.x,t.y+1.3,k);
   const herd=economy10Herd(h);
   herd.count=2;herd.feed=14;
   const phase=economy10Field(t);phase.route='feed';phase.phase='ready';phase.remaining=9;
   const p=economy10Inventory(0),before=p.r[0],feedBefore=p.feed;
   economy10Assign(t,[u]);
   for(let i=0;i<10;i++)step(.1);
   const carried=u.carry>0&&p.r[0]===before&&p.feed===feedBefore;
   for(let i=0;i<765;i++)step(.1);
   // Set up a fresh deer unburdened by farm work. Record true arrow and HP order.
   const d={id:S.id++,t:'Av',x:c.x+5.8,y:c.y-4.5,qty:100,max:100,ecoAnimalHP:55};
   S.r.push(d);
   u.x=d.x+.5;u.y=d.y+1.2;u.target=d.id;u.job=null;u.ecoFarm=null;u.auto=true;u.preferred='Av';
   let firstArrow=false,afterFirst=false,secondArrow=false,thenDead=false;
   for(let j=0;j<75;j++){
    step(.1);
    if(d.shotAt&&!firstArrow){firstArrow=!d.shot&&d.qty===100;}
    else if(!d.shotAt&&!d.shot&&d.ecoAnimalHP===25){afterFirst=d.qty===100;}
    else if(d.shotAt&&d.ecoAnimalHP===25){secondArrow=true;}
    if(d.shot&&d.ecoAnimalHP===0){thenDead=true;break;}
   }
   const unchanged=p.r[0]===before;
   const row=24,river=riverX(row),bank=river-3.3;
   const dock10=building('Liman',river+2.8,row+1.8,k);dock10.progress=1;dock10.queue=[];
   const depot10=building('Gıda deposu',bank-3,row+3,k);depot10.progress=1;depot10.queue=[];
   const sheltered={id:S.id++,t:'Balık',x:river,y:row,qty:9,max:150};
   S.r.push(sheltered);
   u.x=bank;u.y=row;u.target=sheltered.id;u.carry=0;u.kind=0;u.job=null;u.auto=true;u.preferred='Balık';u.ecoCargo=null;
   const shoreBefore=p.r[0];
   for(let j=0;j<170;j++)step(.1);
   const shoreDelivered=p.r[0]>=shoreBefore+8.99,shoreNeverWater=!water(u.x,u.y);
   u.auto=false;u.target=null;
   const boatNode={id:S.id++,t:'Balık',x:river+.05,y:row+4,qty:8,max:150};S.r.push(boatNode);
   const boat=unit('Balıkçı',river-0.2,row+1,k);boat.kind=0;boat.target=boatNode.id;boat.auto=true;boat.preferred='Balık';const boatBefore=p.r[0];
   for(let j=0;j<200;j++)step(.1);
   const boatDelivered=p.r[0]>=boatBefore+7.99&&findDepot(boat)?.id===dock10.id;
   return {carried,deliveredFeed:p.feed-feedBefore>=8.99,foodUnchanged:unchanged,
    herdProduction:herd.count>=3&&herd.stock.milk>0&&herd.feed<14,
    firstArrow,afterFirst,secondArrow,thenDead,shoreDelivered,shoreNeverWater,boatDelivered};
  });
  assert.deepEqual(result,{carried:true,deliveredFeed:true,foodUnchanged:true,herdProduction:true,firstArrow:true,afterFirst:true,secondArrow:true,thenDead:true,shoreDelivered:true,shoreNeverWater:true,boatDelivered:true});
  assert.deepEqual(errors,[]);
  console.log('PASS browser: carried field crop reaches feed inventory through pathfinding, fed herd yields and reproduces, two visible hunting shots precede carcass; shoreline and boat fishing deliver to depots');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1)});
