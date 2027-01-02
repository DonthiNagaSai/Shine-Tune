/* ---------- save ---------- */
const KEY='shine-tune-v1',OLDKEY='suds-screws-v3',BAKKEY='shine-tune-unreadable';
/* Version 1 is every build up to 1.6: one chapter's progress at the top level.
   Version 2 moves that progress under its chapter id so the other seven can sit
   beside it. Settings, language and the offline budget stay at the top level,
   because they belong to the player rather than to a chapter. */
const SAVE_V=2;

/* Reading a save means reading a file the player's browser may have mangled, a
   build from a year ago may have written, or a half-finished write may have
   truncated. Every field goes through one of these, so a missing or absurd
   value becomes its default instead of an exception or a corrupt plaza. */
const vNum=(v,d,lo,hi)=>{const n=+v;return Number.isFinite(n)?Math.max(lo,Math.min(hi,n)):d};
const vBool=(v,d)=>typeof v==='boolean'?v:d;
const vObj=v=>(v&&typeof v==='object'&&!Array.isArray(v))?v:{};
const vArr=v=>Array.isArray(v)?v:[];
/* A plaza's own state, checked field by field against the shape newPS defines.
   Without this a save holding coins:"lots" put the string straight into the
   game, where it spread through every total it touched. Taking the shape from
   newPS rather than listing the fields here means a field added to a plaza is
   covered the day it is added. */
function vPS(raw){
  const base=newPS(),src=vObj(raw);
  /* Start from what was saved, so fields newPS does not declare - the daily
     objectives, the achievements, the live plaza - are kept rather than
     quietly dropped. Rebuilding only newPS's fields cost a player every
     objective they had finished. */
  const out=Object.assign({},src);
  for(const k in base){
    const d=base[k],v=src[k];
    if(typeof d==='number')out[k]=vNum(v,d,0,Number.MAX_SAFE_INTEGER);
    else if(typeof d==='boolean')out[k]=vBool(v,d);
    else if(d&&typeof d==='object')out[k]=vObj(v);
    else if(!(k in out))out[k]=d;
  }
  return out;
}

/* Each step upgrades one version to the next, so a save from any past build
   walks forward to the current one. A step never reads a field it has not been
   handed: if the old save lacks it, the default below applies. */
const MIGRATIONS={
  /* Everything at the top of a v1 save was Shine & Tune's, so it all moves
     under that chapter and nothing is dropped. */
  1:d=>({v:2,
    lang:d.lang,snd:d.snd,mus:d.mus,zoom:d.zoom,guide:d.guide,map:d.map,
    outfit:d.outfit,decor:d.decor,tut:d.tut,seen:d.seen,
    last:d.last,offAt:d.offAt,offUsed:d.offUsed,
    chap:CH0,chapters:{[CH0]:{cur:d.cur,maxP:d.maxP,pl:vArr(d.pl)}}})
};
/* A save with no version is a v1 save: the field did not exist before 1.6. */
function migrate(d){
  let v=vNum(d.v,1,1,999);
  while(v<SAVE_V){
    const step=MIGRATIONS[v];
    if(!step)return null;           /* a version we have no route from */
    d=step(d);
    const next=vNum(d.v,v+1,1,999);
    if(next<=v)return null;         /* a step that does not advance would spin */
    v=next;
  }
  return d;
}

/* A save that could not be read is copied aside rather than left to be written
   over by the fresh one that replaces it, so a player's progress is still on
   their device if the fault turns out to be ours. */
let saveFault=null;
function keepUnreadable(raw,why){
  saveFault=why;
  try{localStorage.setItem(BAKKEY,raw)}catch(e){}
}
/* sec: how long the game will have been shut. Given one, a forecourt is held
   to the fuel it has over that window; left out, the rate is the pumps' own,
   which is what gets stored in the save as a snapshot. */
function autonomousRate(sec){
  let total=0,water=0,fuelCoins=0;
  const runners=k=>staff.filter(h=>h.type===k).reduce((a,h)=>a+sCap(h)*sSpeed(h)/15,0);
  const lr=runners('lr'),towels=runners('tr'),supplies=runners('sr');
  for(const sp of shops){
    if(!sp.n)continue;
    if(sp.t==='L'){
      if(has('cash')&&lr>0){const loads=Math.min(lr/2,sp.n*loadCap()/washTime(),(.55+.45*sp.n)*2/5.2,(1+.15*lvl('crewWork-cash'))/.22);total+=loads*price(sp);water+=loads}
      continue;
    }
    const S0=SHOPS[sp.t];let stations=0;
    for(let k=0;k<sp.n;k++)if(has('h'+sp.t+k))stations+=(1+.15*lvl('crewWork-h'+sp.t+k));
    if(!stations)continue;
    let throughput=Math.min(stations/svcTime(sp),Math.pow(sp.n,.85)/S0.t);
    if(S0.in==='cleanTowel'&&lau)throughput=Math.min(throughput,towels/2,lau.n*loadCap()/washTime()/2);
    else if(S0.in)throughput=Math.min(throughput,supplies/Math.max(1,depots.length));
    /* A forecourt can only sell the fuel it has. With nobody hired to meet the
       tankers, what is in the ground is the whole of a day away: spread over
       the four hours that are paid for, that is the most it can earn. Hire the
       hand and the deliveries keep coming while the game is shut. */
    if(S0.fu){
      if(!storeOf(sp))continue;
      /* The very cars the fuel is drawn for, over the same window. The share a
         plaza keeps while nobody is there is already counted in fuelFlow, so
         this money is kept out of the total that is scaled by it below: taking
         it twice paid for three cars' worth of the ten the tank gave up. */
      throughput=sec>0?fuelSales(sp,sec)/sec:fuelFlow(sp);
      if(has('fr1'))throughput=Math.min(throughput,unloadRate()/fuelNeed(sp));
      /* A forecourt keeps the margin, not the pump price, while the game is
         shut exactly as it does while it is open. Fuel is only bought if the
         lorries are still being met; otherwise the tank is drawn down and that
         fuel was paid for when it arrived. Mending is only paid for if there
         is somebody to do it. */
      let per=price(sp);
      if(has('fr1'))per-=fuelNeed(sp)*fuelBuy(SHOPS[sp.t].fu[0]);
      if(has('mech1'))per-=wearRate(sp)*repairFee(sp);
      if(throughput>0&&per>0)fuelCoins+=throughput*per;
      continue;}
    if(throughput>0){total+=throughput*price(sp);water+=throughput*(S0.w||0)}
  }
  return total*(water>pumpRate()?pumpRate()/water:1)*OFF_SHARE+fuelCoins;
}
function saveData(){
  if(!SIM){PS.cashBank=Object.fromEntries(shops.map(sp=>[sp.t,sp.cash]));PS.offlineRate=autonomousRate();PS.live=liveState();S.last=Date.now()}
  /* The chapter being played lives in the ordinary globals; the rest are
     carried through exactly as they were read, so a chapter this build has
     never heard of still survives a round trip. */
  const chapters=Object.assign({},S.chapters);
  chapters[S.chap]={cur:S.cur,maxP:S.maxP,pl:S.pl};
  return {v:SAVE_V,lang:S.lang,snd:S.snd,mus:S.mus,zoom:S.zoom,guide:S.guide,map:S.map,
    outfit:S.outfit,decor:S.decor,tut:S.tut,seen:S.seen,
    last:S.last,offAt:S.offAt,offUsed:S.offUsed,
    chap:S.chap,chapters};
}
/* Put a loaded save into S. Split out of start() so the tests can run a save
   through the same path the game uses, rather than a copy of it that drifts. */
function readSave(sv){
  if(!sv||typeof sv!=='object')return false;
  S.lang=(typeof sv.lang==='string'&&T[sv.lang])?sv.lang:S.lang;
  S.snd=vBool(sv.snd,true);S.mus=vBool(sv.mus,true);
  S.zoom=vNum(sv.zoom,1,.65,1.45);
  S.guide=vBool(sv.guide,true);S.map=vBool(sv.map,true);
  S.outfit=vNum(sv.outfit,0,0,3)|0;S.decor=vNum(sv.decor,0,0,2)|0;
  S.tut=vBool(sv.tut,false);S.seen=vObj(sv.seen);
  S.last=vNum(sv.last,0,0,Number.MAX_SAFE_INTEGER);
  S.offAt=vNum(sv.offAt,0,0,Number.MAX_SAFE_INTEGER);
  S.offUsed=vNum(sv.offUsed,0,0,OFF_DAY_S);
  const chapters=vObj(sv.chapters);
  /* Inactive chapters are kept as they came, including any id this build does
     not know: dropping one would destroy a player's progress on an update. */
  S.chapters={};
  for(const id in chapters)S.chapters[id]=chapters[id];
  /* A save is a file on the device, so it can say anything. Knowing the
     chapter's name was never enough to be allowed into it: an edited save
     naming a locked chapter, or one this build has no plazas for, opens the
     first chapter instead. S.chap is cleared first so the gate reads the
     save's own progress rather than whatever game was in memory. */
  S.chap=null;
  let want=isChapter(sv.chap)?sv.chap:CH0;
  if(!chapterOpen(want))want=CH0;
  S.chap=want;
  delete S.chapters[S.chap];
  const mine=vObj(chapters[S.chap]);
  /* The table the whole game reads to know what a plaza is. Without this the
     save said "fuel" while every lookup still answered with Shine & Tune, so
     reopening the forecourt built the laundry and then saved it back over the
     forecourt's own slot. */
  const plazas=chapterPlazas(S.chap);
  PLZ=plazas;
  S.maxP=vNum(mine.maxP,0,0,Math.max(0,plazas.length-1))|0;
  S.cur=vNum(mine.cur,0,0,Math.max(0,plazas.length-1))|0;
  const pl=vArr(mine.pl);
  S.pl=plazas.map((_,i)=>vPS(pl[i]));
  return true;
}
function save(){if(SIM)return;try{localStorage.setItem(KEY,JSON.stringify(saveData()))}catch(e){}}
/* A day's worth of takings while away, not a visit's.
   The four hours used to be counted from the last save, so every time the game
   was reopened after a four-hour gap it paid out in full again: check in six
   times and a day away earned twenty-four hours of takings for half an hour of
   play, which is most of a player's money. The four hours are now a budget for
   the whole day, however often the game is opened. Someone who plays once a day
   is already capped at four hours and sees no change at all. */
const OFF_DAY_S=4*3600, OFF_WINDOW_MS=24*3600*1000;
/* A plaza left to itself serves this share of the customers it would with
   somebody there. It scales the money, so it has to scale what is used up to
   earn it: a forecourt that takes 30 per cent of the trade burns 30 per cent
   of the fuel, not all of it. */
const OFF_SHARE=.30;
function offlineLeft(now){
  if(!S.offAt||now-S.offAt>=OFF_WINDOW_MS||now<S.offAt)return OFF_DAY_S;
  return Math.max(0,OFF_DAY_S-(S.offUsed||0));
}
function awardOffline(now=Date.now()){
  const away=S.last>0?Math.max(0,(now-S.last)/1000):0;S.last=now;
  if(away<60)return 0;
  if(!S.offAt||now-S.offAt>=OFF_WINDOW_MS||now<S.offAt){S.offAt=now;S.offUsed=0}
  const elapsed=Math.min(away,OFF_DAY_S,offlineLeft(now));
  if(elapsed<60)return 0;
  S.offUsed=(S.offUsed||0)+elapsed;
  /* The engineer mends first, so the pumps that earn are the pumps that can.
     A mended forecourt is not the one the saved rate was taken from, so that
     figure is taken again: leaving it at the rate of a broken pump earned
     nothing while the fuel drained out of the ground all the same. */
  if(offlineRepairs()>0)PS.offlineRate=autonomousRate();
  const rate=autonomousRate(elapsed);
  const paid=Math.min(PS.offlineRate||0,rate);
  const earned=Math.floor(paid*elapsed);
  /* What was sold while the game was shut is gone, and the pumps that sold it
     are the worse for it - in the same proportion as the money that arrived,
     so a capped rate cannot burn fuel it was not paid for. */
  offlineFuelUse(elapsed,rate>0?paid/rate:0);
  /* The tills repay the supplier at half of every collection. Time away
     is the same income arriving later, so it repays on the same terms.
     Only the repayment is taken here: what the fuel and the repairs cost
     is already subtracted inside the rate, so nothing is charged twice. */
  let credited=0;
  if(earned>0){credited=settleDebt(earned);PS.coins+=credited;setMoney(false);save()}
  /* What the player is told is what reached them. The rest went to the
     supplier, and saying otherwise made the note look like a bug. */
  return Math.floor(credited);
}
function loadLocal(){
  let raw=null;
  try{raw=localStorage.getItem(KEY)||localStorage.getItem(OLDKEY)}catch(e){return null}
  if(!raw)return null;
  let data=null;
  try{data=JSON.parse(raw)}catch(e){keepUnreadable(raw,'not valid JSON');return null}
  if(!data||typeof data!=='object'||Array.isArray(data)){keepUnreadable(raw,'not a save');return null}
  let out=null;
  try{out=migrate(data)}catch(e){keepUnreadable(raw,'migration threw');return null}
  if(!out)keepUnreadable(raw,'no route from version '+vNum(data.v,1,1,999));
  return out;
}

