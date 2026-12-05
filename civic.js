/* Small but mechanically distinct civic buildings; stats and cost are save-compatible. */
Object.assign(costs,{'Kütüphane':[0,130,45,25,0],'Çeşme':[0,40,55,0,0]});
Object.assign(ages,{'Kütüphane':3,'Çeşme':2,'Hastane':2,'Saray':3});
for(const t of ['Kütüphane','Çeşme'])if(!categories.Sosyal.includes(t))categories.Sosyal.push(t);
const buildCivic10=buildTime;
buildTime=function(t){return ({Hastane:42,Han:28,Meydan:23,Saray:82,'Kütüphane':42,'Çeşme':23})[t]||buildCivic10(t);};
const civic10Building=building;
building=function(t,x,y,k){
 const b=civic10Building(t,x,y,k),hp={Ev:235,Kışla:420,'Oduncu kampı':250,'Maden kampı':280,'Gıda deposu':245,'Değirmen':290,'Çiftlik':135,Han:280,Meydan:320,'Çeşme':210,'Kütüphane':380,Hastane:400,Saray:810,Kale:1250,Kule:570,Liman:460,'Askerî liman':600,'Sur':680,'Şehir kapısı':765};
 if(hp[t])b.hp=b.max=hp[t];return b;
};
const ageCivic10=advance;
function civic10Prerequisites(k){
 const p=S.p[k],built=S.b.filter(b=>b.k===k&&b.progress>=1).map(b=>b.t);
 if(p.age===1&&!built.some(t=>['Kışla','Değirmen'].includes(t)))return 'Feodal Çağ için tamamlanmış bir kışla veya değirmen gerekli.';
 if(p.age===2&&new Set(built.filter(t=>['Pazar','Okçuluk merkezi','Ahır','Demirci','İbadethane'].includes(t))).size<2)return 'Krallık Çağı için iki Feodal yapı gerekli.';
 if(p.age===3&&(!built.includes('Üniversite')||!Object.values(p.tech10??{}).some(Boolean)))return 'İmparatorluk Çağı için üniversite ve en az bir araştırma gerekli.';
 return '';
}
advance=function(k){
 const hint=civic10Prerequisites(k);
 if(hint){if(!k)$('hint').textContent=hint;return false;}
 return ageCivic10(k);
};
$('age').onclick=()=>{if(!advance(0)&&!civic10Prerequisites(0))$('hint').textContent=S.p[0].age>=4?'Son çağdasın.':'Çağ atlamak için kaynakların yetersiz.';};
const civicTech10=military10ResearchCost;
military10ResearchCost=function(k,id){
 const base=civicTech10(k,id);
 return S?.b.some(b=>b.k===k&&b.t==='Kütüphane'&&b.progress>=1)?base.map(v=>Math.ceil(v*.9)):base;
};
const civicMenu10=buildingMenu;
buildingMenu=function(b){
 if(b.k===0&&b.progress>=1&&b.t==='Şehir kapısı'){
  return choices([b.open?'Kapıyı kapat':'Kapıyı aç'],()=>{b.open=!b.open;$('hint').textContent=b.open?'Kapı açık.':'Kapı kapalı.';buildingMenu(b);});
 }
 if(b.k===0&&b.progress>=1&&b.t==='Meydan'){
  return choices(['Yerleşimi topla','Meydanın işlevi'],label=>{
   if(label==='Meydanın işlevi'){$('hint').textContent='Meydan, çalışan köylülerin işini bozmadan boşta kalanları toplar.';return;}
   const u=S.u.filter(u=>u.k===0&&u.t==='Köylü'&&!u.target&&!u.auto);
   for(let j=0;j<u.length;j++){const p=navigation10Goal({x:b.x+2,y:b.y+2},j,u.length,'Dağınık');u[j].tx=p.x;u[j].ty=p.y;}
   $('hint').textContent=u.length+' boşta köylü meydana çağrıldı.';
  });
 }
 return civicMenu10(b);
};
const civicStep10=step;
step=function(dt){
 civicStep10(dt);
 if(Math.floor((S.time-dt)/1)===Math.floor(S.time/1))return;
 const hubs=S.b.filter(b=>b.progress>=1&&['Hastane','Han','Çeşme','Saray'].includes(b.t));
 for(const b of hubs){
  const p=S.p[b.k];
  if(b.t==='Hastane'){
    for(const u of S.u)if(u.k===b.k&&u.hp<u.max&&dist(u,b)<5.8)u.hp=Math.min(u.max,u.hp+4);
  }else if(b.t==='Han'){
    for(const u of S.u)if(u.k===b.k&&u.t==='Ticaret kervanı'&&u.hp<u.max&&dist(u,b)<6.2)u.hp=Math.min(u.max,u.hp+2);
  }else if(S.living10?.stress){
    if(p.r[0]>0)p.morale=Math.min(b.t==='Saray'?100:98,(p.morale??80)+(b.t==='Saray'?.12:.06));
  }
 }
};
