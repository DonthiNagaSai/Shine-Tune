/* ---------- hints ---------- */
function supplySrc(kind){
  if(kind==='cleanTowel'&&lau){for(const sp of shops)if(SHOPS[sp.t].bin&&sp.n&&count('bin'+sp.o,['dirtyTowel']))return PD['bin'+sp.o];
    for(let i=0;i<lau.n;i++)if(count('wout'+i,['cleanTowel']))return PD['wout'+i];return null}
  return PD['dep'+kind]||null}
function advice(){
  const st=player.stack,hk=k=>st.indexOf(k)>=0,A=(k,x,y,a,step)=>({k,x,y,a,step});
  /* The six-step walkthrough normally runs only on an untouched first plaza.
     Replaying it from the menu re-runs the same cascade wherever there is a
     laundromat, so a player can be reminded of the loop at any point. */
  if(lau&&(S.tut||(S.cur===0&&!has('cash')&&PS.coins===0&&!Object.values(PS.pp).some(v=>v>0)))){
    if(lau.cash>0)return A('h_cash',LCASH[0],LCASH[1],undefined,6);
    if(hk('cleanBag'))return A('h_bagServe',LCOUNT[0]+.7,LCOUNT[1],undefined,4);
    if(hk('dirtyBag')){const w=bestWasher(player.x);if(w)return A('h_dirty',LWX(w.w)-.8,8.0,undefined,2)}
    if(piles.counter.length&&lau.q[0]?.arr)return A('h_serve',LSERVE[0],LSERVE[1],undefined,5);
    for(let i=0;i<lau.n;i++)if(piles['wout'+i].length)return A('h_ready',LWX(i),9.1,undefined,3);
    for(let i=0;i<lau.n;i++)if(washers[i].run||washers[i].q.length||washers[i].inq.length)return A('wash_wait',LWX(i),9.1,undefined,3);
    if(piles.hamper.length)return A('h_hamper',LHAMP[0],LHAMP[1],undefined,1);
  }
  for(const c of allCust())if(c.pet&&c.pet.st==='run')return A('h_dog',c.pet.x,c.pet.y);
  if(hk('dirtyBag')||hk('dirtyTowel')){const w=bestWasher(player.x);return A('h_dirty',LWX(w?w.w:0)-.8,8.4)}
  if(hk('cleanBag'))return A(has('cash')?'h_bag':'h_bagServe',LCOUNT[0]+.7,LCOUNT[1]);
  for(const it of st){const r=rackNeed(it);if(r)return A('h_supply',PD[r.p].x,PD[r.p].y)}
  for(const it of st){const d=PD['dep'+it];if(d)return A('h_return',d.x,d.y)}
  /* Anything that has stopped a shop dead comes before the optional errands.
     These three used to sit below "collect your coins" and "you can afford
     this", both of which are available almost all the time, so a player whose
     car wash had run out of towels was told to pick up cash while cars queued
     up outside and both bays sat jammed with a car that could never be washed.
     A blocked shop earns nothing, so it is always the more useful thing to say. */
  if(waterWarn)return A('h_water',TANK[0],TANK[1]);
  /* A pump is out of fuel, not out of stock: point at the hose if a lorry is
     standing there, and otherwise say one is coming. */
  if(stockWarn&&SHOPS[stockWarn.t].fu){
    const tk=tankers.find(x=>x.st==='wait');
    return tk?A('f_hose',HOSE[0],HOSE[1]):A('f_dry')}
  if(stockWarn){const d=supplySrc(SHOPS[stockWarn.t].in);return d?A('h_stock',d.x,d.y):A('h_stock')}
  if(binWarn){const r=rackAt(binWarn);return A('h_bin',r[0],r[1]+(binWarn.kind==='car'?1.5:1.6))}
  if(tank.dryT>0)return A('h_water');
  if(isFuelPlaza()&&fuelFrac()<.3&&tankers.some(x=>x.st==='wait'))return A('f_hose',HOSE[0],HOSE[1]);
  if(devWarn){const left=devLeft();if(left.length)return A(left[0].k,undefined,undefined,left[0].a)}
  if(lau&&lau.q[0]?.arr&&lau.q[0].waited>30){
    if(!has('cash')&&piles.counter.includes('cleanBag'))return A('h_serve',LSERVE[0],LSERVE[1]);
    for(let i=0;i<lau.n;i++)if(count('wout'+i,['cleanBag']))return A('h_ready',LWX(i),9.1);
    if(piles.hamper.length&&totalWRoom()>0)return A('h_hamper',LHAMP[0],LHAMP[1])
  }
  for(const sp of shops)if(sp.cash>=price(sp)*4){const c=cashAt(sp);return A('h_cash',c[0],c[1])}
  let bp=null;for(const p of visPads())if(PS.coins>=p.cost-(PS.pp[p.id]||0)&&(!bp||p.cost<bp.cost))bp=p;
  if(bp)return A('h_buy',bp.x,bp.y,padLabel(bp));
  if(lau){for(let i=0;i<lau.n;i++)if(piles['wout'+i].length)return A('h_ready',LWX(i),9.1);
    if(piles.hamper.length&&totalWRoom()>0)return A('h_hamper',LHAMP[0],LHAMP[1]);
    if(!has('cash')&&piles.counter.length&&lau.q.length)return A('h_serve',LSERVE[0],LSERVE[1])}
  for(const sp of shops){if(sp.t==='L')continue;
    for(let k=0;k<sp.n;k++)if(!has('h'+sp.t+k)&&sp.st[k].c&&sp.st[k].c.arr){const p=padAt(sp,k);return A('h_station',p[0],p[1])}}
  if(UPG.some(u=>secOn(u.sec)&&lvl(u.id)<u.n&&PS.coins>=upCost(u)))return A('h_upg');
  return A('h_idle')}
function drawMini(){
  const m=$('miniMap'),mc=m.getContext('2d'),w=m.width,h=m.height;
  mc.clearRect(0,0,w,h);mc.fillStyle='#263c3d';mc.fillRect(0,0,w,h);
  const lo=PB.x0,hi=PB.x1,ylo=PB.y0,yhi=PB.y1,pad=7;
  const x=v=>pad+(v-lo)/(hi-lo)*(w-2*pad),y=v=>pad+(v-ylo)/(yhi-ylo)*(h-2*pad);
  mc.fillStyle='#667c70';mc.fillRect(x(lo),y(ylo),x(hi)-x(lo),y(yhi)-y(ylo));
  for(const sp of shops){const rw=sp.t==='L'?11:sp.kind==='car'?8:7;
    mc.fillStyle=sp.n?SHOPS[sp.t].c:'#53615d';mc.fillRect(x(sp.bx-1),y(sp.by-1),Math.max(4,x(sp.bx+rw)-x(sp.bx)),Math.max(5,y(sp.by+3)-y(sp.by-1)))}
  for(const p of visPads()){mc.fillStyle='#b9ffba';mc.fillRect(x(p.x)-2,y(p.y)-2,4,4)}
  if(curAdvice?.x!==undefined&&S.guide){mc.fillStyle='#ffcc4d';mc.beginPath();mc.arc(x(curAdvice.x),y(curAdvice.y),3,0,6.283);mc.fill()}
  mc.fillStyle='#fff';mc.strokeStyle='#182a26';mc.lineWidth=1.5;mc.beginPath();mc.arc(x(player.x),y(player.y),3.5,0,6.283);mc.fill();mc.stroke();
}
function updHud(){
  /* A forecourt has no water worth watching, so the same bar shows what it
     does run on: the fullest of the tanks under the ground. */
  const onFuel=isFuelPlaza(),f=onFuel?fuelFrac():tank.w/tankCap();
  $('wbar').style.width=Math.round(f*100)+'%';
  $('water').classList.toggle('low',f<.15);$('water').classList.toggle('fuel',onFuel);
  $('upDot').hidden=![...UPG,...crewUpgrades()].some(u=>(u.sec==='crew'||secOn(u.sec))&&lvl(u.id)<u.n&&PS.coins>=upCost(u));
  const t=Math.floor((PS.time%180)/180*24*60+8*60)%(24*60),hours=Math.floor(t/60),mins=t%60;
  $('dayTime').textContent=tr('day',dayIndex()+1)+' · '+String(hours).padStart(2,'0')+':'+String(mins).padStart(2,'0');
  $('satisfaction').textContent='★ '+Math.round(PS.mood)+'%';$('satisfaction').title=tr('happy');$('satisfaction').setAttribute('aria-label',tr('happy'));
  $('event').hidden=eventMult()===1;$('event').textContent=tr(eventMult()===2?'double':'rush');
  $('step').hidden=!curAdvice.step;$('step').textContent=curAdvice.step?tr('step',curAdvice.step):'';
  $('miniMap').hidden=!S.map;if(S.map)drawMini();
  $('zoomOut').disabled=S.zoom<=.65;$('zoomIn').disabled=S.zoom>=1.45;
}
