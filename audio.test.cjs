const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const{chromium}=require('playwright');
(async()=>{
 const lib=process.env.SPARTICUZ_CHROMIUM;
 const sp=lib?(await import(path.resolve(lib))).default:null;
 const b=await chromium.launch(sp?{executablePath:await sp.executablePath(),headless:true,args:[...sp.args,'--no-sandbox']}:{headless:true,args:['--no-sandbox']});
 const page=await b.newPage();const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const dir=path.join(__dirname,'..');
 const audio=fs.readFileSync(path.join(dir,'systems/audio.js'),'utf8');
 // Offline fixture uses the real DOM, Storage, AudioContext and activation policy.
 await page.route('https://dominion-audio.test/',route=>route.fulfill({contentType:'text/html',body:`
 <!doctype html><html lang="tr"><button id="settingMenu">Ayarlar</button><dialog id="settings"><div id="infoContent"></div><button id="close">Kapat</button></dialog><div id="game" hidden><canvas id="cv"></canvas></div>
 <script>let S={time:0,u:[],r:[],b:[]},paused=false,cam={x:25,y:24};function riverX(){return 26}function fogAt(){return 2}function hostile(a,b){return a!==b}
 document.getElementById('settingMenu').onclick=()=>{document.getElementById('infoContent').innerHTML='<h2>Görüntü</h2>';document.getElementById('settings').showModal()};
 document.getElementById('close').onclick=()=>document.getElementById('settings').close();</script><script>${audio}</script></html>`}));
 await page.goto('https://dominion-audio.test/');
 let inspect=()=>page.evaluate(()=>window.dominionAudio10.state());
 assert.equal((await inspect()).context,'not-started','must follow real user input');
 await page.getByText('Ayarlar').click();
 await page.waitForFunction(()=>dominionAudio10.state().context==='running');
 assert.equal(await page.locator('input[type="range"]').count(),3);
 await page.locator('#audio10-music').fill('19');
 await page.locator('#audio10-ambience').fill('41');
 await page.locator('#audio10-effects').fill('86');
 assert.deepEqual((await inspect()).settings,{music:.19,ambience:.41,effects:.86});
 await page.getByText('Kapat').click();
 await page.getByText('Ayarlar').click();
 assert.equal(await page.locator('#audio10-music').inputValue(),'19');
 await page.reload();
 assert.equal((await inspect()).settings.ambience,.41);
 await page.getByText('Ayarlar').click();
 await page.waitForFunction(()=>dominionAudio10.state().context==='running');
 await page.getByText('Kapat').click();
 await page.evaluate(()=>{document.getElementById('game').hidden=false;paused=false;});
 await page.waitForTimeout(360);
 assert.equal(await page.evaluate(()=>dominionAudio10.effect('mine')),true);
 assert.equal(await page.evaluate(()=>dominionAudio10.effect('mine')),false,'same effect debounced');
 await page.evaluate(()=>{paused=true;});
 assert.equal(await page.evaluate(()=>dominionAudio10.effect('chop')),false);
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
 await page.waitForFunction(()=>dominionAudio10.state().context==='suspended');
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'));});
 await page.waitForFunction(()=>dominionAudio10.state().context==='running');
 assert.deepEqual(errors,[]);
 console.log('PASS AudioContext gesture activation, three independent controls, reopen/reload persistence, local effect + cooldown, paused simulation, hidden tab suspension and resume');
 await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
