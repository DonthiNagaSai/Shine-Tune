/* ---------- daily objectives and achievements ----------
   Three objectives a day, chosen from the day number so they survive a reload
   and read the same on every device. They are claimed the moment they are met,
   with a toast and coins, rather than needing a trip to a screen. Achievements
   are one-off milestones and are checked in the same pass.

   Everything lives on the plaza's own state, and an older save simply has none
   of it - the day rolls over on first sight and the objectives begin then. */
const OBJ=[
  {id:'serve',n:d=>8+4*Math.min(d,6),  get:()=>PS.served||0},
  {id:'earn', n:d=>120+90*Math.min(d,6),get:()=>Math.round(PS.earned||0)},
  {id:'vip',  n:d=>1+Math.min(Math.floor(d/2),3),get:()=>PS.vips||0},
  {id:'buy',  n:d=>2+Math.min(d,4),    get:()=>Object.keys(PS.b||{}).length+Object.values(PS.u||{}).reduce((a,b)=>a+b,0)}];
const ACH=[
  {id:'firstPlaza',ok:()=>S.pl.some(p=>p.done)},
  {id:'served100', ok:()=>(PS.served||0)>=100},
  {id:'perfect',   ok:()=>(PS.served||0)>=10&&PS.mood>=99.5},
  {id:'allPlazas', ok:()=>S.maxP>=PLZ.length-1}];
/* one VIP is a customer, not 'customers' - the other targets never reach 1 */
const objLabel=e=>(e.id==='vip'&&e.t===1)?tr('o_vip1'):tr('o_'+e.id,fmt(e.t));
const objReward=d=>Math.max(5,nice(PZ.pm*(25+18*Math.min(d,8))));
function rollObjectives(day){
  /* three different kinds, picked from the day so a reload shows the same set */
  const pick3=[],n=OBJ.length;
  for(let k=0;k<3;k++)pick3.push(OBJ[(day*3+k)%n]);   /* three in a row, so never the same twice */
  const seen={};PS.obj=[];
  for(const o of pick3){if(seen[o.id])continue;seen[o.id]=1;
    PS.obj.push({id:o.id,t:o.n(day),at:o.get(),done:false})}
  PS.objDay=day}
function objProgress(e){const o=OBJ.find(x=>x.id===e.id);return o?Math.max(0,o.get()-e.at):0}
function checkObjectives(){
  if(SIM)return;
  const day=dayIndex();
  if(PS.objDay!==day||!Array.isArray(PS.obj))rollObjectives(day);
  for(const e of PS.obj){
    if(e.done||objProgress(e)<e.t)continue;
    e.done=true;const r=objReward(day);PS.coins+=r;setMoney(false);
    toast(tr('objDone',objLabel(e))+' +'+fmt(r));sfx('buy')}
  PS.ach=PS.ach||{};
  for(const a of ACH){if(PS.ach[a.id])continue;
    let ok=false;try{ok=a.ok()}catch(_){}
    if(ok){PS.ach[a.id]=1;toast(tr('achDone',tr('a_'+a.id)));sfx('buy')}}}

function eventMult(){if(SIM)return 1;const day=dayIndex()%7,phase=PS.time%180;return (day===5||day===6)?1.5:day===3&&phase>=120?2:1}
function pay(sp,amount,c){
  let tip=0;
  /* Satisfaction and reputation are part of how the plaza runs, not decoration,
     so the pacing simulation has to feel them too: a plaza that cannot be
     finished without a good name cannot be measured without one either. */
  if(c){
    const score=Math.max(35,100-(c.waited||0)*1.25);
    /* Keep the running average as a float. Rounding the stored value trapped it:
       with a perfect score the next value is .88*mood+12, which only rounds above
       mood while mood is 95 or less, so the rating used to climb back to 96% and
       stick there for good. The display rounds instead. */
    PS.mood=Math.min(100,PS.mood*.88+score*.12);PS.served++;if(c.vip)PS.vips=(PS.vips||0)+1;
    /* Reputation is the slow version of satisfaction: one bad afternoon does
       not undo a good month, and one good hour does not earn a name. */
    if(hasFeat('rep')){PS.rep=(PS.rep||0)*.995+PS.mood*.005;repCheck()}
    if(c.vip){amount*=1.5;if(!SIM)toast(tr('special'))}
    if(score>=80){tip=Math.max(1,Math.round(amount*.1*score/100));PS.tips+=tip}
  }
  amount=Math.round((amount+tip)*eventMult());sp.cash+=amount;earnAcc+=amount;PS.earned=(PS.earned||0)+amount;sfx('coin');
  if(!SIM&&c){const p=cashAt(sp);burst(p[0],p[1],c.vip?12:5,['#ffc93c','#fff4ce','#4fd39a']);if(tip>0&&!c.vip&&toastT<.5)toast(tr('tip',fmt(tip)))}
}
function collide(e){for(const o of OBS){const d=D(e.x,e.y,o[0],o[1]),m=o[2]+.3;if(d<m&&d>.0001){e.x=o[0]+(e.x-o[0])/d*m;e.y=o[1]+(e.y-o[1])/d*m}}
  e.x=Math.max(PB.x0+.6,Math.min(PB.x1-.6,e.x));e.y=Math.max(-1.9,Math.min(PB.y1-.5,e.y))}
function stepTo(e,tx,ty,sp,dt){const d=D(e.x,e.y,tx,ty);if(d<=sp*dt||d<.001){e.x=tx;e.y=ty;return true}e.x+=(tx-e.x)/d*sp*dt;e.y+=(ty-e.y)/d*sp*dt;return false}
function sf(hired,px,py,id){if(hired)return 1+.15*lvl('crewWork-'+id);if(SIM)return simF;return D(player.x,player.y,px,py)<.85?1.15:0}
const wRoom=i=>i<(lau?lau.n:0)?Math.max(0,5-washers[i].inq.length):0;
function totalWRoom(){let r=0;for(let i=0;i<(lau?lau.n:0);i++)r+=wRoom(i);return r}
function bestWasher(nx){let b=null,br=0,bd=1e9;for(let i=0;i<(lau?lau.n:0);i++){const r=wRoom(i),d=nx===undefined?Math.random():Math.abs(LWX(i)-nx);
  if(r>br||(r===br&&r>0&&d<bd)){br=r;bd=d;b={w:i}}}return b}
const sinkPos=r=>r.w!==undefined?[LWX(r.w)-.8,8.0]:[PD[r.p].x,PD[r.p].y];
const sinkRoom=r=>r.w!==undefined?wRoom(r.w):(PD[r.p]?PD[r.p].cap-piles[r.p].length:0);
/* A washer only knows how to clean what CLEANED lists. Letting anything else
   in meant pushing undefined into its output pile when the cycle finished,
   which is a crash the moment that pile is drawn or picked up. */
function sinkAdd(r,kind){if(r.w!==undefined){if(!CLEANED[kind])return false;washers[r.w].inq.push(kind);washers[r.w].idle=0}
  else{/* Every drop point lists what it takes, and now it is actually asked.
          A hand carrying a leftover from before a reload finished its errand,
          then offered that leftover at the same place, which is how a dirty
          bag ended up sitting on the clean laundry counter. */
    const d=PD[r.p];if(!d||!piles[r.p])return false;
    if(d.acc&&d.acc.indexOf(kind)<0)return false;
    piles[r.p].push(kind)}
  return true}
function count(key,kinds){let n=0;const p=piles[key]||[];for(const it of p)if(kinds.indexOf(it)>=0)n++;return n}
const needL=()=>1+((Math.random()*Math.min(2+(lau?lau.n:1)/2,5))|0);
function mkCust(sp){
  if(sp.kind==='car')return{car:true,sp,x:PB.x0-11,y:-3.4,ax:'x',col:pick(CARCOL),clean:sp.t!=='C',seed:Math.random()*100,path:null,arr:false,wt:0,waited:0,vip:!SIM&&Math.random()<.09};
  const bot=sp.t!=='L'&&sp.by>13,sx=sp.t==='L'?PB.x0-5:(bot?sp.bx+rnd(-1,1):(sp.bx<(PB.x0+PB.x1)/2?PB.x0-5:PB.x1+5)),sy=sp.t==='L'?11.4:(bot?PB.y1+2.5:sp.by-1.1);
  const c={sp,x:sx,y:sy,ex:sx,ey:sy,need:sp.t==='L'?needL():1,got:0,dropped:false,arr:false,body:pick(SHIRT),skin:pick(SKIN),wt:rnd(0,6),combo:false,waited:0,vip:!SIM&&Math.random()<.09,hair:Math.floor(Math.random()*5)};
  if(sp.kind==='pet')c.pet={x:sx,y:sy+.5,st:'follow',col:pick(DOGCOL),tx:0,ty:0,sp:null,k:0};
  return c}
function depart(c){
  const from=c.sp;
  if(!c.combo&&!c.car&&Math.random()<.22){
    const o=shops.filter(s=>s!==from&&s.n&&s.kind!=='car'&&(s.kind!=='pet'||c.pet)&&s.q.length<4&&(s.kind!=='pet'||from.kind==='pet'));
    if(o.length){const n=pick(o);c.sp=n;c.combo=true;c.arr=false;c.waited=0;c.got=0;c.dropped=false;c.need=n.t==='L'?needL():1;n.q.push(c);
      if(!S.seen.combo&&!SIM){S.seen.combo=1;toast(tr('t_combo'))}return}}
  outs.push(c)}
function padLabel(p){return p.lab==='stN'?tr(p.arg[0])+' '+p.arg[1]:tr(p.lab,p.arg)}
/* How much of its supply a shop should be holding.
   Most supplies have a depot that keeps making more, so a token six is plenty
   and the runners top it up for ever. A towel is different: with a laundromat
   on the plaza there is deliberately no towel store, so the only towels that
   exist are the ones handed out when the shop was built, cleaned and brought
   back round for ever after. Six of those are all in flight at any moment --
   in a bin, in a washer, or in someone's arms -- so the rack sits empty about
   half the time and the shop stops dead, and buying a second bay doubles the
   demand without adding a single towel. For a supply the plaza cannot make
   more of, stock the rack to what it can actually hold, which grows with the
   stations that draw on it. */
const closedLoop=kind=>!depots.some(d=>d.s===kind);
function stockTarget(sp){const S0=SHOPS[sp.t];if(!S0.in)return 0;
  if(!closedLoop(S0.in))return 6;
  const d=PD['rack'+sp.o];return d?d.cap:8+3*(sp.n-1)}
/* A plaza built before this handed every shop a flat six towels whatever its
   size, so a save made then comes back starved and stays that way, because the
   plaza has no way to make another one. Count every towel in the world, clean
   or dirty and wherever it is sitting, and make up the shortfall once on load.
   Never past the target, so reopening the game cannot be used to pile them up. */
function topUpClosed(){
  const kinds={};
  for(const sp of shops){const S0=SHOPS[sp.t];if(!sp.n||!S0.in||!closedLoop(S0.in))continue;
    (kinds[S0.in]=kinds[S0.in]||[]).push(sp)}
  for(const kind in kinds){
    const dirty=Object.keys(CLEANED).filter(k=>CLEANED[k]===kind);
    const isIt=it=>it===kind||dirty.indexOf(it)>=0;
    let have=0;
    for(const k in piles)for(const it of piles[k])if(isIt(it))have++;
    for(const w of washers){for(const it of w.q)if(isIt(it))have++;for(const it of w.inq)if(isIt(it))have++}
    for(const h of staff)for(const it of(h.stack||[]))if(isIt(it))have++;
    for(const it of(player.stack||[]))if(isIt(it))have++;   /* and the player's own hands */
    /* A station already serving has taken its towel off the rack and has not
       yet dropped the dirty one in the bin, so that towel is in no pile at all.
       Count it, or every reload mid-service would hand out a replacement. */
    for(const sp of shops){if(!sp.n||SHOPS[sp.t].in!==kind)continue;
      for(let k=0;k<sp.n;k++)if(sp.st[k]&&sp.st[k].busy)have++}
    let want=0;for(const sp of kinds[kind])want+=stockTarget(sp);
    let i=0;
    while(have<want){const sp=kinds[kind][i++%kinds[kind].length],k='rack'+sp.o;
      if(!piles[k])piles[k]=[];piles[k].push(kind);have++}}
}
/* An order is a promise: each dropped, unserved garment must still exist
   somewhere. Old saves did not preserve staff inventories, and could leave
   five customers waiting forever for bags that no longer existed. Count
   both clean and dirty bags, including the player's hands, staff and every
   washer. Restore only missing garments; never create more on each reload.
   Also return bags from old, invalid drop locations to the correct pile. */
function repairLaundry(){
  if(!lau)return;
  const bag=it=>it==='dirtyBag'||it==='cleanBag';
  let have=0;
  for(const k in piles){
    const p=piles[k];
    for(let i=p.length-1;i>=0;i--){
      const it=p[i];if(!bag(it))continue;
      const valid=it==='dirtyBag'?k==='hamper':k==='counter'||(/^wout\d+$/.test(k)&&PD[k]);
      if(!valid){p.splice(i,1);piles[it==='dirtyBag'?'hamper':'counter'].push(it)}
    }}
  /* Clean bags in a washer cannot be washed again. Move them out, including
     any saved items in an unbuilt washer that would never be processed. */
  for(let i=0;i<washers.length;i++){
    const w=washers[i];
    for(const p of [w.q,w.inq])for(let j=p.length-1;j>=0;j--){
      const it=p[j];if(!bag(it))continue;
      if(it==='cleanBag'||i>=lau.n){p.splice(j,1);piles[it==='dirtyBag'?'hamper':'counter'].push(it)}
    }}
  for(const k in piles)have+=piles[k].filter(bag).length;
  for(const w of washers)have+=w.q.filter(bag).length+w.inq.filter(bag).length;
  for(const h of staff)have+=(h.stack||[]).filter(bag).length;
  have+=player.stack.filter(bag).length;
  let want=0;
  for(const c of lau.q)if(c.dropped&&Number.isFinite(c.need)&&Number.isFinite(c.got)){
    want+=Math.max(0,Math.min(5,Math.floor(c.need))-Math.max(0,Math.floor(c.got)))}
  while(have<want){piles.hamper.push('dirtyBag');have++}
}
function stockUp(sp){const S0=SHOPS[sp.t];if(!sp.n||!S0.in)return;
  const k='rack'+sp.o;if(!piles[k])piles[k]=[];
  for(let i=piles[k].length;i<stockTarget(sp);i++)piles[k].push(S0.in)}
function visPads(){const r=[];for(const p of SEQ){if(!has(p.id)){r.push(p);if(r.length>=2)break}}return r}
function buyPad(p){
  PS.b[p.id]=1;delete PS.pp[p.id];recalc();
  /* A new bay comes with the towels to keep it busy; a supply that has a depot
     behind it is only topped up when the shop has run dry, as before. */
  for(const sp of shops){const S0=SHOPS[sp.t];if(!sp.n||!S0.in)continue;
    if(p.id!=='o'+sp.t&&p.id!=='s'+sp.t+(sp.n-1))continue;
    if(closedLoop(S0.in)||!piles['rack'+sp.o].length)stockUp(sp)}
  if(p.id==='next'){PS.done=true;if(S.cur<PLZ.length-1)S.maxP=Math.max(S.maxP,S.cur+1)}
  if(SIM)return;
  burst(p.x,p.y,34,['#ffc93c','#4fd39a','#ff6f59','#ffffff','#5b8def']);sfx('buy');vib(30);shockAt(p.x,p.y);
  {const id=p.id,sp2=shops.find(x=>x.t===id[1]);
   if(/^w[1-5]$/.test(id))popOn('w'+id.slice(1));
   else if(id[0]==='o'&&sp2){popOn('st'+sp2.t+'0');popOn('rk'+sp2.o);shockAt(sp2.bx,sp2.by)}
   else if(id[0]==='s'&&id.length===3&&sp2){popOn('st'+id.slice(1));shockAt(stX(sp2,+id[2]),sp2.by)}
   else if(id[0]==='h'&&id.length===3)popOn('hp'+id.slice(1));
   else if(id==='cash')popOn('hpL0');}
  if(p.id==='next'){
    const last=S.cur>=PLZ.length-1;
    toast(tr(last?'t_all':'t_done'));
    if(last&&S.chap!=='shine'){
      /* the end of a chapter, and a word about the next one */
      for(let i=0;i<5;i++)setTimeout(()=>burst(player.x+rnd(-3,3),player.y+rnd(-2,2),28,
        ['#ffc93c','#4fd39a','#ff6f59','#ffffff','#5b8def']),i*260);
      setTimeout(()=>toast(tr('c_done')),1800);
      setTimeout(()=>toast(tr('c_next')),4200);
    }
    if(!last)setTimeout(()=>{if(!sheet)openSheet('maps')},2200)}
  else{const sp=shops.find(s=>'o'+s.t===p.id);
    if(sp&&SHOPS[sp.t].in==='cleanTowel'&&lau&&!S.seen.towel){S.seen.towel=1;toast(tr('t_towels'))}
    else if(sp&&SHOPS[sp.t].in&&!(SHOPS[sp.t].in==='cleanTowel'&&lau)&&!S.seen.part){S.seen.part=1;toast(tr('t_parts'))}
    else toast(tr('t_unl',padLabel(p)))}
  save()}

