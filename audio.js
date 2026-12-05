/* DOMINION: original procedural score and field recordings inspired sound design.
   No recordings, network requests or third-party audio libraries. */
(() => {
 'use strict';
 const $id=id=>document.getElementById(id);
 const key='dominion-audio-10';
 const defaults={music:.32, ambience:.28, effects:.53};
 let settings={...defaults};
 try {
   const stored=JSON.parse(localStorage.getItem(key)||'{}');
   for (const k in defaults)if(Number.isFinite(stored[k]))settings[k]=Math.max(0,Math.min(1,stored[k]));
 }catch{}
 const menuScale=[0,2,3,5,7,9,10], f=(d)=>146.8324*2**((menuScale[(d%7+7)%7]+12*Math.floor(d/7))/12);
 // D Dorian, every duration is expressed in eighth-note beats.
 const themes=[
   [[0,2],[2,1],[3,1],[4,2],[3,1],[2,1]], [[1,2],[3,1],[4,1],[5,2],[4,1],[3,1]],
   [[2,3],[0,1],[1,2],[2,2]], [[4,2],[3,1],[2,1],[1,1],[-1,1],[0,2]],
   [[0,2],[3,2],[4,3],[5,1]], [[6,2],[5,1],[4,1],[3,3],[2,1]],
   [[1,2],[2,1],[3,2],[2,1],[1,2]], [[0,3],[-1,1],[0,4]]
 ];
 const roots=[0,-1,-2,0,0,3,-1,0];
 let ctx,buses,master,bed,stream,bedGain,riverGain,noise,phrase=0,nextPhrase=0,active=false,lastEvent=-Infinity;
 const nextForType=Object.create(null);
 const num=(v,min,max)=>Math.max(min,Math.min(max,v));
 const scene=()=>{
   const game=$id('game');
   if (!game || !game.getClientRects().length || typeof S==='undefined'||!S)return 'menu';
   return typeof paused!=='undefined'&&paused?'paused':'game';
 };
 function gainTo(node,value,seconds=.09) {
   if (!ctx||!node)return;
   const p=node.gain,now=ctx.currentTime;
   p.cancelScheduledValues(now);
   p.setTargetAtTime(value,now,seconds);
 }
 function oscillator(time,duration,hz,type,amp,bus,attack=.012,endHz=hz) {
   const o=ctx.createOscillator(),g=ctx.createGain();
   o.type=type;o.frequency.setValueAtTime(hz,time);
   if(hz!==endHz)o.frequency.exponentialRampToValueAtTime(Math.max(12,endHz),time+duration);
   g.gain.setValueAtTime(.0001,time);
   g.gain.exponentialRampToValueAtTime(Math.max(.0002,amp),time+attack);
   g.gain.exponentialRampToValueAtTime(.0001,time+duration);
   o.connect(g);g.connect(bus);o.start(time);o.stop(time+duration+.025);
 }
 function makeNoise(seconds,smooth) {
   const b=ctx.createBuffer(1,Math.floor(ctx.sampleRate*seconds),ctx.sampleRate), data=b.getChannelData(0);
   let deterministic=13579, prior=0;
   for(let i=0;i<data.length;i++){
     deterministic=(Math.imul(deterministic,1664525)+1013904223)>>>0;
     const n=deterministic/4294967296*2-1;
     prior=prior*smooth+n*(1-smooth);
     const edge=Math.min(1,i/(ctx.sampleRate*.04),(data.length-1-i)/(ctx.sampleRate*.04));
     data[i]=prior*edge;
   }
   return b;
 }
 function branch(buffer,frequency,Q,kind,level,dest) {
   const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
   src.buffer=buffer;src.loop=true;
   filter.type=kind;filter.frequency.value=frequency;filter.Q.value=Q;
   gain.gain.value=level;src.connect(filter);filter.connect(gain);gain.connect(dest);src.start();
   return [src,gain];
 }
 function noisePulse(t,duration,hz,Q,amp,kind='bandpass',attack=.007) {
   const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
   source.buffer=noise;filter.type=kind;filter.frequency.value=hz;filter.Q.value=Q;
   gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(Math.max(amp,.0002),t+attack);
   gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
   source.connect(filter);filter.connect(gain);gain.connect(buses.effects);
   source.start(t,Math.random()*.45,duration);source.stop(t+duration+.01);
 }
 const fx={
   select:t=>oscillator(t,.101,535,'sine',.13,buses.effects,.006,430),
   menu:t=>{oscillator(t,.19,260,'triangle',.085,buses.effects);oscillator(t+.048,.22,389.4,'sine',.088,buses.effects);},
   chop:t=>{noisePulse(t,.13,640,.7,.55);oscillator(t,.12,143,'triangle',.23,buses.effects,.006,69);},
   mine:t=>{noisePulse(t,.12,2450,.8,.56);oscillator(t,.26,1410,'sine',.11,buses.effects,.006,1000);oscillator(t,.17,2200,'sine',.07,buses.effects);},
   build:t=>{noisePulse(t,.115,1120,.7,.47);oscillator(t,.13,177,'triangle',.17,buses.effects,.006,105);},
   hoof:t=>{for(const d of [0,.086]){noisePulse(t+d,.09,448,.7,.44);oscillator(t+d,.085,92,'triangle',.19,buses.effects,.005,49);}},
   bow:t=>{noisePulse(t,.18,2180,.95,.45,'highpass',.008);oscillator(t,.16,227,'triangle',.16,buses.effects,.006,95);},
   melee:t=>{noisePulse(t,.16,2600,1.1,.54);oscillator(t,.28,970,'sine',.18,buses.effects,.006,830);},
   water:t=>noisePulse(t,.25,920,.6,.26,'lowpass',.025),
   forage:t=>noisePulse(t,.095,1800,1.8,.20,'bandpass',.012)
 };
 function effect(name,when=0) {
   if(!active||!ctx||ctx.state!=='running'||document.hidden||!fx[name]||settings.effects<.005)return false;
   if(scene()!=='game'&&!['menu','select'].includes(name))return false;
   const t=ctx.currentTime+Math.max(.006,when);
   if(t-lastEvent<.04||t<(nextForType[name]||0))return false;
   lastEvent=t;nextForType[name]=t+(name==='hoof'?.30:.14);fx[name](t);
   return true;
 }
 function sequence(t) {
   const beat=scene()==='game'?.36:.42, i=phrase++%themes.length, root=roots[i];
   let cursor=0;
   for(const [note,beats] of themes[i]){
     const at=t+cursor*beat,hz=f(note+7);
     if(settings.music>.005){
       oscillator(at,beats*beat*.86,hz,'sine',.043,buses.music,.041,hz*1.002);
       oscillator(at+.009,Math.min(.52,beats*beat*.81),hz,'triangle',.033,buses.music,.012,hz*.999);
       oscillator(at+.02,Math.min(.26,beats*beat*.67),hz*2,'sine',.014,buses.music,.008);
     }
     cursor+=beats;
   }
   for(const beatNo of [0,2,4,6]){
     const hz=f(root+[0,4,2,4][beatNo/2]-7),at=t+beatNo*beat;
     if(settings.music>.005){
       oscillator(at,.52,hz,'triangle',.070,buses.music,.013);
       oscillator(at,.27,hz*2,'sine',.026,buses.music,.005);
     }
   }
   return t+8*beat;
 }
 function levels() {
   if(!ctx)return;
   const state=scene(),hidden=document.hidden;
   gainTo(master,hidden?0:.63);
   gainTo(buses.music,settings.music*(state==='paused'?.22:1));
   gainTo(buses.ambience,state==='game'?settings.ambience:state==='menu'?settings.ambience*.38:0);
   gainTo(buses.effects,settings.effects);
 }
 function wake() {
   if(!ctx){
     const AC=window.AudioContext||window.webkitAudioContext;
     if(!AC)return;
     try {
       ctx=new AC();
       master=ctx.createGain();master.gain.value=.63;master.connect(ctx.destination);
       buses=Object.fromEntries(Object.keys(defaults).map(k=>{const g=ctx.createGain();g.connect(master);return [k,g];}));
       noise=makeNoise(2,.05);
       const air=makeNoise(5,.88),ripple=makeNoise(3,.43);
       [bed,bedGain]=branch(air,380,.41,'lowpass',1.2,buses.ambience);
       [stream,riverGain]=branch(ripple,820,.46,'lowpass',.13,buses.ambience);
       active=true;
     }catch{active=false;return;}
   }
   levels();
   if(!document.hidden&&ctx.state!=='running')ctx.resume().catch(()=>{});
 }
 let lastScene='',nextBird=0,lastAction=-1,activityCursor=0;
 function frame() {
   if(!active||!ctx||ctx.state!=='running')return;
   const t=ctx.currentTime,state=scene();
   if(state!==lastScene){lastScene=state;levels();}
   if(document.hidden)return;
   if(state!=='paused'&&nextPhrase<t+.18)nextPhrase=sequence(Math.max(t+.1,nextPhrase));
   if(state==='game'&&typeof S!=='undefined'&&S){
     const far=typeof riverX==='function'&&typeof cam!=='undefined'?Math.abs(cam.x-riverX(cam.y)):500;
     const near=num(1-far/20,0,1);
     gainTo(riverGain,.13+near*.8,.33);
     gainTo(bedGain,.8+(1-near)*.65,.38);
     if(t>nextBird){
       const q=t+.025, hz=1400+Math.random()*700;
       if(settings.ambience>.005){
         oscillator(q,.09,hz,'sine',.038,buses.ambience,.029,hz*1.35);
         oscillator(q+.135,.17,hz*1.15,'sine',.026,buses.ambience,.044,hz*.85);
       }
       nextBird=t+5+Math.random()*10;
     }
     if(t-lastAction<.34)return;
     lastAction=t;
     readActivity();
   }
 }
 function readActivity(){
   const units=S.u||[], left=typeof cam!=='undefined'?cam.x:0,top=typeof cam!=='undefined'?cam.y:0, fog=typeof fogAt==='function'?fogAt:null;
   const locally=u=>Math.abs(u.x-left)<13&&Math.abs(u.y-top)<13&&(u.k===0||!fog||fog(u.x,u.y)===2);
   if(!units.length)return;
   const entries=new Map();
   for(const collection of [S.r||[],S.b||[],units])for(const item of collection)entries.set(item.id,item);
   for(let i=0;i<units.length;i++){
     const u=units[(i+activityCursor)%units.length];
     if(!locally(u))continue;
     let type='';
     const tr=entries.get(u.target),dx=tr?tr.x-u.x:0,dy=tr?tr.y-u.y:0,dist=Math.hypot(dx,dy);
     if(u.arrowUntil>S.time)type='bow';
     if(!type&&u.k===0&&tr&&dist<1.75&&['Köylü','Balıkçı'].includes(u.t)){
       if(tr.t==='Odun')type='chop';
       else if(['Taş','Altın','Demir'].includes(tr.t))type='mine';
       else if(tr.progress<1)type='build';
       else if(tr.t==='Balık')type='water';
       else if(tr.t==='Gıda')type='forage';
     }
     if(!type&&/Süvari|Sipahi|Katafrakt|Şövalye|Atlı/.test(u.t)&&Math.hypot((u.prevX??u.x)-u.x,(u.prevY??u.y)-u.y)>.045)type='hoof';
     if(!type&&tr&&tr.k!==undefined&&tr.k!==u.k&&dist<1.5&&typeof hostile==='function'&&hostile(u.k,tr.k))type='melee';
     if(type&&effect(type)){activityCursor=(activityCursor+i+1)%units.length;return;}
   }
 }
 function set(name,value) {
   if(!(name in defaults)||!Number.isFinite(value))return false;
   settings[name]=num(value,0,1);
   try{localStorage.setItem(key,JSON.stringify(settings));}catch{}
   levels();return true;
 }
 function mount(node) {
   if(!node||node.querySelector('[data-dom-audio10]'))return;
   const section=document.createElement('fieldset');section.dataset.domAudio10='1';
   section.style.cssText='display:grid;gap:.75rem;margin:1rem 0;padding:.85rem;border:1px solid #ad8c5b;';
   const title=document.createElement('legend');title.textContent='Ses';section.append(title);
   const labels={music:'Müzik', ambience:'Ortam sesi',effects:'Efektler'};
   for(const k of Object.keys(defaults)){
     const label=document.createElement('label');label.style.cssText='display:grid;grid-template-columns:minmax(6rem,1fr) minmax(5rem,9rem) 3rem;align-items:center;gap:.65rem;';
     const name=document.createElement('span');name.textContent=labels[k];
     const slider=document.createElement('input');slider.type='range';slider.min='0';slider.max='100';slider.step='1';slider.id='audio10-'+k;slider.value=String(Math.round(settings[k]*100));
     slider.style.accentColor='#d5ac69';
     const number=document.createElement('output');number.textContent=slider.value+'%';number.htmlFor=slider.id;
     slider.addEventListener('input',()=>{set(k,Number(slider.value)/100);number.textContent=slider.value+'%';});
     label.append(name,slider,number);section.append(label);
   }
   node.append(section);
 }
 document.addEventListener('click',e=>{
   wake();
   const id=e.target?.closest?.('button,canvas')?.id;
   if(id==='settingMenu')setTimeout(()=>mount($id('infoContent')),0);
   if(id==='cv')effect('select');
   else if(id)effect('menu');
 },{capture:true});
 document.addEventListener('keydown',wake,{capture:true});
 document.addEventListener('visibilitychange',()=>{
   levels();
   if(!ctx)return;
   if(document.hidden){ctx.suspend().catch(()=>{});}
   else if(active){ctx.resume().catch(()=>{});nextPhrase=ctx.currentTime+.15;}
 });
 // A single small scheduler; simulation remains authoritative and does not depend on sound.
 setInterval(frame,132);
 window.dominionAudio10=Object.freeze({mount,set,effect,wake,
   state:()=>({active,context:ctx?.state||'not-started',settings:{...settings}})});
})();
