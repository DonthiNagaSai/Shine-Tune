/* ---------- build a plaza ---------- */
function enterPlaza(i){
  S.cur=i;PS=S.pl[i];PZ=PLZ[i];
  shops=[];lau=null;depots=[];piles={};PD={};washers=[];staff=[];fx=[];parts=[];outs=[];traffic=[];tankers=[];liveExtKept={};
  const def=PZ.shops,hasL=def.indexOf('L')>=0;
  const gorder=hasL?[0,1,2,3,4,5]:[2,3,4,0,1,5];
  let ci=0,gi=0;
  def.forEach((t,o)=>{
    const S0=SHOPS[t],sp={t,o,kind:t==='L'?'laundry':S0.k,q:[],st:[],sp:rnd(1,3),n:0,first:o===0,cash:Math.max(0,Number(PS.cashBank?.[t])||0)};
    if(t==='L'){sp.bx=0;sp.by=7.6}
    else if(S0.k==='car'){sp.bx=CARX[ci++];sp.by=CARY}
    else{const g=GSLOT[gorder[gi++]];sp.bx=g[0];sp.by=g[1]}
    for(let k=0,mx=SHOPS[sp.t].mx||4;k<mx;k++)sp.st.push({c:null,busy:false,prog:0,run:false});
    if(t==='L')lau=sp;
    shops.push(sp)});
  /* washers */
  for(let k=0;k<6;k++)washers.push({q:[],inq:[],t:0,run:false,idle:0});
  /* depots for supplies that the laundromat cannot make */
  const sup=[];
  for(const sp of shops){const s=SHOPS[sp.t].in;if(!s)continue;
    if(s==='cleanTowel'&&lau)continue;if(sup.indexOf(s)<0)sup.push(s)}
  sup.forEach((s,n)=>{const p=hasL&&n===0?[-3.4,7.3]:DEPOTXY[n];depots.push({s,x:p[0],y:p[1],t:0})});
  buildStores();   /* before buildSeq: what a plaza sells decides what it offers to buy */
  SEQ=buildSeq();UPG=buildUpg();recalc();calcBounds();
  PS.seqN=SEQ.length;   /* denominator for the plaza's progress, kept with the save */
  tank.w=tankCap();tank.dryT=0;
  waterTurn=waterT=waterHold=washerTurn=laundryCheckT=0;
  for(const sp of shops)stockUp(sp);
  for(const d of depots)piles['dep'+d.s]=depotLive(d.s)?Array(5).fill(d.s):[];
  const start=lau?[4,12.6]:[shops[0].bx+1,shops[0].by+(shops[0].kind==='car'?3.6:3.2)];
  player.x=cam.x=start[0];player.y=cam.y=start[1];viewSnap=true;sceneDirty=true;player.stack=[];earnAcc=0;earnT=0;
  if(!SIM){setMoney(false);
    /* resume what was running here; only seed a brand-new plaza */
    const resumed=restoreLive(PS.live);
    if(!resumed&&!Object.keys(PS.b).length&&PS.coins===0)seedScene();
    document.body.style.background=PZ.pal[0]}
}
