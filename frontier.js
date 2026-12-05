/* Field orders and optional world events. No background service required. */
const deathMarks10=[];
function fall10(u){
 if(!u||u.t==='Ticaret gemisi'||u.t==='Ticaret kervanı')return;
 deathMarks10.push({...u,at:S.time,game:S});
 if(deathMarks10.length>80)deathMarks10.shift();
}
function militaryOrderUnits10(){return S?.u.filter(u=>u.k===0&&sel.includes(u.id)&&!['Köylü','Balıkçı','Kervan','Şifacı','Ticaret gemisi'].includes(u.t))??[];}
let fieldOrder10=null, fieldStart10=null;
const orders10=document.createElement('button');orders10.id='fieldOrders10';orders10.textContent='Birlik emirleri';$('commands').append(orders10);
orders10.onclick=()=>{
 const units=militaryOrderUnits10();if(!units.length){$('hint').textContent='Önce birlik seç.';return;}
 choices(['Saldır','Savun','Devriye','Konumu koru','Geri çekil'],order=>{
   if(order==='Konumu koru'||order==='Savun'||order==='Geri çekil')dispatchField10(order,units,null);
   else{fieldOrder10=order;$('hint').textContent=order==='Saldır'?'Gördüğün düşman birimine veya binasına dokun.':'Devriye dönüş noktasına dokun.';}
   $('choices').replaceChildren();resize();
 });
};
function dispatchField10(order,units,p){
 const m={Saldır:'attack',Savun:'guard',Devriye:'patrol','Konumu koru':'hold','Geri çekil':'retreat'};
 if(order==='Devriye'&&!p)return;
 military10Order(units.map(u=>u.id),m[order],order==='Devriye'?p:null);
 if(order==='Saldır'&&p){
   const target=[...S.b,...S.u].filter(t=>t.k!==0&&hostile(0,t.k)&&fogAt(t.x,t.y)===2&&dist(t,p)<3.2).sort((a,b)=>dist(a,p)-dist(b,p))[0];
   if(target)for(const u of units)u.target=target.id;
 }
 $('hint').textContent=order==='Saldır'&&!units.some(u=>u.target)?'Görüşte hedef yok ya da ateşkes sürüyor.':order+' emri verildi.';
}
cv.addEventListener('pointerdown',e=>{if(fieldOrder10)fieldStart10={id:e.pointerId,x:e.clientX,y:e.clientY};},true);
cv.addEventListener('pointerup',e=>{
 if(!fieldOrder10||fieldStart10?.id!==e.pointerId||Math.hypot(e.clientX-fieldStart10.x,e.clientY-fieldStart10.y)>12)return;
 const spot=coordinates(e),p=inv(spot.x,spot.y),order=fieldOrder10;
 fieldOrder10=null;fieldStart10=null;dispatchField10(order,militaryOrderUnits10(),p);
 e.stopImmediatePropagation();down=null;
 // The pinch wrapper has also seen pointerdown; it listens to lostpointercapture.
},true);
const stopPrior10=$('stop').onclick;
$('stop').onclick=()=>{for(const u of S.u.filter(u=>sel.includes(u.id))){delete u.order10;}fieldOrder10=null;stopPrior10();};
const extraOptions10=document.createElement('fieldset');extraOptions10.id='livingWorld10';
extraOptions10.innerHTML='<legend>Yaşayan dünya</legend><label><input id="seasons10" type="checkbox"> Mevsimler</label><label><input id="daytime10" type="checkbox"> Gece ve gündüz</label><label><input id="stress10" type="checkbox"> Kıtlık ve moral</label>';
$('menu').querySelector('.setup section')?.insertBefore(extraOptions10,$('start'));
const frontStart10=newgame;
newgame=function(){frontStart10();if(S&&$('game').style.display==='flex')S.living10={seasonal:$('seasons10').checked,day:$('daytime10').checked,stress:$('stress10').checked};};
const fieldStep10=step;
step=function(dt){
 fieldStep10(dt);
 if(S.living10?.stress&&Math.floor((S.time-dt)/15)!==Math.floor(S.time/15)){
  for(let k=0;k<S.p.length;k++){
   const p=S.p[k],users=S.u.filter(u=>u.k===k).length,need=users*.42;
   if(p.r[0]>=need){p.r[0]-=need;p.morale=Math.min(100,(p.morale||75)+4);}
   else{p.r[0]=0;p.morale=Math.max(24,(p.morale||75)-9);if(k===0)$('hint').textContent='Kıtlık: Gıda stoğu tükendi, köy morali düştü.';}
  }
 }
};
const drawAtmosphere10=draw;
draw=function(){
 drawAtmosphere10();
 if(!S.living10)return;
 let opacity=S.living10.day?Math.pow(Math.max(0,-Math.cos(S.time*Math.PI/180)),1.5)*.23:0;
 if(opacity>0){ctx.fillStyle='rgba(19,31,78,'+opacity+')';ctx.fillRect(0,0,cv.width,cv.height);}
 if(S.living10.seasonal){
  const season=Math.floor(S.time/180)%4;
  if(season===2||season===3){ctx.fillStyle=season===3?'rgba(178,206,230,.11)':'rgba(155,91,46,.08)';ctx.fillRect(0,0,cv.width,cv.height);}
 }
};
