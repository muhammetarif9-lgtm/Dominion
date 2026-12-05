/* AI uses the same costs, work orders and queues as the player; never injects resources. */
function ai10Order(k,b,t,wide=false){
 const R=wide?14:9.6;
 for(let j=0;j<22;j++){
  const a=(S.time*.05+k*1.65+j*2.39996),d=4.1+(j%7)/6*(R-4.1);
  const p={x:b.x+Math.cos(a)*d,y:b.y+Math.sin(a)*d};
  if(p.x<3||p.y<3||p.x>N-3||p.y>N-3||S.r.some(r=>r.qty>0&&r.t!=='Balık'&&dist(r,p)<2))continue;
  if(place(t,p,k))return true;
 }
 return false;
}
function ai10Act(){
 const difficulty=S.diff, budget=[9,15,23][difficulty]||15;
 for(let k=1;k<S.p.length;k++){
   const p=S.p[k], own=S.b.filter(b=>b.k===k), center=own.find(b=>b.t==='Merkez'&&b.progress>=1);
   if(!center){p.alive=false;continue;}
   const units=S.u.filter(u=>u.k===k),workers=units.filter(u=>u.t==='Köylü');
   const economy=[['Gıda','Av'],['Odun'],['Taş'],['Altın'],['Demir']], carry=[];
   economy.forEach((types,i)=>{carry[i]=workers.filter(w=>types.includes(w.preferred)).length;});
   const desired=[5,4,2,3,1], funds=[340,300,150,200,100];
   for(const u of workers.filter(w=>!w.target&&!w.ecoFarmId&&!w.carry)){
    let best=null,weight=-Infinity;
    for(let i=0;i<economy.length;i++){
      const types=economy[i];
      const found=S.r.filter(r=>r.qty>0&&types.includes(r.t)&&dist(u,r)<(i===4?(difficulty===2?88:68):difficulty===2?56:42))
       .sort((a,b)=>dist(u,a)-dist(u,b))[0];
      if(!found)continue;
      const need=(funds[i]-p.r[i])/funds[i]+(desired[i]-carry[i])*.31-dist(u,found)*.014;
      if(need>weight){weight=need;best={found,i};}
    }
    if(best){u.auto=true;u.preferred=best.found.t;u.target=best.found.id;carry[best.i]++;}
   }
   const has=t=>own.some(b=>b.t===t);
   if(!own.some(o=>o.progress<1)){
    const list=[];
    if(pop(k)>=cap(k)-3&&cap(k)<(S.popLimit||100))list.push('Ev');
    if(!has('Oduncu kampı'))list.push('Oduncu kampı');
    if(!has('Kışla'))list.push('Kışla');
    if(!has('Çiftlik'))list.push('Çiftlik');
    if(!has('Maden kampı')&&p.age>=2)list.push('Maden kampı');
    if(!has('Demirci')&&p.age>=2)list.push('Demirci');
    if(!has('Okçuluk merkezi')&&p.age>=2)list.push('Okçuluk merkezi');
    if(!has('Ahır')&&p.age>=2)list.push('Ahır');
    if(!has('Kule')&&p.age>=2)list.push('Kule');
    if(!has('Hayvan çiftliği')&&p.age>=2)list.push('Hayvan çiftliği');
    if(!has('Pazar')&&p.age>=2)list.push('Pazar');
    if(!has('Kale')&&p.age>=3)list.push('Kale');
    if(!has('Üniversite')&&p.age>=3)list.push('Üniversite');
    for(const t of list)if(ai10Order(k,center,t,['Maden kampı','Oduncu kampı'].includes(t)))break;
   }
   if(p.age<4&&S.time>(55+(2-difficulty)*30)*p.age&&p.r[0]>=200*p.age+60)advance(k);
   if(own.some(b=>b.t==='Demirci'&&b.progress>=1)&&p.age>=2&&typeof military10Research==='function'&&typeof military10Tech!=='undefined'){
    const keys=Array.isArray(military10Tech)?military10Tech.map(x=>x.id):Object.keys(military10Tech);
    for(const key of keys)if(military10Research(k,key))break;
   }
   if(workers.length<budget)train('Köylü',k);
   const army=units.filter(u=>!['Köylü','Balıkçı','Ticaret kervanı','Ticaret gemisi','Şifacı'].includes(u.t));
   if(army.length<[9,20,36][difficulty]&&workers.length>=5){
    const order=difficulty===0?['Piyade','Mızraklı','Okçu']:['Özel','Okçu','Mızraklı','Süvari','Piyade'];
    const off=Math.floor(S.time/6+k)%order.length;
    for(let j=0;j<order.length;j++)if(train(order[(off+j)%order.length],k))break;
   }
   if(S.time>=S.peace&&army.length>=[6,9,12][difficulty]){
    const attacking=S.b.filter(o=>hostile(k,o.k)&&o.t==='Merkez').sort((x,y)=>dist(center,x)-dist(center,y))[0];
    if(attacking)for(const u of army.filter(w=>!w.target).slice(0,Math.max(1,army.length-2)))u.target=attacking.id;
   }
 }
}
