/* ---------- fair share of the tank ----------
   Every water user draws from one tank, and the washers are updated before the
   other shops, so when water ran short the washers took it first and a car wash
   or salon could sit blocked for as long as laundry kept arriving. Each water
   user now takes a turn: whoever holds the turn may always draw, and the others
   only while enough is left for the holder's own next draw. The turn passes as
   soon as its holder draws, and on a timer as well, so an idle shop never holds
   the rest up.
   The reserve used to be a flat 35% of capacity, which starved the shops with a
   big draw: a washer load empties the tank below that mark and the pump refills
   at under a unit a second, so a car wash asking for three units was blocked
   almost always, its queue filled to the cap, and no new cars arrived at all.
   Holding back exactly what the turn-holder needs keeps every user moving
   whatever the tank's size. */
/* A customer that has not reached its spot after this long is recovered rather
   than left holding the place. Normal arrivals take under six seconds. */
const STUCK_IN=15;
let waterTurn=0,waterT=0,waterHold=0,washerTurn=0,laundryCheckT=0;
/* A turn lasts WATER_TURN_S, but it is not given up until its holder could
   actually draw — capped at WATER_HOLD_MAX so a shop with a big draw cannot sit
   on the tap and starve the shops that only need a unit or two. */
const WATER_TURN_S=2,WATER_HOLD_MAX=6;
/* A forecourt has no washer, no laundry and no tap: the water tower that
   every Shine & Tune plaza carries has nothing to feed there, so it is not
   built. Read from the plaza's shop list, not from what is built yet, so the
   tower is there from the first morning on the plazas that do need it. */
function plazaUsesWater(){
  const list=(PZ&&PZ.shops)||[];
  for(const t of list){if(t==='L')return true;const S0=SHOPS[t];if(S0&&S0.w)return true}
  return false}
function waterUsers(){const u=[];
  if(lau&&lau.n)u.push('L');
  for(const sp of shops){if(sp.t==='L'||!sp.n)continue;if(SHOPS[sp.t].w)u.push(sp.t)}
  return u}
/* what one draw by this user costs: a washer takes a whole load, a shop its own w */
const drawNeed=t=>t==='L'?loadCap():((SHOPS[t]&&SHOPS[t].w)||0);
function mayDraw(who,need){
  if(tank.w<need)return false;
  const u=waterUsers();if(u.length<2)return true;
  const holder=u[waterTurn%u.length];
  if(holder===who)return true;
  return tank.w-need>=drawNeed(holder)}
function tookWater(who){const u=waterUsers();if(u.length<2)return;
  if(u[waterTurn%u.length]===who){waterTurn=(waterTurn+1)%u.length;waterHold=0}}
/* A plaza says which of the chapter's ideas it brings in, so the forecourt
   teaches one thing at a time instead of handing over everything at once. */
const hasFeat=f=>!!(PZ&&PZ.feat&&PZ.feat.indexOf(f)>=0);
/* Word gets round. A forecourt that keeps people waiting sees fewer of them,
   and one that serves them well is busier: the satisfaction figure at the top
   of the screen was only ever a number until now. Between three quarters and
   a fifth more custom, so it is worth minding without being punishing. */
const moodPull=()=>{if(!hasFeat('mood'))return 1;
  const m=Math.max(0,Math.min(100,PS.mood===undefined?100:PS.mood));
  return .75+.45*(m/100)};
/* Reputation follows satisfaction slowly, and is what the rewards read. */
const repOf=()=>Math.max(0,Math.min(100,PS.rep===undefined?0:PS.rep));
/* Trained hands work quicker. Training is bought per pump type, so a plaza
   with petrol and diesel chooses where to put the money. */
const trained=sp=>hasFeat('train')?Math.pow(.88,lvl(sp.t+'train')):1;
const svcTime=sp=>SHOPS[sp.t].t*Math.pow(.8,lvl(sp.t+'speed'))*trained(sp);
const price=sp=>Math.round(PZ.pm*SHOPS[sp.t].p*Math.pow(1.38,lvl(sp.t+'price')));
const nice=c=>{if(c<100)return Math.max(5,Math.round(c/5)*5);const m=Math.pow(10,Math.floor(Math.log10(c))-1);return Math.round(c/m)*m};
const shape=c=>30*Math.pow(c/30,PZ.g)*Math.pow(PZ.m,Math.min(1,Math.log(Math.max(1,c/30))/2.08));
const upCost=u=>nice(PZ.pm*shape(u.base*Math.pow(u.r,lvl(u.id))));
const stX=(sp,k)=>sp.bx+(sp.kind==='car'?CSTEP:GSTEP)*k;
const stY=sp=>sp.by;
const custAt=(sp,k)=>[stX(sp,k),sp.kind==='car'?sp.by:sp.by-1.1];
const padAt=(sp,k)=>[stX(sp,k),sp.by+(sp.kind==='car'?2.0:1.3)];
const addAt=(sp,k)=>[stX(sp,k),sp.by+(sp.kind==='car'?3.3:2.8)];
const rackAt=sp=>[sp.bx-(sp.kind==='car'?1.6:1.7),sp.by];
const cashAt=sp=>sp.t==='L'?LCASH:[sp.bx-(sp.kind==='car'?1.6:1.7),sp.by+(sp.kind==='car'?3.4:1.7)];

