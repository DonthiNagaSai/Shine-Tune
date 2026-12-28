/* ---------- staff ---------- */
function rackNeed(kind,force){let b=null,bs=-1;for(const sp of shops){const S0=SHOPS[sp.t];if(!sp.n||S0.in!==kind)continue;
  const k='rack'+sp.o,d=PD[k];if(!d||!piles[k])continue;const room=d.cap-piles[k].length;if(room<=0&&!force)continue;
  const sc=1-piles[k].length/d.cap;if(sc>bs){bs=sc;b={p:k}}}return b}
/* Where a given item belongs, whatever errand the hand holding it is on.
   Used when someone is holding something the place they are standing will not
   take: sending it to the right place is always better than offering it over
   and over, which froze that hand and starved whatever it supplied. */
function homeFor(kind){
  if(CLEANED[kind]){const w=bestWasher();if(w)return w}      /* still dirty */
  let r=rackNeed(kind);if(r)return r;                        /* a shop is waiting */
  if(kind==='cleanBag'&&piles.counter)return{p:'counter'};
  if(PD['dep'+kind]&&piles['dep'+kind])return{p:'dep'+kind};
  if(CLEANED[kind]){                                         /* washers all busy */
    if(kind==='dirtyBag'&&piles.hamper)return{p:'hamper'};
    for(const sp of shops)if(SHOPS[sp.t].bin&&piles['bin'+sp.o])return{p:'bin'+sp.o}}
  r=rackNeed(kind,1);if(r)return r;      /* the right rack, full: one over is fine */
  return null}
const urg=dst=>{if(dst.w!==undefined)return 1;const d=PD[dst.p];if(!d)return .5;return Math.max(.06,1-piles[dst.p].length/d.cap)};
function chooseJob(h){
  const c=[],all=h.type==='all',cap=all?carryCap():sCap(h),wr=totalWRoom();
  if(all||h.type==='lr'){if(lau){if(wr>0)c.push({src:'hamper',kinds:['dirtyBag'],wash:1});
    for(let i=0;i<lau.n;i++)c.push({src:'wout'+i,kinds:['cleanBag'],dst:{p:'counter'}})}}
  if(all||h.type==='tr'){if(lau){
    if(wr>0)for(const sp of shops)if(SHOPS[sp.t].bin&&sp.n&&piles['bin'+sp.o])c.push({src:'bin'+sp.o,kinds:['dirtyTowel'],wash:1});
    const r=rackNeed('cleanTowel');if(r)for(let i=0;i<lau.n;i++)c.push({src:'wout'+i,kinds:['cleanTowel'],dst:r})}}
  if(all||h.type==='sr')for(const d of depots){const r=rackNeed(d.s);if(r)c.push({src:'dep'+d.s,kinds:[d.s],dst:r})}
  let best=null,bs=0;
  for(const j of c){if(!j.wash&&!j.dst)continue;
    const amt=Math.min(count(j.src,j.kinds),j.wash?wr:sinkRoom(j.dst),cap);if(amt<1)continue;
    const sc=amt*(j.wash?1:urg(j.dst))+Math.random()*.2;
    if(sc>bs){bs=sc;best=j}}
  return best}
function nav(h,tx,ty){if(!lau)return[tx,ty];
  const a=h.y<7.6,b=ty<7.6;if(a===b)return[tx,ty];
  const lx=LWX(0)-1.25,rx=LWX(lau.n-1)+1.25,cx=h.x+(tx-h.x)*(7.6-h.y)/((ty-h.y)||1e-6);
  if(cx<lx||cx>rx)return[tx,ty];
  return[(Math.abs(h.x-lx)+Math.abs(tx-lx)<Math.abs(h.x-rx)+Math.abs(tx-rx))?lx-.15:rx+.15,7.6]}
function walk(h,tx,ty,sp,dt){const p=nav(h,tx,ty);stepTo(h,p[0],p[1],sp,dt);h.wt+=dt;collide(h);
  h.chk=(h.chk||0)+dt;if(h.chk>1){if(h.px!==undefined&&D(h.x,h.y,h.px,h.py)<.15){h.x+=rnd(-.7,.7);h.y+=rnd(.3,.9)}h.px=h.x;h.py=h.y;h.chk=0}}
function updStaff(h,dt){
  const all=h.type==='all',sp=all?pSpeed():sSpeed(h),cap=all?carryCap():sCap(h);
  if(h.st==='idle'){h.wait-=dt;if(h.wait<=0){const j=chooseJob(h);if(j){h.job=j;h.st='toSrc'}else h.wait=.4}
    if(h.st==='idle'&&D(h.x,h.y,h.hx,h.hy)>.2)walk(h,h.hx,h.hy,sp,dt)}
  else if(h.st==='toSrc'){const d=PD[h.job.src];if(!d){h.st='idle';return}
    if(D(h.x,h.y,d.x,d.y)<1.25){const j=h.job,n=Math.min(cap,j.wash?Math.max(1,totalWRoom()):sinkRoom(j.dst)),pile=piles[j.src];
      for(let i=pile.length-1;i>=0&&h.stack.length<n;i--)if(j.kinds.indexOf(pile[i])>=0)h.stack.push(pile.splice(i,1)[0]);
      if(h.stack.length){if(j.wash)j.dst=bestWasher()||{w:0};h.st='toDst';h.stuck=0}else{h.st='idle';h.wait=.3}}
    else walk(h,d.x,d.y,sp,dt)}
  else if(h.st==='toDst'){const j=h.job;
    if(j.wash&&sinkRoom(j.dst)<=0){const alt=bestWasher(h.x);if(alt)j.dst=alt}
    const p=sinkPos(j.dst);
    if(D(h.x,h.y,p[0],p[1])<(j.dst.w!==undefined?1.0:1.4)){h.dropT-=dt;
      if(h.dropT<=0){h.dropT=.1;
        /* Hand it over first and only let go if it was taken. Popping first
           and dropping the item when the destination refused it destroyed
           whatever the hand was holding. */
        if(sinkRoom(j.dst)>0){const it=h.stack[h.stack.length-1];
          if(sinkAdd(j.dst,it)){h.stack.pop();fly(it,h.x,h.y,1,p[0],p[1],.6);h.stuck=0}
          else{/* This place will not take it. Put it where it does belong, and
                  let go either way so the hand can never stall on one item. */
            const alt=homeFor(it);
            if(alt&&sinkAdd(alt,it)){const q=sinkPos(alt);fly(it,h.x,h.y,1,q[0],q[1],.6)}
            h.stack.pop();h.stuck=0}}
        else{h.stuck+=.1;if(h.stuck>2){h.stuck=0;const alt=j.wash?bestWasher():rackNeed(j.kinds[0]);if(alt)j.dst=alt}}}
      if(!h.stack.length){h.st='idle';h.wait=.15}}
    else walk(h,p[0],p[1],sp,dt)}}

