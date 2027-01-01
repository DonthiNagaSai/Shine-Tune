/* ---------- update ---------- */
const keys={};let joy=null;
/* Touch stick throttle. Nothing happens inside JOY_DEAD, so a resting thumb does not
   twitch the player; past it the speed scales with how far the stick is pushed and
   reaches full pace at JOY_FULL. JOY_MIN keeps the smallest useful push walking rather
   than crawling. Without this the drag vector was normalised and every push, however
   small, ran at full speed. Distances are CSS pixels from where the finger landed. */
const JOY_DEAD=12,JOY_FULL=56,JOY_MIN=.28;
function joyThrottle(m){return m<=JOY_DEAD?0:JOY_MIN+(1-JOY_MIN)*Math.min(1,(m-JOY_DEAD)/(JOY_FULL-JOY_DEAD))}
function inputDir(){let sx=0,sy=0,th=1;
  if(keys.ArrowLeft||keys.a)sx-=1;if(keys.ArrowRight||keys.d)sx+=1;if(keys.ArrowUp||keys.w)sy-=1;if(keys.ArrowDown||keys.s)sy+=1;
  if(joy){const dx=joy.x-joy.ox,dy=joy.y-joy.oy,jt=joyThrottle(Math.hypot(dx,dy));
    if(jt>0){sx=dx;sy=dy;th=jt}}
  if(!sx&&!sy)return null;const m=Math.hypot(sx,sy);sx/=m;sy/=m;
  let wx=sx+sy*1.15,wy=sy*1.15-sx;const wm=Math.hypot(wx,wy);return[wx/wm,wy/wm,th]}
function allCust(){const a=outs.slice();for(const sp of shops){for(const c of sp.q)a.push(c);for(const st of sp.st)if(st.c)a.push(st.c)}return a}
/* A car with no route left is simply where it needs to be. Restoring a save
   used to hand this a null path and throw, which killed the frame loop. */
function drive(c,pts,sp,dt){if(!pts||!pts.length)return true;
  while(c.seg<pts.length){const p=pts[c.seg],d=D(c.x,c.y,p[0],p[1]);
  if(d>.01)c.ax=Math.abs(p[0]-c.x)>Math.abs(p[1]-c.y)?'x':'y';
  if(d<=sp*dt){c.x=p[0];c.y=p[1];c.seg++;if(c.seg>=pts.length)return true;continue}
  c.x+=(p[0]-c.x)/d*sp*dt;c.y+=(p[1]-c.y)/d*sp*dt;return false}return true}

function update(dt){
  PS.time+=dt;gameT+=dt;stockWarn=null;fixWarn=null;devWarn=0;waterWarn=null;binWarn=null;
  objT=(objT||0)+dt;if(objT>=1){objT=0;checkObjectives()}
  if(SIM){let n=0;for(const sp of shops){if(sp.t==='L'){if(!has('cash')&&sp.q.length&&sp.q[0].arr)n++;continue}
      for(let k=0;k<sp.n;k++)if(!has('h'+sp.t+k)&&sp.st[k].c&&sp.st[k].c.arr)n++}
    simF=.65/Math.max(1,n);simBot()}
  else playerUpdate(dt);
  fuelTick(dt);
  tank.w=Math.min(tankCap(),tank.w+pumpRate()*dt);if(tank.dryT>0)tank.dryT-=dt;
  /* The turn only moves on once its holder could actually have drawn. Rotating
     on the clock alone let the user with the smaller draw take every refill:
     a washer needs a unit or two and a car wash three, so the tank never grew
     to three before the turn passed back to the washers. */
  waterT+=dt;waterHold+=dt;
  if(waterT>=WATER_TURN_S){waterT=0;const u=waterUsers();
    if(u.length>1&&(tank.w>=drawNeed(u[waterTurn%u.length])||waterHold>=WATER_HOLD_MAX)){
      waterTurn=(waterTurn+1)%u.length;waterHold=0}}
  /* Finish cycles and queue loads first, then let ready washers take
     turns at the shared tap. A fixed index order could give washer zero
     every drop of water while full washers farther down the row sat idle.
     Keep the waiting washer's turn until its entire load can draw. */
  if(lau){
    for(let i=0;i<lau.n;i++){const w=washers[i],out='wout'+i;
      if(w.run){w.t+=dt;if(w.t>=washTime()){for(const it of w.q)if(CLEANED[it])piles[out].push(CLEANED[it]);w.q=[];w.run=false;w.t=0;sfx('ding')}}
      else{while(w.q.length<loadCap()&&w.inq.length){w.q.push(w.inq.shift());fly(w.q[w.q.length-1],LWX(i)-.8,8.0,.5,LWX(i),8.0,.6)}
        if(w.q.length)w.idle+=dt}}
    const first=washerTurn%lau.n;
    for(let j=0;j<lau.n;j++){
      const i=(first+j)%lau.n,w=washers[i];
      if(w.run||!w.q.length||(w.q.length<loadCap()&&w.idle<=.6)||piles['wout'+i].length>=24)continue;
      washerTurn=i;
      if(!mayDraw('L',w.q.length)){tank.dryT=1.5;break}
      tank.w-=w.q.length;tookWater('L');w.run=true;w.t=0;washerTurn=(i+1)%lau.n
    }
  }
  /* depots refill */
  for(const d of depots){if(!depotLive(d.s))continue;d.t-=dt;if(d.t<=0){d.t=.4;const k='dep'+d.s;if(piles[k].length<14)piles[k].push(d.s)}}
  for(const sp of shops)sp.t==='L'?updLaundry(sp,dt):updShop(sp,dt);
  /* pets */
  for(const c of allCust()){const p=c.pet;if(!p)continue;
    if(p.st==='follow'){const tx=c.x-.15,ty=c.y+.6;p.x+=(tx-p.x)*Math.min(1,dt*7);p.y+=(ty-p.y)*Math.min(1,dt*7)}
    else if(p.st==='table'&&p.sp){p.x=stX(p.sp,p.k);p.y=p.sp.by}
    else if(p.st==='run'){p.tt-=dt;if(p.tt<=0||D(p.x,p.y,p.tx,p.ty)<.2){p.tt=1.6;const a=rnd(0,6.28),r=rnd(3,5.5);
        p.tx=Math.max(-2,Math.min(34,c.x+Math.cos(a)*r));p.ty=Math.max(4,Math.min(20,c.y+Math.sin(a)*r))}
      stepTo(p,p.tx,p.ty,3.1,dt);if(D(player.x,player.y,p.x,p.y)<.95){p.st='table';sfx('ding');vib(20);toast(tr('t_caught'))}}}
  for(let i=outs.length-1;i>=0;i--){const c=outs[i];c.wt+=dt;
    if(c.car){if(drive(c,c.path,7,dt))outs.splice(i,1)}
    else if(stepTo(c,c.ex,c.ey,2.8,dt))outs.splice(i,1)}
  if(!SIM){spawnTr-=dt;if(spawnTr<=0){spawnTr=rnd(2.5,6);traffic.push({x:PB.x1+13,col:pick(CARCOL)})}
    for(let i=traffic.length-1;i>=0;i--){traffic[i].x-=6*dt;if(traffic[i].x<PB.x0-15)traffic.splice(i,1)}}
  for(const h of staff)updStaff(h,dt);
  if(lau&&!SIM){laundryCheckT+=dt;if(laundryCheckT>=5){laundryCheckT=0;repairLaundry()}}
  earnT+=dt;if(earnT>=30){const r=earnAcc/earnT;PS.rate=PS.rate?PS.rate*.6+r*.4:r;earnAcc=0;earnT=0}
  if(SIM)return;
  for(let i=fx.length-1;i>=0;i--){fx[i].t+=dt/.22;if(fx[i].t>=1)fx.splice(i,1)}
  for(let i=shock.length-1;i>=0;i--){shock[i].t+=dt;if(shock[i].t>=.65)shock.splice(i,1)}
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vz-=p.g*dt;if(p.life<=0||p.z<0)parts.splice(i,1)}
  if(toastT>0){toastT-=dt;if(toastT<=0)$('toast').hidden=true}
  hintT-=dt;if(hintT<=0){hintT=.3;curAdvice=advice();const h=tr(curAdvice.k,curAdvice.a);if($('hint').textContent!==h)$('hint').textContent=h;updHud()}
  saveT-=dt;if(saveT<=0){saveT=8;save()}
}
let spawnTr=2;
function updLaundry(sp,dt){
  sp.sp-=dt;
  if(sp.sp<=0){sp.sp=5.2/(.55+.45*sp.n)*rnd(.75,1.25)/(eventMult()>1?1.12:1)/moodPull();if(sp.q.length<5)sp.q.push(mkCust(sp))}
  sp.q.forEach((c,i)=>{c.waited=(c.waited||0)+dt;const p=lqSlot(i);c.arr=stepTo(c,p[0],p[1],2.6,dt);if(!c.arr)c.wt+=dt;
    if(c.arr&&!c.dropped){c.dropped=true;for(let j=0;j<c.need;j++){piles.hamper.push('dirtyBag');fly('dirtyBag',c.x,c.y,.6,LHAMP[0],LHAMP[1],.4)}}});
  const h=sp.q[0];sp.t0=(sp.t0||0)-dt;
  if(h&&h.arr){const f=sf(has('cash'),LSERVE[0],LSERVE[1],'cash');
    const j=piles.counter.lastIndexOf('cleanBag');
    if(f>0&&sp.t0<=0&&j>=0){piles.counter.splice(j,1);h.got++;sp.t0=.22/f;fly('cleanBag',LCOUNT[0],LCOUNT[1],.8,h.x,h.y,.6);
      if(h.got>=h.need){pay(sp,h.need*price(sp)*(h.combo?1.5:1),h);sp.q.shift();depart(h)}}}}
function updShop(sp,dt){
  const S0=SHOPS[sp.t],n=sp.n;if(!n)return;
  sp.sp-=dt;
  if(sp.sp<=0){sp.sp=S0.t/Math.pow(n,.85)*rnd(.8,1.2)/(eventMult()>1?1.12:1)/moodPull();if(sp.q.length<4)sp.q.push(mkCust(sp))}
  for(let k=0;k<n;k++){const st=sp.st[k];if(!st.c&&sp.q.length){st.c=sp.q.shift();st.c.arr=false;st.c.seg=0;
    if(st.c.car)st.c.path=[[stX(sp,k),-3.4],[stX(sp,k),sp.by]]}}
  sp.q.forEach((c,i)=>{c.waited=(c.waited||0)+dt;if(c.car){c.seg=0;c.arr=drive(c,[cqSlot(sp,i)],6.5,dt)}
    else{const p=gqSlot(sp,i);c.arr=stepTo(c,p[0],p[1],2.6,dt)}if(!c.arr)c.wt+=dt});
  for(let k=0;k<n;k++){const st=sp.st[k],c=st.c;if(!c)continue;c.waited=(c.waited||0)+dt;
    if(!c.arr){c.arr=c.car?drive(c,c.path,c.seg===1&&sp.t==='C'?2.6:6,dt):stepTo(c,custAt(sp,k)[0],custAt(sp,k)[1],2.6,dt);
      /* Safety net, not normal play. Measured over twenty minutes the slowest
         car took 5.45s to reach its bay, so anything past STUCK_IN seconds is
         a customer that will never get there on its own, whatever the cause.
         Put it where it was going rather than let it hold the bay for ever. */
      if(!c.arr){c.inT=(c.inT||0)+dt;
        if(c.inT>STUCK_IN){const p=c.car?[stX(sp,k),stY(sp)]:custAt(sp,k);
          c.x=p[0];c.y=p[1];c.seg=c.path?c.path.length:0;c.arr=true;c.inT=0}}
      else c.inT=0;
      if(!c.arr){c.wt+=dt;continue}}
    const hired=has('h'+sp.t+k),pd=padAt(sp,k),f=sf(hired,pd[0],pd[1],'h'+sp.t+k);
    if(S0.fu&&broken(sp,k,st,f,dt)){if(!fixWarn)fixWarn=sp;continue}
    if(!st.busy){
      if(S0.in&&!piles['rack'+sp.o].length){if(!stockWarn)stockWarn=sp;continue}
      if(S0.fu&&!mayPump(sp)){if(!stockWarn)stockWarn=sp;continue}
      if(S0.pw&&!mayCharge(sp)){if(!stockWarn)stockWarn=sp;continue}
      if(S0.w&&!mayDraw(sp.t,S0.w)){tank.dryT=1.5;if(!waterWarn)waterWarn=sp;continue}
      if(f<=0)continue;
      if(S0.in)piles['rack'+sp.o].pop();if(S0.fu)takeFuel(sp);if(S0.pw)takePower(sp);if(S0.w){tank.w-=S0.w;tookWater(sp.t)}
      st.busy=true;st.prog=0;
      if(S0.fu)wearOn(sp,st);
      if(c.pet){c.pet.st='table';c.pet.sp=sp;c.pet.k=k}
      st.run=!SIM&&!hired&&!!c.pet&&Math.random()<.22;
      if(sp.t==='C')sfx('whoosh')}
    else{
      if(c.pet&&c.pet.st==='run'){if(f>0&&D(player.x,player.y,c.pet.x,c.pet.y)<.95)c.pet.st='table';continue}
      if(f<=0)continue;
      st.prog+=dt*f/svcTime(sp);if(sp.t==='C'&&st.prog>.65)c.clean=true;
      if(st.run&&st.prog>.45){st.run=false;c.pet.st='run';c.pet.tt=0;toast(tr('h_dog'));sfx('bark')}
      if(st.prog>=1){
        if(S0.bin&&lau){const bk='bin'+sp.o,bd=PD[bk];
          if(bd&&bd.cap!==undefined&&piles[bk].length>=bd.cap){if(!binWarn)binWarn=sp}
          piles[bk].push(S0.bin)}
        pay(sp,price(sp)*(c.combo?1.5:1),c);st.busy=false;st.prog=0;st.c=null;
        /* a driver who has just filled up often goes in for something: the
           shop lives off the pumps, which is why a forecourt has one */
        if(S0.fu)shopCallIn(c);
        if(c.pet)c.pet.st='follow';
        if(c.car){c.clean=true;c.seg=0;c.path=[[stX(sp,k),-3.4],[PB.x1+12,-3.4]];outs.push(c)}
        else depart(c)}}}}

function simBot(){
  for(const sp of shops){PS.coins+=settleDebt(sp.cash);sp.cash=0}
  let best=null,bc=1e30;
  for(const p of visPads()){if(p.id==='next'&&!devReady())continue;const c=p.cost-(PS.pp[p.id]||0);if(c<bc){bc=c;best=p}}
  for(const u of UPG){if(!secOn(u.sec)||lvl(u.id)>=u.n)continue;const c=upCost(u);if(c<bc){bc=c;best=u}}
  if(best&&PS.coins>=bc){PS.coins-=bc;if(best.cost!==undefined)buyPad(best);else{PS.u[best.id]=lvl(best.id)+1;recalc()}
    if(simLog)simLog.push([Math.round(PS.time),best.cost!==undefined?best.id:best.id+'+'+lvl(best.id),bc])}}

function playerUpdate(dt){
  const dir=inputDir();
  if(dir){const sp=pSpeed()*dir[2];player.x+=dir[0]*sp*dt;player.y+=dir[1]*sp*dt;player.wt+=dt*dir[2];player.still=0;player.moving=true}
  else{player.still+=dt;player.moving=false}
  collide(player);cam.x+=(player.x-cam.x)*Math.min(1,dt*6);cam.y+=(player.y-cam.y)*Math.min(1,dt*6);
  xferT-=dt;
  if(xferT<=0){let did=false;
    if(player.stack.length<carryCap())for(const k in PD){const d=PD[k];if(!d.src||!piles[k].length)continue;
      if(d.dep&&!rackNeed(d.dep))continue;
      if(D(player.x,player.y,d.x,d.y)<d.r){const it=piles[k].pop();player.stack.push(it);fly(it,d.x,d.y,d.z+.3,player.x,player.y,1.1);sfx('pick');vib(6);did=true;break}}
    if(player.stack.length){let done=false;
      for(let i=0;i<(lau?lau.n:0)&&!done;i++){if(wRoom(i)<=0)continue;
        const near=D(player.x,player.y,LWX(i)-.8,8.0)<1.5||(Math.abs(player.x-LWX(i))<.85&&player.y>6.6&&player.y<10.4);
        if(!near)continue;
        for(let j=player.stack.length-1;j>=0;j--)if(CLEANED[player.stack[j]]){const it=player.stack.splice(j,1)[0];
          washers[i].inq.push(it);washers[i].idle=0;fly(it,player.x,player.y,1.1,LWX(i)-.8,8.0,.5);sfx('drop');done=did=true;break}}
      if(!done)for(const k in PD){const d=PD[k];if(!d.acc||piles[k].length>=d.cap)continue;
        if(d.dep&&rackNeed(d.dep))continue;
        if(D(player.x,player.y,d.x,d.y)<d.r){let hit=false;
          for(let j=player.stack.length-1;j>=0;j--)if(d.acc.indexOf(player.stack[j])>=0){const it=player.stack.splice(j,1)[0];
            piles[k].push(it);fly(it,player.x,player.y,1.1,d.x,d.y,d.z+.2);sfx('drop');hit=did=true;break}
          if(hit)break}}}
    xferT=did?.075:.03}
  cashT-=dt;
  if(cashT<=0){cashT=.035;for(const sp of shops){if(sp.cash<=0)continue;const c=cashAt(sp);
    if(D(player.x,player.y,c[0],c[1])<1.35){const take=Math.min(sp.cash,Math.max(5*PZ.pm,Math.ceil(sp.cash/10)));
      sp.cash-=take;PS.coins+=settleDebt(take);setMoney();fly('cash',c[0],c[1],.3,player.x,player.y,.8);sfx('coin')}}}
  if(player.still>.18)for(const p of visPads()){
    if(D(player.x,player.y,p.x,p.y)<.8){
      /* A plaza that asks for a business wants one built, not just paid for. */
      if(p.id==='next'&&!devReady()){if(!devWarn)devWarn=1;continue}
      const paid=PS.pp[p.id]||0;if(paid>=p.cost){buyPad(p);break}if(!PS.coins)continue;
      const amt=Math.min(PS.coins,p.cost-paid,Math.max(1,Math.ceil(p.cost*dt/1.1)));
      PS.coins-=amt;PS.pp[p.id]=paid+amt;setMoney();
      payFx-=dt;if(payFx<=0){payFx=.06;fly('cash',player.x+rnd(-.25,.25),player.y+rnd(-.25,.25),.95,p.x+rnd(-.4,.4),p.y+rnd(-.4,.4),.12,1.25)}
      if(PS.pp[p.id]>=p.cost)buyPad(p);break}}
}

