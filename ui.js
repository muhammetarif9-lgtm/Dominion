/* DOMINION command interface and local campaign saves. Loads after the engine and renderer. */
'use strict';
(() => {
  const byId = id => document.getElementById(id);
  const formations = ['Hat','Kama','Kare','Sütun','Çember','Dağınık'];
  const storageKey = slot => slot === 'auto' ? 'dominion-auto-v10' : 'dominion-slot-v10-' + slot;
  const legacy = 'dominion-v8';
  let lastAutosave=performance.now();
  const labels = {auto:'Otomatik kayıt',1:'Yuva 1',2:'Yuva 2',3:'Yuva 3',eski:'Önceki sürüm kaydı'};
  const order = ['auto','1','2','3','eski'];
  const resourceJobs = {Odun:'Odun',Gıda:'Meyve',Altın:'Altın',Taş:'Taş',Demir:'Demir',Av:'Av',Balık:'Balık',Çiftlik:'Tarla'};
  const format = new Intl.NumberFormat('tr-TR',{maximumFractionDigits:0});
  const make = (tag, cls, text) => {
    const x = document.createElement(tag);
    if(cls)x.className=cls;
    if(text!==undefined)x.textContent=text;
    return x;
  };
  const button = (text, fn, cls) => {const el=make('button',cls,text);el.type='button';el.onclick=fn;return el;};
  const select = (id, vals, def) => {
    const el=make('select');el.id=id;
    for(const [value,label] of vals){const x=make('option',null,label);x.value=value;el.append(x);}
    el.value=def;return el;
  };
  const field = (name, el) => {const x=make('label','dom-ui10-field',name);x.append(el);return x;};
  function getRaw(key){try{return localStorage.getItem(key)}catch{return null}}
  function validate(game){
    return game&&Array.isArray(game.u)&&Array.isArray(game.b)&&Array.isArray(game.r)&&
      Array.isArray(game.p)&&game.p.length>=2&&game.p.length<=5&&
      Number.isFinite(game.size)&&game.size>=40&&game.size<=250&&
      Number.isFinite(game.time)&&game.time>=0;
  }
  function readSlot(slot){
    try{
      const x=JSON.parse(getRaw(slot==='eski'?legacy:storageKey(slot)));
      if(!x)return null;
      if(slot==='eski')return validate(x)?{save:x,stamp:0}:null;
      return validate(x.save)?x:null;
    }catch{return null}
  }
  function storeSlot(slot){
    if(!validate(S))return false;
    try{
      let save=S;
      if(typeof explored!=='undefined'&&explored?.length===S.size*S.size){
        save={...S,explored:Array.from(explored)};
      }
      localStorage.setItem(storageKey(slot),JSON.stringify({save,stamp:Date.now()}));
      return true;
    }catch{return false}
  }
  function restore(slot){
    const x=readSlot(slot);
    if(!x){byId('infoContent').append(make('p',null,'Bu kayıt açılamadı.'));return false;}
    if(byId('infoDialog').open)byId('infoDialog').close();
    S=x.save;enter();lastAutosave=performance.now();return true;
  }
  function startScreen(title,kicker){
    const d=byId('infoDialog'), c=byId('infoContent');
    c.replaceChildren(make('small','dom-ui10-kicker',kicker),make('h2','dom-ui10-title',title));
    if(!d.open)d.showModal();return c;
  }
  const playtime = t => Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
  function openSaves(writing){
    const c=startScreen(writing?'Seferi kaydet':'Kayıtlı oyunlar','SEFER ARŞİVİ');
    const list=make('div','dom-ui10-savegrid');
    const status=make('p','dom-ui10-note');status.setAttribute('role','status');
    for(const slot of writing?['1','2','3']:order){
      const r=readSlot(slot);
      if(slot==='eski'&&!r)continue;
      const card=make('section','dom-ui10-slot'), text=make('div');
      text.append(make('strong',null,labels[slot]));
      if(r){const civ=names[r.save.p[0]?.c]||'Sefer';
        const date=r.stamp?new Date(r.stamp).toLocaleString('tr-TR'):'Eski kayıt';
        text.append(make('small',null,civ+' · '+playtime(r.save.time)+' · '+date));
      }else text.append(make('small',null,'Boş kayıt yuvası'));
      card.append(text);
      if(writing){
        const btn=button(r?'Üzerine yaz':'Kaydet',()=>{
          if(r&&btn.dataset.confirm!=='true'){btn.dataset.confirm='true';btn.textContent='Onayla';status.textContent=labels[slot]+' değiştirilecek. Onayla’ya tekrar dokun.';return;}
          if(storeSlot(slot)){byId('infoDialog').close();byId('hint').textContent=labels[slot]+' kaydedildi.';}
          else status.textContent='Tarayıcı kaydı saklayamadı. Depolama alanı veya izinleri kontrol et.';
        },'gold');
        card.append(btn);
      }else{
        const btn=button('Yükle',()=>restore(slot),'gold');btn.disabled=!r;card.append(btn);
      }
      list.append(card);
    }
    c.append(list,status);
  }
  function continueLatest(){
    let latest=order.map(slot=>({slot,rec:readSlot(slot)})).filter(x=>x.rec).sort((a,b)=>b.rec.stamp-a.rec.stamp)[0];
    if(latest)restore(latest.slot);else openSaves(false);
  }
  function openAgeGuide(){
    const c=startScreen('Teknoloji ve çağlar','SEFER REHBERİ');
    const n=['Karanlık Çağ','Feodal Çağ','Krallık Çağı','İmparatorluk Çağı'];
    const list=make('ol','dom-ui10-agegrid');
    for(let i=0;i<n.length;i++){
      const item=make('li');
      item.append(make('strong',null,n[i]),make('small',null,i===0?'Başlangıç çağı':200*i+' gıda, '+100*i+' odun, '+100*i+' altın'));
      const unlocked=Object.keys(ages).filter(k=>ages[k]===i+1);
      if(unlocked.length)item.append(make('small',null,unlocked.join(' · ')));
      list.append(item);
    }
    c.append(list);
    c.append(make('p','dom-ui10-note','Araştırma veya çağ atlamak için seferdeki komut panelini kullan.'));
  }
  function openTechnology(active){
    if(typeof military10Tech==='undefined'||!military10Tech.length){
      openAgeGuide();return;
    }
    const c=startScreen('Teknoloji ağacı','BİLGİ VE İLERLEME');
    const list=make('div','dom-ui10-techgrid');
    const status=make('p','dom-ui10-note');
    status.setAttribute('role','status');
    const keys=['gıda','odun','taş','altın','demir'];
    const visibleTechs=active&&typeof military10TechFor==='function'?military10TechFor(0):military10Tech;
    for(const tech of visibleTechs){
      const row=make('article','dom-ui10-slot');
      const text=make('div');
      const costs=active&&typeof military10ResearchCost==='function'?military10ResearchCost(0,tech.id):tech.cost;
      text.append(make('strong',null,tech.name),make('small',null,tech.desc),
        make('small',null,['','Karanlık','Feodal','Krallık','İmparatorluk'][tech.age]+' Çağ'+(tech.building?' · '+tech.building:'')+' · '+costs.map((x,i)=>x?x+' '+keys[i]:'').filter(Boolean).join(', ')));
      row.append(text);
      if(active){
        const option=military10CanResearch(0,tech.id);
        const b=button(option.ok?'Araştır':option.reason,()=>{
          const result=military10Research(0,tech.id);
          if(result.ok){openTechnology(true);byId('techStatus10').textContent=tech.name+' araştırıldı.';}
          else status.textContent=result.reason||'Bu teknoloji araştırılamadı.';
        },'gold');
        b.disabled=!option.ok;row.append(b);
      }
      list.append(row);
    }
    status.id='techStatus10';c.append(list,status);
  }
  function profileContent(photo, profile){
    const block=make('div','dom-ui10-civ');
    const details=make('div','dom-ui10-civtext');
    if(profile){
      const badge=make('span','dom-ui10-badge',profile.badge||'◆');
      if(/^#[0-9a-f]{6}$/i.test(profile.color||''))badge.style.backgroundColor=profile.color;
      if(/^#[0-9a-f]{6}$/i.test(profile.trim||''))badge.style.color=profile.trim;
      block.append(badge);
      details.append(make('strong',null,profile.name||''),make('p',null,profile.description||''));
      function line(label, val){const a=Array.isArray(val)?val.join(' · '):val;if(a)details.append(make('small',null,label+' '+a));}
      line('Avantaj:',profile.pros);line('Zayıf yön:',profile.cons);line('Özel birlik:',profile.unique);line('Atlı birlik:',profile.mounted);
    }
    if(photo?.src){const p=make('img');p.alt='Şehir merkezi';p.src=photo.src;block.append(p);}
    block.append(details);return block;
  }
  function openCivilizations(){
    if(typeof military10Profile!=='function')return false;
    const c=startScreen('Medeniyetler','ON FARKLI KRALLIK');
    const list=make('div','dom-ui10-civgrid');
    for(let i=0;i<names.length;i++)list.append(profileContent(imgs?.['center'+i],military10Profile(i)));
    c.append(list);return true;
  }
  function openDiplomacy(){
    const c=startScreen('Diplomasi','DIŞ İLİŞKİLER');
    let target=Number(c.dataset.diplomacyTarget||1);if(!S.p[target])target=1;
    const sc=select('target10',S.p.slice(1).map((p,i)=>[i+1,names[p.c]]),String(target));
    sc.onchange=()=>{c.dataset.diplomacyTarget=sc.value;openDiplomacy();};
    c.append(field('Muhatap',sc));
    const state=military10Treaty(0,target),actions=make('div','dom-ui10-diplomacy');
    const globalTruce=Math.max(0,Math.ceil(S.peace-S.time));
    let relation='İlişki: '+state.relation+(state.trade?' · Ticaret açık':' · Ticaret kapalı');
    if(globalTruce)relation+=' · Başlangıç ateşkesi: '+playtime(globalTruce);
    if(state.until>S.time)relation+=' · Geçici ateşkes: '+playtime(state.until-S.time);
    c.append(make('p','dom-ui10-note',relation));
    const result=make('p','dom-ui10-note');result.id='diplomacyResult10';result.setAttribute('role','status');
    const doAction=(action,opts)=>{
      const x=military10Diplomacy(0,target,action,opts);
      openDiplomacy();
      byId('diplomacyResult10').textContent=x.reason||(x.ok?'İlişki güncellendi.':'İşlem yapılamadı.');
    };
    for(const [action,name] of [['war','Savaş ilan et'],['peace','Barış'],['alliance','İttifak'],['trade','Ticaret'],['truce','Geçici ateşkes · 5 dk']]){
      actions.append(button(name,()=>doAction(action,action==='truce'?{seconds:300}:undefined)));
    }
    const gift=make('div','dom-ui10-gift');
    const res=select('giftRes10',['Gıda','Odun','Taş','Altın','Demir'].map((x,i)=>[i,x]),'0');
    const amount=make('input');amount.type='number';amount.min='1';amount.step='1';amount.value='50';
    amount.setAttribute('aria-label','Gönderilecek miktar');
    gift.append(field('Kaynak gönder',res),amount,button('Gönder',()=>{
      const n=Number(amount.value);
      if(!Number.isSafeInteger(n)||n<=0){result.textContent='Pozitif bir tam sayı gir.';return;}
      doAction('send',{resource:Number(res.value),amount:n});
    }));
    c.append(actions,gift,result);
  }
  function openSettings(){
    const c=startScreen('Ayarlar','GÖRÜNTÜ VE SES');
    const q=select('quality9',[['light','Düşük · Canvas'],['auto','Orta · WebGL'],['high','Yüksek · WebGL']],editionQuality);
    q.value=['light','auto','high'].includes(editionQuality)?editionQuality:'auto';
    const description=make('p','dom-ui10-note','Yüksek ayar daha keskin çizim yapar. Akıcılık düşerse Düşük’ü seç.');
    q.onchange=()=>{editionQuality=q.value;try{localStorage.setItem('dominion-gfx',q.value)}catch{};if(byId('game').style.display==='flex')resize();};
    c.append(field('Grafik kalitesi',q),description,make('p','dom-ui10-note','Dokunmatik ekranda iki parmakla, bilgisayarda fare tekerleğiyle yakınlaştır.'));
    if(typeof dominionAudio10!=='undefined'&&typeof dominionAudio10.mount==='function')dominionAudio10.mount(c);
  }
  function openAbout(){
    const c=startScreen('DOMINION','OYUN HAKKINDA');
    c.append(make('p',null,'Orta Çağ’da geçen tek oyunculu bir gerçek zamanlı strateji oyunu. Şehrini kur, kaynaklarını yönet ve keşfettiğin bölgelerde yeni yerleşimler aç.'),
      make('p','dom-ui10-note','Sefer, tarayıcıda oynanır. Kayıtlar bu tarayıcıya ve açtığın site adresine özeldir.'));
  }
  function install(){
    if(byId('formation10'))return;
    const refs={
      controls:byId('commands'), panel:byId('selectionPanel'), landing:byId('landing')?.querySelector('main'),
      start:byId('start'), resources:byId('res')
    };
    if(Object.values(refs).some(x=>!x))return;
    const formation = select('formation10',formations.map(x=>[x,x]),'Dağınık');
    formation.setAttribute('aria-label','Birlik dizilişi');
    formation.setAttribute('title','Hareket emrinde kullanılacak birlik dizilişi');
    try{formation.value=getRaw('dominion-formation-v10')||'Dağınık';}catch{}
    if(!formation.value)formation.value='Dağınık';
    formation.onchange=()=>{
      try{localStorage.setItem('dominion-formation-v10',formation.value)}catch{}
      byId('hint').textContent='Birlik dizilişi: '+formation.value;
    };
    const formLabel=field('Diziliş',formation);formLabel.classList.add('dom-ui10-form');
    refs.controls.append(formLabel);
    window.formation10Choice=()=>formation.value||'Dağınık';
    const setup=make('div','dom-ui10-setup');
    setup.append(field('Başlangıç kaynakları',select('startResources10',[['az','Kıt'],['normal','Dengeli'],['bol','Bol']],'normal')),
      field('Oyuncu başına nüfus sınırı', select('popCap10',[['50','50'],['100','100'],['150','150'],['200','200']],'100')));
    refs.start.before(setup);
    const mainButtons=make('div','dom-ui10-menu-secondary');
    mainButtons.append(button('Kayıtlı oyunlar',()=>openSaves(false)),button('Teknoloji ağacı',()=>openTechnology(false)),button('Oyun hakkında',openAbout));
    refs.landing.append(mainButtons);
    const oldCivClick=byId('civMenu').onclick;
    byId('civMenu').onclick=e=>{if(!openCivilizations())oldCivClick?.(e);};
    const civSelect=byId('civ'),oldCivChange=civSelect.onchange;
    const addProfile=()=>{if(typeof military10Profile!=='function')return; const el=byId('civPreview'),old=el.querySelector('.dom-ui10-civ');
      old?.remove();el.append(profileContent(null,military10Profile(Number(civSelect.value))));};
    civSelect.onchange=e=>{oldCivChange?.(e);addProfile();};addProfile();
    const oldTech=byId('tech').onclick;
    byId('tech').onclick=e=>{if(typeof military10Tech==='undefined')oldTech?.(e);else openTechnology(true);};
    const diplomacy=byId('diplomacy').onclick;
    byId('diplomacy').onclick=e=>{if(typeof military10Diplomacy==='function'&&typeof military10Treaty==='function')openDiplomacy();else diplomacy?.(e);};
    byId('settingMenu').onclick=openSettings;
    byId('save').onclick=()=>openSaves(true);
    byId('load').onclick=()=>openSaves(false);
    byId('continueMenu').onclick=continueLatest;
    const originalExit=byId('exit').onclick;
    byId('exit').onclick=e=>{if(validate(S))storeSlot('auto');originalExit?.(e);};
    byId('speed').onclick=()=>{
      const speeds=[0.5,1,2,3], pos=speeds.indexOf(mult);
      mult=speeds[(pos+1)%speeds.length];byId('speed').textContent=mult.toLocaleString('tr-TR')+'×';
    };
    const portrait=make('img','dom-ui10-portrait');portrait.alt='';portrait.id='portrait10';portrait.hidden=true;
    refs.panel.prepend(portrait);
    const pill=make('div','dom-ui10-stats');pill.id='stats10';refs.panel.append(pill);
    const work=make('div','dom-ui10-work');work.id='work10';work.setAttribute('aria-label','Çalışan köylüler');refs.panel.append(work);
    const setupButtons=refs.start.parentElement;setupButtons.classList.add('dom-ui10-setup-controls');
    refs.controls.querySelectorAll('button').forEach(btn=>{const label=btn.textContent.trim();btn.title=label;});
    const old=updateHUD;
    let last=0,lastSelected='',lastImage='';
    updateHUD=function(){
      old();
      const now=performance.now(), sig=sel.join(',');
      if(now-last<170&&sig===lastSelected)return;
      last=now;lastSelected=sig;
      const selected=sel.length===1?S.u.find(x=>x.id===sel[0])||S.b.find(x=>x.id===sel[0])||S.r.find(x=>x.id===sel[0]):null;
      if(selected){
        const unit=selected.k!==undefined&&selected.progress===undefined;
        const role=unit&&typeof military10Stats==='function'?military10Stats(selected)?.role:'';
        let icon=()=>{if(['Köylü','Balıkçı'].includes(selected.t))return 'laborer';
          if(['cavalry','mountedRanged'].includes(role)||['Süvari','Sipahi','Katafrakt'].includes(selected.t))return 'horseman';
          if(['ranged','archer'].includes(role)||selected.t==='Okçu')return 'bowman';
          return 'spearman';};
        const maybe=unit?{key:icon()}:typeof editionArt==='function'&&editionArt(selected);
        const texture=maybe&&typeof editionAsset==='function'?editionAsset(maybe.key):null;
        const base=typeof asset==='function'?imgs[asset(selected)]:null;
        const img=(texture||base)?.src||'';
        if(img!==lastImage){lastImage=img;if(img)portrait.src=img;else portrait.removeAttribute('src');}
        portrait.hidden=!img;
        const vals=[];
        if(Number.isFinite(selected.hp))vals.push(['Can',format.format(Math.max(0,selected.hp))+'/'+format.format(selected.max)]);
        if(selected.qty!==undefined)vals.push(['Rezerv',format.format(selected.qty)+'/'+format.format(selected.max)]);
        if(selected.progress!==undefined&&selected.progress<1)vals.push(['İnşaat','%'+Math.floor(selected.progress*100)]);
        if(selected.queue?.length)vals.push(['Sıra',selected.queue.map(q=>q.t+' '+Math.ceil(q.left)+' sn').join(' · ')]);
        if(selected.k!==undefined&&selected.progress===undefined&&typeof military10Stats==='function'){
          const stats=military10Stats(selected)||{};
          const atk=stats.attack??stats.damage??stats.atk, armor=stats.armor??stats.defense;
          if(Number.isFinite(atk))vals.push(['Saldırı',format.format(atk)]);
          if(Number.isFinite(armor))vals.push(['Zırh',format.format(armor)]);
          if(Number.isFinite(stats.range))vals.push(['Menzil',format.format(stats.range)]);
        }
        if(Number.isFinite(selected.carry)&&selected.carry>0)vals.push(['Yük',format.format(selected.carry)]);
        if(selected.ecoField){const f=selected.ecoField, phase=typeof economy10FieldLabel==='undefined'?f.phase:economy10FieldLabel[f.phase];
          vals.push([phase,f.crop]);if(f.remaining>0)vals.push(['Hasat',format.format(f.remaining)]);}
        if(selected.ecoHerd){const h=selected.ecoHerd;vals.push(['Hayvan',h.count],['Yem',h.feed]);
          for(const [key,label] of [['milk','Süt'],['eggs','Yumurta'],['meat','Et']])if(h.stock?.[key]>0)vals.push([label,format.format(h.stock[key])]);}
        renderFacts(pill,vals);
      }else{portrait.hidden=true;renderFacts(pill,[]);}
      const count=Object.create(null),targets=new Map();
      for(const a of S.r)targets.set(a.id,a);
      for(const a of S.b)targets.set(a.id,a);
      let inactive=0;
      for(const u of S.u){
        if(u.k!==0||!['Köylü','Balıkçı'].includes(u.t))continue;
        const target=targets.get(u.job)||targets.get(u.target);
        const label=resourceJobs[target?.t]||(target?.progress<1?'İnşa':null);
        if(label)count[label]=(count[label]||0)+1;else if(!u.target&&!u.auto&&dist(u,{x:u.tx,y:u.ty})<.4)inactive++;
      }
      if(S.p?.[0]?.eggs>0)count['Yumurta']=format.format(S.p[0].eggs);
      renderFacts(work,[['Boşta',inactive],...Object.entries(count)]);
    };
    const maybeAutosave=()=>{const now=performance.now();if(now-lastAutosave>=25000&&validate(S)&&byId('game').style.display==='flex'){
      lastAutosave=now;storeSlot('auto');
    }};
    setInterval(maybeAutosave,2500);
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&validate(S)&&byId('game').style.display==='flex')storeSlot('auto');});
    window.addEventListener('pagehide',()=>{if(validate(S)&&byId('game').style.display==='flex')storeSlot('auto');});
  }
  function renderFacts(el, data){
    const sig=JSON.stringify(data);if(el.dataset.sig===sig)return;
    el.dataset.sig=sig;el.replaceChildren(...data.map(([label,value])=>{
      const x=make('span','dom-ui10-fact');x.append(make('b',null,String(value)),document.createTextNode(' '+label));return x;
    }));
  }

  install();
})();
