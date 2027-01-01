/* ---------- live plaza state ----------
   Coins, purchases and upgrades live in PS and were saved. Everything that was
   actually moving was not: laundry waiting in the hampers, a washer part-way
   through its cycle, what the player was carrying, the customers already in the
   queue. enterPlaza() rebuilds all of it from scratch, so closing the game threw
   it away. Capture it beside PS so a plaza resumes where it stopped, whether the
   player switched plazas or closed the app.

   Customers hold a reference back to their shop, so they are flattened to plain
   values here and rehydrated onto a fresh customer on the way back in. Anything
   this does not recognise is ignored rather than trusted: a save written by an
   older build, or a half-written one, must not stop the plaza from loading. */
const LIVE_V=1;
/* Entities a later chapter adds to a live plaza: a fuel tanker on its round, a
   car waiting on a showroom floor. A kind registers how to write itself out and
   how to read itself back, so adding one is a registration rather than another
   edit to restoreLive - the function that has broken more often than any other
   part of this game.

   A kind this build does not recognise is carried through untouched instead of
   being dropped, so a plaza saved by a newer build opens here without losing
   the entities that build knew about. */
const LIVE_EXT={};
function liveEntity(kind,ser,des){LIVE_EXT[kind]={ser,des}}
let liveExtKept={};
function extState(){
  const out=Object.assign({},liveExtKept);
  for(const k in LIVE_EXT){try{out[k]=LIVE_EXT[k].ser()}catch(e){delete out[k]}}
  return out;
}
function extRestore(ext){
  liveExtKept={};
  if(!ext||typeof ext!=='object'||Array.isArray(ext))return;
  for(const k in ext){
    if(LIVE_EXT[k]){try{LIVE_EXT[k].des(ext[k])}catch(e){}}
    else liveExtKept[k]=ext[k];     /* someone else's entity; keep it as it came */
  }
}
function serCust(c){const o={};
  for(const k in c){if(k==='sp'||k==='path')continue;const v=c[k];
    if(v===null||typeof v!=='object')o[k]=v}
  return o}
function liveState(){
  if(SIM||!shops.length)return null;
  return{v:LIVE_V,tank:tank.w,dry:tank.dryT,washerTurn,px:player.x,py:player.y,stack:player.stack.slice(),
    /* Hired hands were dropping whatever they carried whenever the game was
       reopened: the items simply vanished from the plaza's economy. */
    staff:staff.map(s=>({id:s.id,x:s.x,y:s.y,stack:(s.stack||[]).slice()})),
    washers:washers.map(w=>({q:w.q.slice(),inq:w.inq.slice(),t:w.t,run:w.run,idle:w.idle})),
    piles:Object.fromEntries(Object.keys(piles).map(k=>[k,piles[k].slice()])),
    shops:shops.map(sp=>({t:sp.t,o:sp.o,q:sp.q.map(serCust),
      /* wear, broke and fix ride along: without them a restart mended
         every pump for free, which made the engineer pointless */
      st:sp.st.map(s=>({c:s.c?serCust(s.c):null,busy:s.busy,prog:s.prog,run:s.run,
        wear:s.wear||0,broke:!!s.broke,fix:s.fix||0}))})),
    ext:extState()}}
function restoreLive(L){
  if(!L||L.v!==LIVE_V)return false;
  try{
    if(typeof L.tank==='number')tank.w=Math.max(0,Math.min(tankCap(),L.tank));
    if(typeof L.dry==='number')tank.dryT=L.dry;
    if(lau&&Number.isInteger(L.washerTurn)&&L.washerTurn>=0)washerTurn=L.washerTurn%lau.n;
    if(Array.isArray(L.stack))player.stack=L.stack.filter(s=>typeof s==='string').slice(0,carryCap());

    if(typeof L.px==='number'&&typeof L.py==='number'){player.x=cam.x=L.px;player.y=cam.y=L.py}
    (L.washers||[]).forEach((w,i)=>{const t=washers[i];if(!t||!w)return;
      t.q=Array.isArray(w.q)?w.q.filter(it=>typeof it==='string'):[];t.inq=Array.isArray(w.inq)?w.inq.filter(it=>typeof it==='string'):[];
      t.t=+w.t||0;t.run=!!w.run;t.idle=+w.idle||0});
    for(const k in(L.piles||{}))if(Array.isArray(piles[k])&&Array.isArray(L.piles[k]))piles[k]=L.piles[k].filter(it=>typeof it==='string');
    /* Runs after the piles are back: an item handed to a rack here would be
       wiped by the pile restore if this came first.
       Match saved hands to the ones this plaza has now; a crew that has since
       been hired or let go simply has no counterpart and is skipped.
       Only where they stood and what they were holding is restored. Their
       errand is a live object pointing at washers and piles, so putting a
       saved one back leaves a hand mid-task with nothing to do it on; they
       start idle instead and pick the next job up on the following frame. */
    for(const sv of (L.staff||[])){if(!sv)continue;const w=staff.find(x=>x.id===sv.id);if(!w)continue;
      if(typeof sv.x==='number'&&typeof sv.y==='number'){w.x=sv.x;w.y=sv.y}
      /* Their arms come back empty, every item sent where that kind of item
         belongs. Giving them back what they held meant it sat at the bottom of
         the stack while they took an unrelated errand, so it was handed over
         last, wherever that errand happened to end: a dirty bag onto the clean
         counter, or a clean towel offered to a washer that would never take
         it, for as long as the plaza ran. */
      if(Array.isArray(sv.stack))for(const it of sv.stack){
        if(typeof it!=='string')continue;
        const d=homeFor(it);if(d)sinkAdd(d,it)}
      w.st='idle';w.job=null;w.wt=0;w.dropT=0}
    (L.shops||[]).forEach(s=>{const sp=shops.find(x=>x.t===s.t&&x.o===s.o);if(!sp)return;
      sp.q=(s.q||[]).map(c=>Object.assign(mkCust(sp),c,{sp,path:null}));
      (s.st||[]).forEach((st,k)=>{const d=sp.st[k];if(!d||!st)return;
        if(st.c){const c=Object.assign(mkCust(sp),st.c,{sp,path:null});
          /* A saved customer keeps its own x and y, so the flag and the spot
             agree already; this only catches a save that somehow disagrees
             with itself, by trusting the position and re-walking if needed. */
          {const p=c.car?[stX(sp,k),stY(sp)]:custAt(sp,k);
            if(c.arr&&D(c.x,c.y,p[0],p[1])>1.2)c.arr=false;c.inT=0}
          /* A car at a bay drives in along a route built when it was waved in.
             Dropping that route and leaving the car part-way through its drive
             crashed the next frame, and a crash inside the loop stops the game
             for good: the app opens to a frozen picture. Rebuild the route. */
          if(c.car){c.path=[[stX(sp,k),-3.4],[stX(sp,k),sp.by]];
            c.seg=Math.max(0,Math.min(c.path.length,+st.c.seg||0))}
          d.c=c}
        else d.c=null;
        d.busy=!!st.busy;d.prog=+st.prog||0;d.run=!!st.run;
        /* a save from before this was carried simply has no maintenance in
           it, and those pumps come back as new, which is what they were */
        d.wear=Math.max(0,Math.min(1,+st.wear||0));
        d.broke=!!st.broke;d.fix=Math.max(0,+st.fix||0)})});
    extRestore(L.ext);
    restoreStores();
    topUpClosed();   /* last, once every towel in the save is back where it was */
    repairLaundry(); /* old builds could lose orders carried by staff */
    return true
  }catch(e){return false}}
function seedScene(){
  if(lau){for(let i=0;i<2;i++){const c=mkCust(lau),s=lqSlot(i);c.x=s[0];c.y=s[1];c.arr=true;c.dropped=true;c.need=2;lau.q.push(c);piles.hamper.push('dirtyBag','dirtyBag')}}
  else{const sp=shops[0];for(let i=0;i<2;i++)sp.q.push(mkCust(sp))}}
const lqSlot=i=>[-0.9-0.95*i,11.4];
const gqSlot=(sp,i)=>[sp.bx-2.0-0.95*i,sp.by-1.3];
const cqSlot=(sp,i)=>[sp.bx-1.2-3*i,-3.4];

function shopN(sp){if(sp.t==='L')return 1+[1,2,3,4,5].filter(k=>has('w'+k)).length;
  if(!(sp.first||has('o'+sp.t)))return 0;
  /* mx on the shop says how far it can grow; four unless it says otherwise, so
     nothing in Shine & Tune changes */
  const mx=SHOPS[sp.t].mx||4;
  let n=1;for(let k=1;k<mx;k++)if(has('s'+sp.t+k))n++;
  return n}
const depotLive=s=>shops.some(sp=>sp.n&&SHOPS[sp.t].in===s);
const SRN=()=>Math.min(6,2+depots.length),TRN=()=>Math.min(5,2+shops.filter(x=>SHOPS[x.t].bin).length);
function recalc(){
  syncStores();   /* a tank bought a moment ago is bigger now, not next visit */
  for(const sp of shops)sp.n=shopN(sp);
  /* pickup / dropoff points */
  PD={};
  if(lau){PD.hamper={x:LHAMP[0],y:LHAMP[1],z:.3,src:1,r:1.2};
    PD.counter={x:LCOUNT[0],y:LCOUNT[1],z:.6,acc:['cleanBag'],cap:12+4*(lau.n-1),r:1.55};
    for(let i=0;i<lau.n;i++)PD['wout'+i]={x:LWX(i),y:9.1,z:.04,src:1,r:1}}
  for(const sp of shops){const S0=SHOPS[sp.t];if(sp.t==='L'||!sp.n)continue;
    if(S0.in){const r=rackAt(sp);PD['rack'+sp.o]={x:r[0],y:r[1],z:.5,acc:[S0.in],cap:8+3*(sp.n-1),r:1.3}}
    if(S0.bin&&lau){const r=rackAt(sp);PD['bin'+sp.o]={x:r[0],y:r[1]+(sp.kind==='car'?1.5:1.6),z:.08,src:1,r:1.15}}}
  for(const d of depots)PD['dep'+d.s]={x:d.x,y:d.y,z:.45,src:1,r:1.35,dep:d.s,acc:[d.s],cap:20};
  for(const k in PD)if(!piles[k])piles[k]=[];
  /* obstacles */
  OBS=[[TANK[0],TANK[1],.8]];
  if(lau){for(let i=0;i<lau.n;i++)OBS.push([LWX(i),7.6,.78]);OBS.push([LCOUNT[0],LCOUNT[1],.84],[LHAMP[0],LHAMP[1],.56])}
  for(const sp of shops){if(sp.t==='L'||!sp.n)continue;const S0=SHOPS[sp.t];
    if(S0.in)OBS.push(rackAt(sp).concat(.56));
    if(sp.kind!=='car')for(let k=0;k<sp.n;k++)OBS.push([stX(sp,k),sp.by,.7]);
    if(sp.t==='F')for(let k=0;k<sp.n;k++)OBS.push([stX(sp,k)-1.0,sp.by,.4]);
    if(sp.t==='D')OBS.push([sp.bx-2.9,sp.by,.6])}
  for(const d of depots)OBS.push([d.x,d.y,.72]);
  /* staff */
  const want=[];
  for(let n=1;n<=3;n++)if(has('lr'+n))want.push(['lr'+n,'lr',4.0+1.6*(n-1),13.0]);
  for(let n=1;n<=TRN();n++)if(has('tr'+n))want.push(['tr'+n,'tr',8.8+1.35*(n-1),13.0]);
  for(let n=1;n<=SRN();n++)if(has('sr'+n))want.push(['sr'+n,'sr',lau?15.6+1.35*(n-1):2.0+1.8*(n-1),lau?13.0:20.2]);
  /* The hand who meets the lorries. Hired like any other, so he should stand
     on the forecourt like any other: without this the player paid for someone
     they never saw, and the deliveries unloaded themselves. He has no errands
     to run, so he waits by the hose, which is where the job is. */
  if(has('fr1')&&isFuelPlaza())want.push(['fr1','fr',HOSE[0],HOSE[1]]);
  if(has('mech1')&&isFuelPlaza())want.push(['mech1','mech',HOSE[0]+2.6,HOSE[1]]);
  if(SIM)want.push(['ghost','all',player.x,player.y]);
  for(const w of want)if(!staff.some(s=>s.id===w[0]))
    staff.push({id:w[0],type:w[1],x:w[2],y:w[3],hx:w[2],hy:w[3],col:STAFFCOL[w[1]]||'#ff6f59',stack:[],st:'idle',wait:rnd(0,.4),skin:pick(SKIN),wt:0,dropT:0,stuck:0,job:null});
}
function buildSeq(){
  const it=[],A=(id,t,x,y,lab,arg)=>it.push({id,t,x,y,lab,arg});
  let anyTowelShop=false,anyDepot=depots.length>0;
  for(const sp of shops){const S0=SHOPS[sp.t],o=sp.o;
    if(sp.t==='L'){for(let k=1;k<=5;k++)A('w'+k,1+4*k,LWX(k),9.9,'washerN',k+1);
      A('cash',2.5,LCREW[0],LCREW[1],'hireN',tr('cnt'));continue}
    if(S0.in==='cleanTowel'&&lau)anyTowelShop=true;
    const b=3+7*o;
    if(!sp.first){const p=addAt(sp,0);A('o'+sp.t,b,sp.bx,p[1],'openX',tr(sp.t))}
    for(let k=0,mx=SHOPS[sp.t].mx||4;k<mx;k++){
      if(k>0){const p=addAt(sp,k);A('s'+sp.t+k,b+5*k,p[0],p[1],'stN',[sp.t,k+1])}
      const q=padAt(sp,k);A('h'+sp.t+k,b+5*k+1.5,q[0],q[1],'hireN',tr(sp.t)+' '+(k+1))}}
  if(lau)for(let n=1;n<=3;n++)A('lr'+n,5+8*(n-1),4.0+1.6*(n-1),13.0,'hireN',tr('runL'));
  if(anyTowelShop)for(let n=1;n<=TRN();n++)A('tr'+n,7+6*(n-1),8.8+1.35*(n-1),13.0,'hireN',tr('runT'));
  if(isFuelPlaza()){A('fr1',6,HOSE[0],HOSE[1],'hireN',tr('runF'));
    A('mech1',9,HOSE[0]+2.6,HOSE[1],'hireN',tr('runM'));}
  if(anyDepot)for(let n=1;n<=SRN();n++)A('sr'+n,8+5.5*(n-1),lau?15.6+1.35*(n-1):2.0+1.8*(n-1),lau?13.0:20.2,'hireN',tr('runS'));
  it.sort((a,b)=>a.t-b.t);
  const last=S.cur===PLZ.length-1;
  it.push({id:'next',x:lau?6.5:16,y:20.4,lab:last?'trophy':'next'});
  /* The opening plots are discounted on a ramp that is gone by the sixth, so a
     new player reaches their first hire while still learning the loop. A bot
     plays the first minute perfectly and never felt the pinch; a person walking
     the plaza for the first time does. Everything past the ramp is untouched,
     which leaves the plaza's overall length where it was calibrated.
     Already-bought plots keep the price they were quoted, from padCosts. */
  const n1=it.length-1,EARLY_N=5,EARLY_OFF=.45;
  const earlyMul=i=>i<EARLY_N?1-EARLY_OFF*(1-i/EARLY_N):1;
  it.forEach((p,i)=>{p.cost=PS.padCosts[p.id]??nice(PZ.pm*shape(30*Math.pow(600,i/n1))*earlyMul(i));p.cost=Math.max(p.cost,PS.pp[p.id]||0);PS.padCosts[p.id]=p.cost});
  return it}
function buildUpg(){
  const u=[{id:'carry',sec:'you',n:5,base:40,r:2.8},{id:'speed',sec:'you',n:4,base:60,r:3}];
  if(depots.length||lau)u.push({id:'sspeed',sec:'staff',n:4,base:150,r:3},{id:'scarry',sec:'staff',n:4,base:200,r:3});
  if(shops.some(s=>SHOPS[s.t].w||s.t==='L'))u.push({id:'tank',sec:'water',n:4,base:120,r:2.8},{id:'pump',sec:'water',n:6,base:90,r:2.5});
  /* bigger tanks under the forecourt, and a faster hose */
  if(isFuelPlaza())u.push({id:'store',sec:'fuel',n:4,base:140,r:2.8},{id:'flow',sec:'fuel',n:4,base:110,r:2.6},
    {id:'supply',sec:'fuel',n:5,base:260,r:2.9},{id:'service',sec:'fuel',n:4,base:180,r:2.7});
  if(needsPower())u.push({id:'grid',sec:'fuel',n:5,base:320,r:2.85});
  for(const sp of shops){const p=SHOPS[sp.t].p;
    if(sp.t==='L')u.push({id:'Lload',sec:'L',n:4,base:80,r:3.2},{id:'Lwspeed',sec:'L',n:4,base:90,r:3},{id:'Lprice',sec:'L',n:6,base:70,r:2.9});
    else{u.push({id:sp.t+'speed',sec:sp.t,n:4,base:6*p,r:3},{id:sp.t+'price',sec:sp.t,n:6,base:4.5*p,r:2.9});
      /* trained hands: quicker, and easier on the equipment */
      if(hasFeat('train')&&(SHOPS[sp.t].fu||SHOPS[sp.t].pw))u.push({id:sp.t+'train',sec:sp.t,n:4,base:9*p,r:3})}}
  return u}
const secOn=s=>{if(s==='you')return true;if(s==='staff')return staff.length>0;
  if(s==='fuel')return isFuelPlaza();
  if(s==='water')return true;const sp=shops.find(x=>x.t===s);return sp&&sp.n>0};

/* Fuel & Go's deliveries. Registered now, with nothing yet creating one, so the
   save path for them is built and tested before the chapter depends on it. */
liveEntity('tankers',
  ()=>tankers.map(t=>({x:t.x,y:t.y,st:t.st,t:t.t,load:t.load,to:t.to})),
  v=>{tankers=(Array.isArray(v)?v:[]).filter(t=>t&&typeof t==='object').map(t=>({
    x:+t.x||0,y:+t.y||0,st:typeof t.st==='string'?t.st:'idle',
    t:+t.t||0,load:Math.max(0,+t.load||0),to:typeof t.to==='string'?t.to:null}))});
