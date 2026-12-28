/* ---------- save ---------- */
const KEY='shine-tune-v1',OLDKEY='suds-screws-v3';
function autonomousRate(){
  let total=0,water=0;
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
    if(throughput>0){total+=throughput*price(sp);water+=throughput*(S0.w||0)}
  }
  return total*(water>pumpRate()?pumpRate()/water:1)*.30;
}
function saveData(){
  if(!SIM){PS.cashBank=Object.fromEntries(shops.map(sp=>[sp.t,sp.cash]));PS.offlineRate=autonomousRate();PS.live=liveState();S.last=Date.now()}
  return {cur:S.cur,maxP:S.maxP,lang:S.lang,snd:S.snd,mus:S.mus,pl:S.pl,last:S.last,offAt:S.offAt,offUsed:S.offUsed,seen:S.seen,zoom:S.zoom,guide:S.guide,map:S.map,outfit:S.outfit,decor:S.decor,tut:S.tut};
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
  const earned=Math.floor(Math.min(PS.offlineRate||0,autonomousRate())*elapsed);
  if(earned>0){PS.coins+=earned;setMoney(false);save()}
  return earned;
}
function loadLocal(){try{const v=localStorage.getItem(KEY);if(v)return JSON.parse(v);
  const old=localStorage.getItem(OLDKEY);return old?JSON.parse(old):null}catch(e){return null}}

