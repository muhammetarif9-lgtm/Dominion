const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{
 const modulePath=process.env.DOMINION_CHROMIUM_MODULE||'/tmp/audio10-browser/node_modules/@sparticuz/chromium/build/index.js';
 const sp=require(modulePath).default, browser=await chromium.launch({executablePath:await sp.executablePath(),headless:true,args:[...sp.args,'--allow-file-access-from-files']});
 const url=pathToFileURL(path.resolve(process.argv[2]||'dominion-full/index.html')).href,errors=[];
 const p=await browser.newPage({viewport:{width:1280,height:720},offline:true});p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await p.goto(url);await p.screenshot({path:'/tmp/dominion10-menu.png'});await p.locator('#newMenu').click();
 await p.locator('#startResources10').selectOption('normal');await p.locator('#popCap10').selectOption('50');
 await p.locator('#peace').selectOption('10');await p.locator('#start').click();
 await p.waitForFunction(()=>S?.p.length===5&&groundState===1&&S.regions10?.length>6);
 await p.waitForFunction(()=>Boolean(actorImage10('sow0')&&actorImage10('mount0')));
 const init=await p.evaluate(()=>{
  paused=true;
  return {count:S.p.length,units:S.p.map((_,k)=>[S.u.filter(u=>u.k===k&&u.t==='Köylü').length,S.u.filter(u=>u.k===k&&u.initialMounted).length,cap(k)]),
   playerStill:S.u.filter(u=>u.k===0&&u.t==='Köylü').every(u=>!u.auto&&!u.target),
   banks:S.p.map(o=>o.r.map(Math.floor)),cfg:[S.peace,S.popLimit],site:S.regions10.map(x=>x.kind).filter((x,i,a)=>a.indexOf(x)===i),
   shroud:fogAt(N-20,N-20),truce:hostile(0,1)};
 });
 assert.deepEqual(init.units,Array(5).fill([5,2,10]));assert.deepEqual(init.cfg,[600,50]);assert.equal(init.truce,false);assert.equal(init.playerStill,true);assert.equal(init.shroud,0);assert.ok(init.site.includes('forest')&&init.site.includes('dry')&&init.site.includes('snow'));
 await p.screenshot({path:'/tmp/dominion10-start.png'});
 console.log('START PASS: five empires, two unique mounted each, no worker autoplay, map, truce, fog');
 let end=await p.evaluate(()=>{
   const b=S.b.find(b=>b.k===0&&b.t==='Merkez'),first=S.u.find(u=>u.k===0&&u.t==='Köylü'),start=S.p[0].r[1],
     tree=S.r.filter(o=>o.t==='Odun').sort((a,b)=>dist(a,first)-dist(b,first))[0];
   first.target=tree.id;first.auto=true;first.preferred='Odun';let reached=false,partial=false, delivered=false;
   for(let i=0;i<1500;i++){step(.1);if(first.carry>.5&&S.p[0].r[1]===start)partial=true;if(tree.qty<tree.max)reached=true;if(S.p[0].r[1]>=start+49.99){delivered=true;break;}}
   const order=()=>{
    const list=S.u.filter(u=>u.k===0&&u.t==='Köylü');
    sel=list.slice(0,3).map(u=>u.id);
    for(let x=b.x+4;x<b.x+11;x++)for(let y=b.y-5;y<b.y+8;y++){
      const q={x,y};if(canPlace9('Ev',q)&&place('Ev',q,0))return S.b.at(-1);
    }
   };
   const house=order();for(let i=0;i<750;i++)step(.1);
   const constructed=house?.progress===1&&cap(0)===15;
   return {reached,partial,delivered,constructed,clock:S.time};
 });
 assert.ok(end.reached&&end.partial&&end.delivered&&end.constructed,JSON.stringify(end));
 console.log('ECONOMY PASS: navigation to tree, transit credit withheld, depot credit and house capacity');
 const long=await p.evaluate(()=>{
  const t=performance.now(), start=S.time,beforeHeap=performance.memory?.usedJSHeapSize;
  for(let i=0;i<5000;i++)step(.24);
  return {took:performance.now()-t,beforeHeap,afterHeap:performance.memory?.usedJSHeapSize,elapsed:S.time-start,clock:S.time,hostile:hostile(0,1),teams:S.p.map((v,k)=>({u:S.u.filter(o=>o.k===k).length,b:S.b.filter(o=>o.k===k&&o.progress>=1).length,age:v.age,stock:v.r.map(Math.floor)})),max:S.u.length};
 });
 assert.ok(long.elapsed>=1199&&long.teams.slice(1).filter(x=>x.b>1).length>=2,JSON.stringify(long));
 assert.equal(long.hostile,true);
 console.log('SIM PASS: 20 accelerated game minutes, AI buildings, resources, truce expiry, timing',JSON.stringify(long));
 await p.evaluate(()=>{paused=true;home();});
 await p.screenshot({path:'/tmp/dominion10-desktop.png'});await p.close();
 const m=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:1,isMobile:true,hasTouch:true,offline:true});m.on('pageerror',e=>errors.push(e.message));
 await m.goto(url);await m.locator('#newMenu').tap();await m.locator('#start').tap();
 await m.waitForFunction(()=>S?.p.length===5);
 const a=await m.evaluate(()=>{paused=true;const r=cv.getBoundingClientRect();return S.u.filter(u=>u.k===0&&u.t==='Köylü').map(o=>{const [x,y]=proj(o.x,o.y);return [r.left+x*r.width/cv.width,r.top+(y-12*z)*r.height/cv.height];});});
 await m.touchscreen.tap(...a[0]);await m.touchscreen.tap(...a.at(-1));assert.equal(await m.evaluate(()=>sel.length),2);
 const mid=await m.evaluate(()=>{const r=cv.getBoundingClientRect();return [r.left+r.width*.77,r.top+r.height*.72];});
 await m.touchscreen.tap(...mid);assert.equal(await m.evaluate(()=>sel.length),2);
 const z0=await m.evaluate(()=>z);
 const cd=await m.context().newCDPSession(m);
 const touch=(type,coords)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:coords.map(([x,y],id)=>({x,y,id}))});
 await touch('touchStart',[[340,150],[430,150]]);await touch('touchMove',[[310,150],[470,150]]);await touch('touchEnd',[]);
 assert.ok(await m.evaluate(()=>z)>z0);assert.equal(await m.evaluate(()=>sel.length),2);
 assert.ok((await m.locator('#cv').boundingBox()).height>180);
 await m.screenshot({path:'/tmp/dominion10-mobile.png'});
 assert.deepEqual(errors,[]);console.log('MOBILE PASS: horizontal 844×390, additive selection, move keeps group, native multi-touch pinch, no script errors.');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
