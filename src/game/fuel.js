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
const storeCap=k=>Math.round((STORE_BASE[k]||260)*(1+.8*lvl('store')));
/* Litres a second onto the forecourt with one person on the hose. */
const unloadRate=()=>22*(1+.35*lvl('flow'));
const TANKER_LOAD=210,TANKER_GAP=26,TANKER_LOW=.6;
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

function buildStores(){
  stores={};tankerT=0;tankerSeen=0;
  const kinds=fuelKinds();fuelPlaza=kinds.length>0;
  for(const k of kinds)stores[k]={w:0,cap:storeCap(k)};
  /* a forecourt nobody has opened yet starts with fuel in the ground, so the
     first thing a player does is serve a car rather than wait for a lorry */
  for(const k in stores)stores[k].w=stores[k].cap;
}
/* An upgrade to the tanks has to reach the tanks that are already there. */
function restoreStores(){for(const k in stores)stores[k].cap=storeCap(k)}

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
    tankerT=0;tankers.push({x:TANKER_IN[0],y:TANKER_IN[1],st:'in',t:0,load:TANKER_LOAD,to:lowestStore()});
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
      const moved=Math.min(unloadRate()*f*dt,tk.load,st.cap-st.w);
      st.w+=moved;tk.load-=moved;
      if(!SIM&&Math.random()<.06)fly('coin',tk.x,tk.y,.8,st.x||tk.x,tk.y,.2);
    }else{
      tk.x+=TANKER_SPEED*dt;
      if(tk.x>TANKER_OUT[0])tankers.splice(i,1);
    }
  }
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
  ()=>Object.fromEntries(Object.keys(stores).map(k=>[k,{w:stores[k].w,cap:stores[k].cap}])),
  v=>{const src=(v&&typeof v==='object'&&!Array.isArray(v))?v:{};
    for(const k in stores){const s=src[k];
      if(s&&typeof s==='object'){
        stores[k].cap=storeCap(k);
        stores[k].w=Math.max(0,Math.min(stores[k].cap,+s.w||0));
      }}});
