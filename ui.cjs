/*
 * Interaction smoke test. Run from the project root with npm Playwright installed:
 *   node tests/ui.cjs
 * Optional: DOMINION_CHROMIUM_MODULE=/path/to/@sparticuz/chromium/build/index.js
 * Optional: DOMINION_GAME=/path/to/index.html (e.g. the single-file distribution)
 */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const {chromium}=require('playwright');

(async()=>{
  const modulePath=process.env.DOMINION_CHROMIUM_MODULE;
  const sp=modulePath?require(modulePath).default:null;
  const browser=await chromium.launch(sp?{executablePath:await sp.executablePath(),args:sp.args}:{});
  try{
    const root=path.resolve(__dirname,'..');
    const html=process.env.DOMINION_GAME||path.join(root,'index.html');
    const integrated=fs.readFileSync(html,'utf8').includes('systems/ui.js');
    const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:1,isMobile:true,hasTouch:true,offline:true});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const load=async()=>{
      await page.goto(pathToFileURL(html).href);
      if(!integrated&&await page.locator('#formation10').count()===0){
        await page.addStyleTag({path:path.join(root,'css/command.css')});
        await page.addScriptTag({path:path.join(root,'systems/ui.js')});
      }
    };
    await load();
    await page.locator('#settingMenu').tap();
    assert.equal(await page.locator('#quality9 option').count(),3);
    await page.locator('#quality9').selectOption('high');
    assert.equal(await page.evaluate(()=>editionQuality),'high');
    await page.locator('#quality9').selectOption('auto');
    await page.locator('#infoClose').tap();
    if(await page.evaluate(()=>typeof military10Profile==='function')){
      await page.locator('#civMenu').tap();assert.equal(await page.locator('.dom-ui10-civgrid .dom-ui10-civ').count(),10);
      await page.locator('#infoClose').tap();
    }
    await page.getByRole('button',{name:'Kayıtlı oyunlar'}).tap();
    assert.equal(await page.getByRole('button',{name:'Yükle',exact:true}).count(),4);
    assert.equal(await page.getByRole('button',{name:'Yükle',exact:true}).first().isDisabled(),true);
    await page.locator('#infoClose').tap();
    await page.locator('#newMenu').tap();
    await page.locator('#startResources10').selectOption('az');
    await page.locator('#popCap10').selectOption('150');
    await page.locator('#start').tap();
    await page.locator('#cv').waitFor({state:'visible'});
    assert.ok(await page.locator('#cv').evaluate(e=>e.getBoundingClientRect().height)>200);
    await page.locator('#formation10').selectOption('Sütun');
    assert.equal(await page.evaluate(()=>formation10Choice()),'Sütun');
    await page.locator('#workers').tap();
    await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('5 seçili'));
    await page.waitForFunction(()=>document.querySelector('#work10').textContent.includes('5 Boşta'));
    for(let i=0;i<3;i++)await page.locator('#speed').tap();
    assert.equal((await page.locator('#speed').textContent()).trim(),'0,5×');
    if(await page.evaluate(()=>typeof military10Diplomacy==='function')){
      await page.locator('#diplomacy').tap();await page.getByRole('button',{name:'Barış',exact:true}).tap();
      assert.equal(await page.evaluate(()=>military10Treaty(0,1).relation),'Barış');
      await page.getByRole('button',{name:'Ticaret',exact:true}).tap();
      assert.equal(await page.evaluate(()=>military10Treaty(0,1).trade),true);
      const beforeGift=await page.evaluate(()=>S.p[0].r[0]);
      await page.getByRole('button',{name:'Gönder',exact:true}).tap();
      assert.ok(await page.evaluate(()=>S.p[0].r[0])<=beforeGift-50);
      await page.locator('#infoClose').tap();
      await page.locator('#tech').tap();
      assert.ok(await page.locator('.dom-ui10-techgrid article').count()>5);
      await page.locator('#infoClose').tap();
    }
    await page.locator('#save').tap();
    await page.locator('.dom-ui10-slot').nth(1).getByRole('button',{name:'Kaydet'}).tap();
    const stored=JSON.parse(await page.evaluate(()=>localStorage.getItem('dominion-slot-v10-2')));
    assert.ok(stored.save.p.length>=2&&stored.save.u.length>=14);
    assert.ok(stored.stamp>0);
    assert.equal(stored.save.explored.length,stored.save.size**2);
    await page.locator('#exit').tap();
    assert.ok(await page.evaluate(()=>localStorage.getItem('dominion-auto-v10')));
    await load();
    await page.getByRole('button',{name:'Kayıtlı oyunlar'}).tap();
    await page.locator('.dom-ui10-slot').filter({hasText:'Yuva 2'}).getByRole('button',{name:'Yükle'}).tap();
    await page.locator('#cv').waitFor({state:'visible'});
    assert.equal(await page.evaluate(()=>S.size),stored.save.size);
    await page.evaluate(snapshot=>localStorage.setItem('dominion-v8',JSON.stringify(snapshot)),stored.save);
    await page.locator('#exit').tap();
    await page.getByRole('button',{name:'Kayıtlı oyunlar'}).tap();
    assert.equal(await page.locator('.dom-ui10-slot').filter({hasText:'Önceki sürüm kaydı'}).count(),1);
    await page.locator('#infoClose').tap();
    await page.locator('#continueMenu').tap();
    await page.locator('#cv').waitFor({state:'visible'});
    assert.deepEqual(errors,[]);
    console.log('PASS: 844×390 touch interface, setup, graphics presets, formation selector, 0.5×, worker counters, civilizations/tech/diplomacy when available, manual saves, autosave-on-exit, restore after reload, menu continue, V8 save visibility.');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
