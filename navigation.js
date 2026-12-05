/* DOMINION navigation: bounded A*, explicit river crossings and group slots. */
(function () {
  'use strict';
  let scene, grid, boats, occupied, spatial, paths = new WeakMap();
  let clock, mapRefresh, tickBudget, revision = 0, totalB, totalR, crossingRows;
  const SQ = Math.SQRT2, PI2 = Math.PI*2;
  const inBounds = (x,y) => x>=1 && y>=1 && x<=N-1 && y<=N-1;
  const radius = o => o.t==='Sur' ? .75 : o.t==='Kale' ? 1.27 : o.t==='Merkez' ? 1.21 : o.t==='Liman' || o.t==='Askerî liman' ? .77 : o.progress!==undefined ? .82 : o.t==='Odun' ? .55 : .75;
  const naval = u => u.naval === true || ['Balıkçı','Balıkçı teknesi','Savaş gemisi','Ticaret gemisi'].includes(u.t);
  const kind = k => k==='Liman'||k==='Askerî liman';
  const moveOver = t => t==='Çiftlik'||t==='Mera'||t==='Meydan'||t==='Yol';
  const canNavigateWater = (x,y) => water(x,y);
  const crossings = () => [.22,.50,.78].map(f=>Math.round(N*f));
  const ford = (y,list) => list.some(h=>Math.abs(h-y)<=1.15);
  const index = (x,y) => y*(N+1)+x;
  const bucket = (x,y) => Math.floor(x/2)+Math.floor(y/2)*(N+1);
  const any = (x,y,list) => list?.some(o => Math.hypot(x-o.x,y-o.y)<radius(o));
  const buildKey = o => Math.floor(o.x/3)+Math.floor(o.y/3)*(N+1);
  const mapCells = (o,fn) => {
    const r=radius(o), x0=Math.max(1,Math.floor(o.x-r)), y0=Math.max(1,Math.floor(o.y-r));
    for(let x=x0;x<=Math.min(N-1,Math.ceil(o.x+r));x++)
      for(let y=y0;y<=Math.min(N-1,Math.ceil(o.y+r));y++)
        if(Math.hypot(x-o.x,y-o.y)<r+.12)fn(x,y);
  };
  function prepare(){
    if(scene!==S){scene=S;grid=null;clock=undefined;paths=new WeakMap();}
    const time=S.time||0; const generation=Math.floor(time*2);
    if(!grid||mapRefresh!==generation||totalB!==S.b.length||totalR!==S.r.length){
      mapRefresh=generation;totalB=S.b.length;totalR=S.r.length;
      // Retain cached routes unless the navigation geometry actually changed.
      const bld=S.b.filter(o=>o.hp>0&&!moveOver(o.t));
      const trees=S.r.filter(o=>o.qty>0&&(o.t==='Odun'||['Taş','Altın','Demir'].includes(o.t)));
      const signature=bld.map(o=>`${o.id}:${o.t==='Şehir kapısı'&&o.open===true?1:0}`).join('|')+'#'+trees.map(o=>`${o.id}:${o.x.toFixed(1)},${o.y.toFixed(1)}`).join('|');
      if(!grid||prepare.signature!==signature){
        const size=(N+1)*(N+1), cs=crossings();crossingRows=cs;grid=new Uint8Array(size);boats=new Uint8Array(size);occupied=new Map();
        for(let x=1;x<N;x++)for(let y=1;y<N;y++){
          const n=index(x,y), w=canNavigateWater(x,y);
          grid[n]=(!w||ford(y,cs))?1:0;boats[n]=w?1:0;
        }
        for(const o of bld){
          if(kind(o.t)) {
            for(let x=Math.floor(o.x-2);x<=Math.ceil(o.x+2);x++)for(let y=Math.floor(o.y-2);y<=Math.ceil(o.y+2);y++){
              if(inBounds(x,y)&&Math.hypot(o.x-x,o.y-y)<2.5)boats[index(x,y)]=1;
            }
          }
          if(o.t==='Şehir kapısı'&&o.open===true)continue;
          mapCells(o,(x,y)=>grid[index(x,y)]=0);
          const k=buildKey(o), group=occupied.get(k)||[];group.push(o);occupied.set(k,group);
        }
        for(const o of trees){
          mapCells(o,(x,y)=>grid[index(x,y)]=0);
          const k=buildKey(o), group=occupied.get(k)||[];group.push(o);occupied.set(k,group);
        }
        prepare.signature=signature;revision++;
      }
    }
    if(clock!==time){
      clock=time;tickBudget=8;spatial=new Map();
      for(const u of S.u){if(u.hp<=0)continue;const key=bucket(u.x,u.y), list=spatial.get(key)||[];list.push(u);spatial.set(key,list);}
    }
  }
  const continuousOpen = (x,y,u) => {
    if(!inBounds(x,y))return false;
    if(naval(u)){
      if(canNavigateWater(x,y))return true;
      const ix=Math.round(x),iy=Math.round(y);
      return !!boats[index(ix,iy)];
    }
    if(canNavigateWater(x,y)&&!ford(y,crossingRows))return false;
    if(typeof window!=='undefined'&&typeof window.dominionTerrainBlocked==='function'&&window.dominionTerrainBlocked(x,y,u))return false;
    const cx=Math.floor(x/3),cy=Math.floor(y/3);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      if(any(x,y,occupied.get(cx+i+(cy+j)*(N+1))))return false;
    }
    return true;
  };
  function ray(x,y,X,Y,u,skip=0){
    const d=Math.hypot(X-x,Y-y);
    const n=Math.max(1,Math.ceil(d/.39));
    for(let j=1;j<=n;j++){
      const t=j/n;
      if(t*d<skip)continue;
      if(!continuousOpen(x+(X-x)*t,y+(Y-y)*t,u))return false;
    }
    return true;
  }
  const closer=(x,y,X,Y,r)=>{
    const d=Math.hypot(X-x,Y-y);
    return d<=r?{x,y}:{x:X+(x-X)*r/d,y:Y+(y-Y)*r/d};
  };
  const dirs=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,SQ],[-1,1,SQ],[1,-1,SQ],[-1,-1,SQ]];
  class Heap {
    constructor(){this.a=[];}
    push(n,p){
      const a=this.a;let i=a.length; a.push([n,p]);
      while(i>0){const j=(i-1)>>1;if(a[j][1]<=p)break;a[i]=a[j];i=j;}
      a[i]=[n,p];
    }
    pop(){
      const a=this.a,v=a[0],last=a.pop(); if(!a.length)return v;
      let i=0;
      while((2*i+1)<a.length){let j=2*i+1;if(j+1<a.length&&a[j+1][1]<a[j][1])j++;if(a[j][1]>=last[1])break;a[i]=a[j];i=j;}
      a[i]=last;return v;
    }
    get length(){return this.a.length;}
  }
  function plan(u, target, range){
    const pass = naval(u)?boats:grid;
    const sx=Math.round(u.x),sy=Math.round(u.y),q=new Heap();
    // A commanded point inside a wall stops at an adjacent legal cell instead of pushing through.
    const stopRange=Math.max(range+.019,.73);
    const tx=target.x,ty=target.y;
    const near=(x,y)=>Math.max(0,Math.hypot(x-tx,y-ty)-stopRange);
    const cost=new Map(), from=new Map(), closed=new Set();
    const start=index(sx,sy);q.push(start,0);cost.set(start,0);
    let guard=0,best=start,bestD=Infinity;
    while(q.length&&guard<5000){
      const [k]=q.pop();
      if(closed.has(k))continue;closed.add(k);guard++;
      const y=Math.floor(k/(N+1)), x=k%(N+1), d=near(x,y);
      if(pass[k]&&d<bestD){bestD=d;best=k;}
      if(pass[k]&&d<.001)break;
      for(const [dx,dy,w] of dirs){
        const a=x+dx,b=y+dy,n=index(a,b);
        if(!inBounds(a,b)||!pass[n]||closed.has(n))continue;
        if(dx&&dy&&(!pass[index(a,y)]||!pass[index(x,b)]))continue;
        const g=cost.get(k)+w;
        if(g<(cost.get(n)??Infinity)){cost.set(n,g);from.set(n,k);q.push(n,g+near(a,b)*1.18);}
      }
    }
    if(best===start||bestD>3.75)return [];
    const route=[];
    for(let v=best;v!==start&&from.has(v);v=from.get(v))route.push({x:v%(N+1),y:Math.floor(v/(N+1))});
    route.reverse();
    return route;
  }
  function nearUnit(u,x,y){
    const bx=Math.floor(x/2),by=Math.floor(y/2), n=N+1;
    let score=0;
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const v of spatial.get(bx+a+(by+b)*n)||[]){
      if(v===u||naval(v)!==naval(u))continue;
      const d=Math.hypot(v.x-x,v.y-y);
      // A short and soft steering force, not a permanent body-wall.
      if(d<.58)score+=Math.pow(.58-d,1.2)*2.3;
    }
    return score;
  }
  function nudge(u, p, dt, speed){
    const dx=p.x-u.x,dy=p.y-u.y,d=Math.hypot(dx,dy);
    if(d<.023)return false;
    const step=Math.min(d,dt*speed), ang=Math.atan2(dy,dx);
    const blockedStart=!continuousOpen(u.x,u.y,u);
    let best=null, cost=Infinity;
    const parity=u.id%2===0?1:-1;
    for(const turn of [0,.42*parity,-.42*parity,.82*parity,-.82*parity,1.26*parity,-1.26*parity]){
      const a=ang+turn, x=u.x+Math.cos(a)*step,y=u.y+Math.sin(a)*step;
      if(!continuousOpen(x,y,u)&&!blockedStart)continue;
      if(step>.3&&!ray(u.x,u.y,x,y,u)&&!blockedStart)continue;
      const metric=Math.hypot(p.x-x,p.y-y)+.09*Math.abs(turn)+nearUnit(u,x,y);
      if(metric<cost){best={x,y};cost=metric;}
      if(!turn&&metric<d-step+.013)break;
    }
    if(!best)return false;
    const oldKey=bucket(u.x,u.y),newKey=bucket(best.x,best.y);
    if(oldKey!==newKey){
      const a=spatial.get(oldKey), i=a?.indexOf(u);
      if(i>=0)a.splice(i,1);
      const b=spatial.get(newKey)||[];b.push(u);spatial.set(newKey,b);
    }
    u.dir=((best.x-u.x)-(best.y-u.y))<0?-1:1;u.x=best.x;u.y=best.y;
    return true;
  }
  function navigation10Move(u,target,range,dt,speed){
    prepare();
    if(!Number.isFinite(target?.x)||!Number.isFinite(target?.y)||dt<=0||!(speed>0))return true;
    const d=dist(u,target);
    if(d<=range+.025)return false;
    const end=closer(u.x,u.y,target.x,target.y,Math.max(0,range-.018));
    const open=continuousOpen(u.x,u.y,u);
    // Existing saves and newly created units may start within a footprint; first leave it.
    const retreat=open?0:.95;
    let state=paths.get(u);const time=S.time||0;
    // In a routed long walk, do not retest every cell all the way to the goal every tick.
    const cheapDirect=!state||!state.route.length||d<7||time>=(state.rayAt??0);
    if(cheapDirect){
      if(state)state.rayAt=time+.4;
      if(ray(u.x,u.y,end.x,end.y,u,retreat)){
        nudge(u,end,dt,speed);
        return true;
      }
    }
    if(!state||state.rev!==revision||dist(state.goal,target)>.8||state.range!==range||(!state.route.length&&time>=state.next)){
      if(tickBudget<=0)return true;
      tickBudget--;
      state={rev:revision,goal:{x:target.x,y:target.y},range,route:plan(u,target,range),next:time+.95,rayAt:time+.4};paths.set(u,state);
    }
    while(state.route.length&&dist(u,state.route[0])<.22)state.route.shift();
    let i=0; const max=Math.min(4,state.route.length-1);
    for(let j=1;j<=max;j++)if(ray(u.x,u.y,state.route[j].x,state.route[j].y,u,retreat))i=j;else break;
    if(i>0)state.route.splice(0,i);
    if(state.route.length){
      if(!nudge(u,state.route[0],dt,speed)){state.route=[];state.next=time+.25;}
    }
    return true;
  }
  const formNames={hat:'line',line:'line',kama:'wedge',wedge:'wedge',kare:'square',square:'square',sütun:'column',sutun:'column',column:'column',çember:'circle',cember:'circle',circle:'circle',dağınık:'loose',daginik:'loose',loose:'loose'};
  function offset(i,total,kind){
    const s=.96;
    if(kind==='line')return [(i-(total-1)/2)*s,0];
    if(kind==='column')return [0,(i-(total-1)/2)*s];
    if(kind==='wedge'){
      if(i===0)return [0,-.69*Math.log2(total)];
      const rank=1+Math.floor((i-1)/2),sign=i%2?-1:1;
      return [rank*s*.74*sign,rank*s*.62-.69*Math.log2(total)];
    }
    if(kind==='square'){
      const w=Math.ceil(Math.sqrt(total)),h=Math.ceil(total/w),r=Math.floor(i/w);
      const row=Math.min(w,total-r*w);
      return [((i%w)-(row-1)/2)*s,(r-(h-1)/2)*s];
    }
    if(kind==='circle'){
      const a=PI2*i/total,r=Math.max(.68,total*s/PI2);
      return [Math.cos(a)*r, Math.sin(a)*r];
    }
    const a=i*2.39996323,r=Math.sqrt(i)*s*1.11;return [Math.cos(a)*r,Math.sin(a)*r];
  }
  const layoutCache=new Map();
  function navigation10Goal(q,i,total,formation,heading=0){
    i=Math.max(0,i|0);total=Math.max(1,total|0);
    const clip=v=>Math.max(1,Math.min(N-1,v));
    if(total===1)return {x:clip(q.x),y:clip(q.y)};
    const k=formNames[String(formation??'loose').toLocaleLowerCase('tr-TR')]||'loose';
    const key=k+'|'+total+'|'+heading;let layout=layoutCache.get(key);
    if(!layout){
      const c=Math.cos(heading),s=Math.sin(heading);
      const points=Array.from({length:total},(_,j)=>{
        const [x,y]=offset(j,total,k);
        // Forward vector is [cos heading,sin heading]; breadth lies perpendicular.
        return {x:-x*s-y*c,y:x*c-y*s};
      });
      const extent=axis=>{const d=points.map(o=>o[axis]);return [Math.min(...d),Math.max(...d)];};
      layout={points,x:extent('x'),y:extent('y')};
      if(layoutCache.size>14)layoutCache.delete(layoutCache.keys().next().value);
      layoutCache.set(key,layout);
    }
    const slot=layout.points[Math.min(total-1,i)];
    const constrain=(center,[lo,hi],d)=>{
      const scale=hi-lo>N-2?(N-2)/(hi-lo):1;
      return clip(Math.max(1-lo*scale,Math.min(N-1-hi*scale,center))+d*scale);
    };
    return {x:constrain(q.x,layout.x,slot.x),y:constrain(q.y,layout.y,slot.y)};
  }
  function reset(){scene=null;grid=null;clock=undefined;paths=new WeakMap();}
  Object.assign(globalThis,{navigation10Prepare:prepare,navigation10Move,navigation10Goal,navigation10Crossings:crossings,navigation10Reset:reset});
})();
