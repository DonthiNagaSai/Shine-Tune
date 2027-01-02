/* ---------- Fuel & Go ----------
   The one way a fuel plaza is not a Shine & Tune plaza: fuel is a quantity in
   a tank under the forecourt, not a thing anybody carries. Everything else is
   the machinery that already works - a pump is a bay with a queue, an attendant
   is a hire, the delivery is unloaded by standing on a spot, the way every
   other job in this game is done.

   A shop joins in by carrying `fu` in SHOPS: which store it draws from, and how
   much a customer takes. */

/* The grid. Electricity is the one supply nobody delivers: it trickles back
   on its own, so a forecourt full of chargers is held up by how fast the
   supply recovers rather than by when the next lorry turns up. Upgrading the
   connection raises both what it holds and how fast it refills. */
let power={w:0,cap:0};
const gridCapAt=l=>Math.round(180*(1+.7*l));
const gridRateAt=l=>6.5*(1+.42*l);
const gridCap=()=>gridCapAt(lvl('grid'));
const gridRate=()=>gridRateAt(lvl('grid'));
const needsPower=()=>shops.some(s=>s.n&&SHOPS[s.t].pw);
const powerNeed=sp=>SHOPS[sp.t].pw||0;
const mayCharge=sp=>power.w>=powerNeed(sp);
function takePower(sp){power.w=Math.max(0,power.w-powerNeed(sp))}
function gridTick(dt){if(!power.cap)return;power.w=Math.min(power.cap,power.w+gridRate()*dt)}

/* Underground storage, per fuel kind, for the plaza now open. */
let stores={},tankerT=0,tankerSeen=0;
const STORE_BASE={petrol:260,diesel:220};
/* What the forecourt pays the supplier for a litre, against the 2.11 it sells
   for. A station earns a margin on fuel, not the whole pump price: without
   this every litre was free and the plaza was pure profit, which is why it
   finished so much faster than a Shine & Tune plaza. A supply deal brings the
   price down, which is the first real business decision on the forecourt. */
/* Diesel turns over more litres at a thinner margin, which is both true of
   the trade and what stops a second pump simply doubling the takings. */
const FUEL_BUY={petrol:1.32,diesel:1.58};
const fuelBuyAt=(k,l)=>(FUEL_BUY[k]||1.32)*(1-.09*l);
const fuelBuy=k=>fuelBuyAt(k,lvl('supply'));
let fuelSpend=0;   /* what this plaza has paid the supplier, for the books */
/* Fuel dropped off when the forecourt could not pay is lent, not given. The
   debt comes off what the pumps take until it is settled, so running the till
   dry on purpose buys time and nothing else. */
let fuelDebt=0;
const DEBT_CUT=.5;   /* half of each sale goes to the supplier while owing */
/* Pumps wear out. A worn pump stops until somebody puts it right, which costs
   money and takes a moment, so a busy forecourt has something to look after
   besides its queue. Servicing slows the wear; the engineer sees to it
   without the player walking over. */
const WEAR_PER_CAR=.016;
const wearRate=sp=>WEAR_PER_CAR*(1-.16*lvl('service'))*(sp&&hasFeat('train')?Math.pow(.9,lvl(sp.t+'train')):1);
const repairFee=sp=>Math.round(price(sp)*2.4);
const REPAIR_S=3.5;
function wearOn(sp,st){
  if(!SHOPS[sp.t].fu)return;
  st.wear=(st.wear||0)+wearRate(sp);
  if(st.wear>=1){st.wear=1;st.broke=true;st.fix=0;
    if(!SIM&&!wearSeen){wearSeen=1;toast(tr('f_broke'))}}
}
let wearSeen=0;
/* Returns true when the pump is out of action this frame. */
/* True when nothing on this plaza can take another customer: every pump that
   was opened and staffed is broken. The shop lives off the drivers who fill
   up, so it earns nothing either once the pumps are down. */
function nothingEarning(){
  for(const sp of shops){
    const S0=SHOPS[sp.t];if(!sp.n)continue;
    for(let k=0;k<sp.n;k++){
      const st=sp.st[k];
      if(!st||!has('h'+sp.t+k))continue;
      if(!S0.fu&&!S0.pw)return false;      /* a business that needs no pump */
      if(!st.broke)return false;
    }
  }
  return true;
}
function broken(sp,k,st,f,dt){
  if(!st.broke)return false;
  /* An attendant pumps petrol; they do not mend the pump. Either the engineer
     sees to it or the player walks over, which is what makes hiring the
     engineer worth the money once there are pumps across the forecourt. */
  const pd=padAt(sp,k);
  const hand=has('mech1')?1:sf(false,pd[0],pd[1],'fix'+sp.t+k);
  if(hand>0){
    st.fix=(st.fix||0)+dt*hand;
    if(st.fix>=REPAIR_S){
      const fee=repairFee(sp);
      const onCredit=PS.coins<fee&&nothingEarning();
      if(PS.coins>=fee||onCredit){
        if(onCredit)fuelDebt+=fee;
        else{PS.coins-=fee;if(!SIM)setMoney(false)}
        st.broke=false;st.wear=0;st.fix=0;
        if(!SIM){burst(stX(sp,k),stY(sp),'#9fe6a0');if(onCredit)toast(tr('f_rescue'))}
      }
      else st.fix=REPAIR_S;   /* waiting on the money */
    }
  }
  return true;
}
const storeCapAt=(k,l)=>Math.round((STORE_BASE[k]||260)*(1+.8*l));
const storeCap=k=>storeCapAt(k,lvl('store'));
const unloadRateAt=l=>22*(1+.35*l);
/* the fullest-to-emptiest of the tanks, for the bar at the top of the screen */
const fuelFrac=()=>{let f=1;for(const k in stores)if(stores[k].cap)f=Math.min(f,stores[k].w/stores[k].cap);return f};
/* Litres a second onto the forecourt with one person on the hose. */
const unloadRate=()=>unloadRateAt(lvl('flow'));
const TANKER_GAP=26,TANKER_LOW=.6;
/* A lorry brings most of a tankful, so a bigger tank means a bigger delivery
   and not simply a longer wait for the same 210 litres. Without this the gap
   between deliveries stayed around two and a half minutes however much was
   bought: every new pump burned fuel as fast as the new tank could hold it,
   and the forecourt never stopped being interrupted. */
const tankerLoad=k=>{const cap=(stores[k]&&stores[k].cap)||260;
  return Math.round(Math.max(120,cap*.82))};
const TANKER_IN=[-5.5,5.4],TANKER_BAY=[1.4,5.4],TANKER_OUT=[44,5.4],TANKER_SPEED=5.2;
/* Where somebody stands to work the hose. Beside the parked tanker, clear of
   the pump lane so the two jobs do not fight over the same square. */
const HOSE=[TANKER_BAY[0]+1.5,TANKER_BAY[1]+1.9];

const fuelKinds=()=>{const out=[];
  for(const sp of shops){const f=SHOPS[sp.t].fu;if(f&&out.indexOf(f[0])<0)out.push(f[0])}
  return out};
/* Settled once when the plaza is built. fuelTick and the draw loop both ask
   this every frame, and working it out each time allocated an array sixty
   times a second on plazas that have no fuel at all. */
let fuelPlaza=false;
const isFuelPlaza=()=>fuelPlaza;
/* How much of a kind a customer takes, so a pump can be gated before a car is
   let onto it rather than stranding one on a dry pump. */
const fuelNeed=sp=>{const f=SHOPS[sp.t].fu;return f?f[1]:0};
const storeOf=sp=>{const f=SHOPS[sp.t].fu;return f?stores[f[0]]:null};
function mayPump(sp){const st=storeOf(sp);return!!st&&st.w>=fuelNeed(sp)}
function takeFuel(sp){const st=storeOf(sp);if(st)st.w=Math.max(0,st.w-fuelNeed(sp))}
/* What the supplier keeps from a sale while the forecourt is in arrears. */
function settleDebt(coins){
  if(fuelDebt<=0||coins<=0)return coins;
  const cut=Math.min(fuelDebt,coins*DEBT_CUT);
  fuelDebt-=cut;fuelSpend+=cut;
  if(fuelDebt<.01)fuelDebt=0;
  return coins-cut;
}

function buildStores(){
  stores={};tankerT=0;tankerSeen=0;fuelSpend=0;wearSeen=0;fuelDebt=0;
  power={w:0,cap:0};
  if(shops.some(s=>SHOPS[s.t].pw)){power.cap=gridCap();power.w=power.cap}
  const kinds=fuelKinds();fuelPlaza=kinds.length>0;
  for(const k of kinds)stores[k]={w:0,cap:storeCap(k)};
  /* a forecourt nobody has opened yet starts with fuel in the ground, so the
     first thing a player does is serve a car rather than wait for a lorry */
  for(const k in stores)stores[k].w=stores[k].cap;
}
/* An upgrade to the tanks has to reach the tanks that are already there. Called
   from recalc, so buying one takes effect where the player is standing rather
   than the next time the plaza is opened. */
function syncStores(){
  if(power.cap){power.cap=gridCap();power.w=Math.min(power.w,power.cap)}
  if(!fuelPlaza)return;
  for(const k in stores){stores[k].cap=storeCap(k);stores[k].w=Math.min(stores[k].w,stores[k].cap)}}
const restoreStores=syncStores;

/* the first shop that draws on a kind, for working out a car's measure */
const sp0=tk=>shops.find(s=>{const f=SHOPS[s.t].fu;return f&&f[0]===tk.to})||shops[0];
const lowestStore=()=>{let id=null,worst=2;
  for(const k in stores){const r=stores[k].cap?stores[k].w/stores[k].cap:1;if(r<worst){worst=r;id=k}}
  return id};
/* A lorry carries one kind, so each fuel is called for on its own: a forecourt
   out of diesel is not helped by a tanker of petrol. One lorry per kind at a
   time, and the bay takes them in turn. */
const comingFor=k=>tankers.some(t=>t.to===k);
const wantsFuel=k=>stores[k]&&stores[k].cap&&stores[k].w<stores[k].cap*TANKER_LOW;
const nextKind=()=>{let id=null,worst=2;
  for(const k in stores){if(comingFor(k)||!wantsFuel(k))continue;
    const r=stores[k].w/stores[k].cap;if(r<worst){worst=r;id=k}}
  return id};

function fuelTick(dt){
  gridTick(dt);
  if(!isFuelPlaza())return;
  tankerT+=dt;
  /* A lorry is sent for when the tanks run down, not on a clock, so a plaza
     that is barely selling is not buried in deliveries it cannot use. */
  const want=nextKind();
  if(want&&tankers.length<2&&tankerT>TANKER_GAP){
    tankerT=0;
    /* queue behind any lorry already at the bay */
    const y=TANKER_IN[1]+tankers.length*2.4;
    tankers.push({x:TANKER_IN[0],y,st:'in',t:0,load:tankerLoad(want),to:want,bay:tankers.length});
  }
  for(let i=tankers.length-1;i>=0;i--){
    const tk=tankers[i];
    if(!stores[tk.to])tk.to=lowestStore();
    if(tk.st==='in'){
      tk.x=Math.min(TANKER_BAY[0],tk.x+TANKER_SPEED*dt);
      if(tk.x>=TANKER_BAY[0]-1e-6){tk.x=TANKER_BAY[0];tk.st='wait';tk.t=0;
        if(!SIM&&!tankerSeen){tankerSeen=1;toast(tr('f_tanker'));popOn('hose')}}
    }else if(tk.st==='wait'){
      tk.t+=dt;
      const st=stores[tk.to];
      if(!st||tk.load<=0||st.w>=st.cap){tk.st='out';continue}
      /* somebody has to work the hose: the player standing there, or the hand
         hired to do it - the same bargain every other job in the game makes */
      const f=sf(has('fr1'),HOSE[0],tk.y+1.9,'fr1');
      if(f<=0)continue;
      let moved=Math.min(unloadRate()*f*dt,tk.load,st.cap-st.w);
      /* paid for by the litre as it is pumped in. Never more than there is in
         the till: a forecourt that cannot pay takes what it can afford rather
         than going into debt or stalling the delivery for ever. */
      const price=fuelBuy(tk.to);
      /* A forecourt with nothing in the ground and nothing in the till cannot
         sell to earn the money to buy fuel to sell. The supplier drops off
         enough to restart on credit rather than leave the plaza dead. */
      /* Enough to serve a few cars, not just enough to stop being empty:
         a litre in the ground is no use when a car takes nine. */
      const need=fuelNeed(sp0(tk))||9;
      const dry=PS.coins<price*need*2&&st.w<need*8;
      if(price>0&&!dry){const afford=PS.coins/price;if(moved>afford)moved=Math.max(0,afford)}
      if(dry)moved=Math.min(moved,need*8-st.w);
      if(moved<=0)continue;
      const bill=moved*price;
      if(dry)fuelDebt+=bill;                 /* on the slate, not free */
      else{PS.coins=Math.max(0,PS.coins-bill);fuelSpend+=bill}
      st.w+=moved;tk.load-=moved;
      if(!SIM)setMoney(false);
      if(!SIM&&Math.random()<.06)fly('cash',tk.x,tk.y,.8,st.x||tk.x,tk.y,.2);
    }else{
      tk.x+=TANKER_SPEED*dt;
      if(tk.x>TANKER_OUT[0])tankers.splice(i,1);
    }
  }
}

/* What a forecourt sells while the game is shut comes out of the ground. Without
   this a plaza earned from the same tankful every morning for ever, which is
   the one way time away could be farmed.
   With the hand hired the lorries keep arriving and the tanks hold their level;
   that is what the hire is for, and what the rate in autonomousRate assumes. */
/* How many cars a pump gets through while the game is shut, over a window of
   `sec` seconds. The money and the fuel are both worked out from this one
   number: when they were worked out separately - the earnings spreading the
   tank across four hours however brief the absence, the fuel going at the
   pumps' own speed - a minute away emptied the tanks and paid nothing. */
/* Cars a minute while the game is shut: what the attendants can put through,
   what the forecourt's own trade brings onto it, and the share of custom a
   plaza keeps with nobody there. The second of those was missing, so buying
   pumps raised the fuel burned past the number of cars that ever arrive. */
/* The pumps that can take a car right now: bought, staffed, and not broken.
   A broken pump serves nobody, so it is not a pump for any of this. */
function workingPumps(sp){
  const out=[];
  for(let k=0;k<sp.n;k++){
    const st=sp.st[k];
    if(has('h'+sp.t+k)&&st&&!st.broke)
      out.push({k:k,st:st,crew:1+.15*lvl('crewWork-h'+sp.t+k)});
  }
  return out;
}
function fuelFlow(sp){
  const S0=SHOPS[sp.t];
  let stations=0;
  for(const p of workingPumps(sp))stations+=p.crew;
  if(!stations)return 0;
  return Math.min(stations/svcTime(sp),Math.pow(sp.n,.85)/S0.t)*OFF_SHARE;
}
/* How many more cars the working pumps can take before they are all worn out,
   counted from the wear each one carries now rather than from new. A pump at
   96% of its life has 4% of it left, not a whole one. */
function durabilityLeft(sp){
  const r=wearRate(sp);
  if(!(r>0))return Infinity;
  let cars=0;
  for(const p of workingPumps(sp))cars+=Math.max(0,1-(p.st.wear||0))/r;
  return cars;
}
/* One answer for how a spell away goes on one forecourt: the cars each working
   pump takes, pump by pump, with none of them taking more than it has life
   for. The money, the fuel out of the ground and the wear on the equipment are
   all read off this, so the three can never tell different stories. */
function offlinePlan(sp,sec){
  const out={cars:0,each:[]};
  const pumps=workingPumps(sp);
  const st=storeOf(sp);
  if(!pumps.length||!st||!(sec>0))return out;
  let demand=fuelFlow(sp)*sec;
  /* with nobody hired to meet the lorries, the forecourt sells what is in the
     ground and no more; with the hand, deliveries keep it topped up */
  if(!has('fr1'))demand=Math.min(demand,st.w/fuelNeed(sp));
  /* with an engineer the pumps are mended as fast as they wear, so none of
     them runs out; without one, each has only what is left of its life */
  const r=has('mech1')?0:wearRate(sp);
  const room=pumps.map(p=>r>0?Math.max(0,1-(p.st.wear||0))/r:Infinity);
  const take=pumps.map(()=>0);
  /* Share the demand out by how fast each pump serves, then hand what a worn
     pump cannot take to the ones that still can, until there is nothing left
     to place or nowhere left to put it. A pump at 4% of its life takes 4% of a
     life's worth of cars and no more, and the rest does not quietly survive
     into the next spell away. */
  let left=Math.max(0,demand),guard=0;
  while(left>1e-9&&guard++<16){
    let weight=0;const open=[];
    for(let i=0;i<pumps.length;i++)if(take[i]<room[i]-1e-9){open.push(i);weight+=pumps[i].crew}
    if(!open.length||!(weight>0))break;
    let moved=0;
    for(const i of open){
      const give=Math.min(left*pumps[i].crew/weight,room[i]-take[i]);
      take[i]+=give;moved+=give;
    }
    if(moved<=1e-9)break;
    left-=moved;
  }
  for(let i=0;i<pumps.length;i++){out.each.push({st:pumps[i].st,cars:take[i]});out.cars+=take[i]}
  return out;
}
function fuelSales(sp,sec){return offlinePlan(sp,sec).cars}
/* Take the plan and make it true: the fuel those cars drank out of the ground,
   and the wear they put on the pump that served them. `share` is how much of
   the plan was actually paid for - the money is capped by the rate the
   forecourt had when the game was shut, and what is not paid for is not sold
   either, so nothing is burned or worn for income that never arrived. */
function offlineFuelUse(sec,share){
  if(!fuelPlaza||!(sec>0))return 0;
  const f=share===undefined?1:Math.max(0,Math.min(1,share));
  let used=0;
  if(!(f>0))return 0;
  const r=has('mech1')?0:1;      /* an engineer mends as fast as it wears */
  for(const sp of shops){
    const S0=SHOPS[sp.t];if(!sp.n||!S0.fu)continue;
    const st=storeOf(sp);if(!st)continue;
    const plan=offlinePlan(sp,sec);
    const rate=wearRate(sp);
    for(const p of plan.each){
      const cars=p.cars*f;
      if(!(cars>0))continue;
      if(r&&rate>0){
        p.st.wear=Math.min(1,(p.st.wear||0)+rate*cars);
        if(p.st.wear>=1-1e-9){p.st.wear=1;p.st.broke=true;p.st.fix=0}
      }
    }
    /* With a pump hand the tanks are kept topped up from the deliveries that
       arrive while the game is shut, so the fuel is paid for in the rate
       rather than taken out of the ground here. */
    if(has('fr1'))continue;
    const take=Math.min(st.w,plan.cars*f*fuelNeed(sp));
    st.w-=take;used+=take;
  }
  return used;
}
/* Run before the rate is worked out, so the pumps the engineer mends are the
   pumps that earn. Without an engineer this does nothing: a broken pump stays
   broken until somebody sees to it. */
function offlineRepairs(){
  if(!fuelPlaza||!has('mech1'))return 0;
  let mended=0;
  for(const sp of shops){
    const S0=SHOPS[sp.t];if(!sp.n||!(S0.fu||S0.pw))continue;
    for(let k=0;k<sp.n;k++){
      const st=sp.st[k];
      if(!st||!st.broke||!has('h'+sp.t+k))continue;
      const fee=repairFee(sp);
      if(PS.coins>=fee)PS.coins-=fee;
      else fuelDebt+=fee;            /* on the supplier's book, like the fuel */
      st.broke=false;st.wear=0;st.fix=0;mended++;
    }
  }
  return mended;
}


/* ---- the chapter's plazas ----
   Only the first is built. The remaining four are the next piece of work, and
   the shape of this one is what the rest are judged against. */
const FUEL_PLAZAS=[
  {shops:['G'],pm:1,g:.9,m:15.0,nm:'fp0',feat:[],pal:['#cdd3dc','#eceff3','#d8dde4','#53657a','#6f839b']},
  /* Diesel joins the forecourt: a second tank under the ground, its own
     lorries, and a queue that empties at its own pace. */
  {shops:['G','I'],pm:5,g:.9,m:23.2,nm:'fp1',feat:['train'],pal:['#c6cfd6','#e9eef1','#d3dae0','#4c6374','#688298']},
  /* A shop on the forecourt, stocked by its own supplier, living off the
     drivers who have just filled up. */
  {shops:['G','I','Z'],pm:25,g:.9,m:33.5,nm:'fp2',feat:['train','mood'],pal:['#cdd7cb','#edf2ea','#dae2d6','#4f6b54','#6b8d70']},
  /* Chargers, and a grid that refills itself. */
  {shops:['G','I','E','Z'],pm:120,g:.9,m:37.0,nm:'fp3',feat:['train','mood','rep'],pal:['#c6d6d6','#e8f1f1','#d2e0e0','#3f6b68','#5c908c']},
  /* The last one: everything the chapter has taught, at the scale it has
     been building towards, with six of every pump. */
  {shops:['G','I','E','Z'],pm:600,g:.9,m:41.0,nm:'fp4',feat:['train','mood','rep','dev'],pal:['#d8cfc2','#f3ece0','#e4dacb','#6b5640','#8d755a']}
];

/* The tanker and the fuel under the forecourt are part of a plaza in progress,
   so they travel with it. Registered rather than written into restoreLive. */
liveEntity('stores',
  ()=>Object.assign({_debt:fuelDebt},Object.fromEntries(Object.keys(stores).map(k=>[k,{w:stores[k].w,cap:stores[k].cap}]))),
  v=>{const src=(v&&typeof v==='object'&&!Array.isArray(v))?v:{};
    fuelDebt=Math.max(0,+src._debt||0);
    for(const k in stores){const s=src[k];
      if(s&&typeof s==='object'){
        stores[k].cap=storeCap(k);
        stores[k].w=Math.max(0,Math.min(stores[k].cap,+s.w||0));
      }}});

/* ---- the shop feeds off the pumps ----
   A share of the drivers who fill up walk into the shop afterwards. The plaza
   already moves a served customer on to a second shop, but only ever a walk-in:
   a car leaves as a car. So the driver arrives at the shop as a customer of
   their own, which is the reason a forecourt keeps a shop at all. */
const CALL_IN=.38;
function shopCallIn(){
  const shop=shops.find(s=>s.t==='Z'&&s.n);
  if(!shop||shop.q.length>=5)return;
  if(Math.random()>=CALL_IN)return;
  shop.q.push(mkCust(shop));
}

/* ---- reputation, and what it is worth ----
   A forecourt people speak well of gets a better deal from its supplier and a
   better class of custom. The milestones are one-off: they mark the business
   growing up rather than paying out for ever. */
const REP_STEPS=[40,65,85];
function repCheck(){
  const r=repOf();
  const got=PS.repGot||0;
  for(let i=got;i<REP_STEPS.length;i++){
    if(r<REP_STEPS[i])break;
    PS.repGot=i+1;
    const prize=Math.round(price(shops[0]||{t:'G'})*120*(i+1));
    PS.coins+=prize;
    if(!SIM){setMoney(false);toast(tr('f_rep',[REP_STEPS[i]]));burst(player.x,player.y,'#f0c24a')}
  }
}
/* What a plaza has to have done before it is finished with, beyond the money:
   every shop open, every bay built and staffed, and a name worth having. */
function devLeft(){
  const out=[];
  if(!hasFeat('dev'))return out;
  for(const sp of shops){
    if(!sp.n){out.push({k:'d_open',a:[tr(sp.t)]});continue}
    const mx=SHOPS[sp.t].mx||4;
    const built=sp.n;let staffed=0;
    for(let k=0;k<built;k++)if(has('h'+sp.t+k))staffed++;
    if(built<mx)out.push({k:'d_bays',a:[tr(sp.t),built,mx]});
    else if(staffed<built)out.push({k:'d_staff',a:[tr(sp.t),staffed,built]});
  }
  const want=REP_STEPS[REP_STEPS.length-1];
  if(repOf()<want)out.push({k:'d_rep',a:[Math.round(repOf()),want]});
  return out;
}
const devReady=()=>devLeft().length===0;
