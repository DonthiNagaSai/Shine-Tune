/* ---------- Fuel & Go ----------
   The one way a fuel plaza is not a Shine & Tune plaza: fuel is a quantity in
   a tank under the forecourt, not a thing anybody carries. Everything else is
   the machinery that already works - a pump is a bay with a queue, an attendant
   is a hire, the delivery is unloaded by standing on a spot, the way every
   other job in this game is done.

   A shop joins in by carrying `fu` in SHOPS: which store it draws from, and how
   much a customer takes. */

/* Underground storage, per fuel kind, for the plaza now open. */
let stores={},tankerT=0,tankerSeen=0;
const STORE_BASE={petrol:260,diesel:220};
/* What the forecourt pays the supplier for a litre, against the 2.11 it sells
   for. A station earns a margin on fuel, not the whole pump price: without
   this every litre was free and the plaza was pure profit, which is why it
   finished so much faster than a Shine & Tune plaza. A supply deal brings the
   price down, which is the first real business decision on the forecourt. */
const FUEL_BUY=1.32;
const fuelBuyAt=l=>FUEL_BUY*(1-.09*l);
const fuelBuy=()=>fuelBuyAt(lvl('supply'));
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
const wearRate=()=>WEAR_PER_CAR*(1-.16*lvl('service'));
const repairFee=sp=>Math.round(price(sp)*2.4);
const REPAIR_S=3.5;
function wearOn(sp,st){
  if(!SHOPS[sp.t].fu)return;
  st.wear=(st.wear||0)+wearRate();
  if(st.wear>=1){st.wear=1;st.broke=true;st.fix=0;
    if(!SIM&&!wearSeen){wearSeen=1;toast(tr('f_broke'))}}
}
let wearSeen=0;
/* Returns true when the pump is out of action this frame. */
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
      if(PS.coins>=fee){PS.coins-=fee;if(!SIM)setMoney(false);
        st.broke=false;st.wear=0;st.fix=0;
        if(!SIM)burst(stX(sp,k),stY(sp),'#9fe6a0');}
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
const tankerLoad=()=>{let cap=0;for(const k in stores)cap=Math.max(cap,stores[k].cap);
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
  const kinds=fuelKinds();fuelPlaza=kinds.length>0;
  for(const k of kinds)stores[k]={w:0,cap:storeCap(k)};
  /* a forecourt nobody has opened yet starts with fuel in the ground, so the
     first thing a player does is serve a car rather than wait for a lorry */
  for(const k in stores)stores[k].w=stores[k].cap;
}
/* An upgrade to the tanks has to reach the tanks that are already there. Called
   from recalc, so buying one takes effect where the player is standing rather
   than the next time the plaza is opened. */
function syncStores(){if(!fuelPlaza)return;
  for(const k in stores){stores[k].cap=storeCap(k);stores[k].w=Math.min(stores[k].w,stores[k].cap)}}
const restoreStores=syncStores;

/* the first shop that draws on a kind, for working out a car's measure */
const sp0=tk=>shops.find(s=>{const f=SHOPS[s.t].fu;return f&&f[0]===tk.to})||shops[0];
const lowestStore=()=>{let id=null,worst=2;
  for(const k in stores){const r=stores[k].cap?stores[k].w/stores[k].cap:1;if(r<worst){worst=r;id=k}}
  return id};
const storeLow=()=>{for(const k in stores)if(stores[k].cap&&stores[k].w<stores[k].cap*TANKER_LOW)return true;return false};

function fuelTick(dt){
  if(!isFuelPlaza())return;
  tankerT+=dt;
  /* A lorry is sent for when the tanks run down, not on a clock, so a plaza
     that is barely selling is not buried in deliveries it cannot use. */
  if(!tankers.length&&storeLow()&&tankerT>TANKER_GAP){
    tankerT=0;tankers.push({x:TANKER_IN[0],y:TANKER_IN[1],st:'in',t:0,load:tankerLoad(),to:lowestStore()});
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
      const f=sf(has('fr1'),HOSE[0],HOSE[1],'fr1');
      if(f<=0)continue;
      let moved=Math.min(unloadRate()*f*dt,tk.load,st.cap-st.w);
      /* paid for by the litre as it is pumped in. Never more than there is in
         the till: a forecourt that cannot pay takes what it can afford rather
         than going into debt or stalling the delivery for ever. */
      const price=fuelBuy();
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
      if(!SIM&&Math.random()<.06)fly('coin',tk.x,tk.y,.8,st.x||tk.x,tk.y,.2);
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
function fuelFlow(sp){
  const S0=SHOPS[sp.t];
  let stations=0;
  for(let k=0;k<sp.n;k++)if(has('h'+sp.t+k))stations+=1+.15*lvl('crewWork-h'+sp.t+k);
  if(!stations)return 0;
  return Math.min(stations/svcTime(sp),Math.pow(sp.n,.85)/S0.t)*OFF_SHARE;
}
function fuelSales(sp,sec){
  const st=storeOf(sp);if(!st||!(sec>0))return 0;
  let cars=fuelFlow(sp)*sec;
  /* with nobody hired to meet the lorries, the forecourt sells what is in the
     ground and no more; with the hand, deliveries keep it topped up */
  if(!has('fr1'))cars=Math.min(cars,st.w/fuelNeed(sp));
  /* and with nobody to mend them, each pump runs until it wears out and then
     stands idle: a night away does not repair itself */
  if(!has('mech1')){
    let stations=0;
    for(let k=0;k<sp.n;k++)if(has('h'+sp.t+k))stations++;
    const left=wearRate()>0?stations/wearRate():Infinity;
    cars=Math.min(cars,left);
  }
  return cars;
}
function offlineFuelUse(sec){
  if(!fuelPlaza||!(sec>0)||has('fr1'))return 0;
  let used=0;
  for(const sp of shops){
    const S0=SHOPS[sp.t];if(!sp.n||!S0.fu)continue;
    const st=storeOf(sp);if(!st)continue;
    const take=Math.min(st.w,fuelSales(sp,sec)*fuelNeed(sp));
    st.w-=take;used+=take;
  }
  return used;
}

/* ---- the chapter's plazas ----
   Only the first is built. The remaining four are the next piece of work, and
   the shape of this one is what the rest are judged against. */
const FUEL_PLAZAS=[
  {shops:['G'],pm:1,g:.9,m:13.0,nm:'fp0',pal:['#cdd3dc','#eceff3','#d8dde4','#53657a','#6f839b']}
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
