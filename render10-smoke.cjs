/* RUN: npm i --no-save playwright @sparticuz/chromium ; node tests/render10-smoke.cjs.
   Pass CHROMIUM_PACKAGE to use a headless machine-specific Chromium install. */
const {chromium}=require('playwright');
const A=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {join}=require('node:path');
const fs=require('node:fs');
(async()=>{
 const root=join(__dirname,'..');
 const pack=require(process.env.CHROMIUM_PACKAGE||'@sparticuz/chromium').default;
 const b=await chromium.launch({executablePath:await pack.executablePath(),headless:true,args:[...pack.args,'--allow-file-access-from-files']});
 for (const [width,height,dpr] of [[1280,740,1],[844,390,2]]) {
  const errors=[],p=await b.newPage({viewport:{width,height},deviceScaleFactor:dpr,isMobile:width<1000,hasTouch:width<1000});
  p.on('pageerror',e=>errors.push(e.message));
  const read=fs.readFileSync(join(root,'index.html'),'utf8');
  // file:// preserves local packaged assets; no server or CDN required.
  await p.goto(pathToFileURL(join(root,'index.html')).href);
  if(!read.includes('engine/render10.js'))await p.addScriptTag({path:join(root,'engine/render10.js')});
  await p.locator('#newMenu').click();await p.locator('#start').click();
  await p.waitForFunction(()=>typeof render10Ready==='function'&&render10Ready().samples===4&&render10Ready().art>=10&&typeof S!=='undefined'&&S?.p?.length>=2);
  const inspect=await p.evaluate(()=>{
   const g=terrainCanvas.getContext('2d');const q=terrainCanvas.width/N;
   const yy=typeof navigation10Crossings==='function'?navigation10Crossings()[0]:N*.22;
   const xx=riverX(yy);
   const bridge=Array.from(g.getImageData(Math.floor(xx*q),Math.floor(yy*q),1,1).data);
   const river=Array.from(g.getImageData(Math.floor(riverX(yy+4)*q),Math.floor((yy+4)*q),1,1).data);
   const visual=spriteSize({t:'Kule',progress:1,k:0});
   return {bridge,river,visual,renderer:groundState,w:cv.width};
  });
  A.ok(inspect.bridge[0]>inspect.bridge[2]);A.ok(inspect.river[2]>inspect.river[0]);A.equal(inspect.visual[0],52);A.ok(inspect.w>=width*.97);
  A.deepEqual(errors,[]);
  if(process.env.RENDER10_SHOTS)await p.screenshot({path:join(process.env.RENDER10_SHOTS,'render10-'+width+'.png')});
  await p.close();
  console.log('render',width,height,inspect);
 }
 await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
