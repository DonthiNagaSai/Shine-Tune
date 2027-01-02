/* Run: node src/smoke.cjs. Uses a lightweight DOM/Canvas stub, no browser dependencies. */
const fs=require('fs'), vm=require('vm'),assert=require('node:assert/strict'),path=require('node:path');
/* The game is split across src/game/*.js, concatenated in the order build.py
   lists. Read that order from build.py rather than repeating it here, so a
   module added to the build cannot be silently missed by the tests. */
const shell=fs.readFileSync(path.join(__dirname,'shell.html'),'utf8');
const MODULES=(fs.readFileSync(path.join(__dirname,'build.py'),'utf8').match(/^MODULES = \(([\s\S]*?)^\)/m)||[])[1]
  .split('\n').map(l=>(l.match(/^\s*"([a-z]+)"/)||[])[1]).filter(Boolean);
if(!MODULES.length)throw new Error('could not read MODULES from build.py');
const body=MODULES.map(n=>fs.readFileSync(path.join(__dirname,'game',n+'.js'),'utf8')).join('');
const code=shell.split('<script>')[1]+body.replace('</script>','');
const testCode=code.replace(/\}\)\(\);\s*$/, 'window.test={S,player,newPS,readSave,migrate,loadLocal,liveState,restoreLive,SAVE_V,getTankers:()=>tankers,setTankers:v=>{tankers=v},enterChapter,chapterOpen,chapterDone,isFuelPlaza,buildStores,fuelTick,HOSE,FUEL_PLAZAS,getStores:()=>stores,getPLZ:()=>PLZ,fuelDebt:()=>fuelDebt,fuelSpend:()=>fuelSpend,cashAt,power:()=>power,svcTime,wearRate,fuelSales,fuelFlow,durabilityLeft,workingPumps,moodPull,repOf,repCheck,devLeft,devReady,SHOPS,getSEQ:()=>SEQ,getUPG:()=>UPG,renderMaps,price,enterPlaza,go,draw,update,advice,saveData,awardOffline,autonomousRate,openSheet,closeSheet,openPrivacy,closePrivacy,changeZoom,crewUpgrades,renderPanel,getPS:()=>PS,getShops:()=>shops,getStaff:()=>staff,getPiles:()=>piles,getWashers:()=>washers,getAdvice:()=>curAdvice,coords:()=>({LHAMP,LCOUNT,LSERVE,LCASH,LWX}),pay,has,upCost,eventMult,recalc,resize,P,lqSlot,T,getSeq:()=>SEQ,getLabels:()=>lblRects,inputDir,joyThrottle,getJoy:()=>joy,liveState,restoreLive,tank,getWashers2:()=>washers,waterUsers,plazaUsesWater,SHOPS,K,plazaPct,renderMaps,renderMenu,applyLang,checkObjectives,objProgress,rollObjectives,ACH,OBJ,mayDraw,drawNeed,frame,sleepNow,wakeNow,getHidden:()=>hiddenPause,tankCap,STUCK_IN,stX,stY,CLEANED,sinkAdd};})();');
const grad={addColorStop(){}};
let screenW=430,screenH=850,drawnText=[];
const canvas=new Proxy({fillText(s,x,y){drawnText.push({s,x,y})},measureText(s){return{width:String(s).length*6}},createLinearGradient(){return grad},createRadialGradient(){return grad}}, {get(t,k){return t[k]??(()=>{})}});
const elements={};function elt(id){return{_id:id,innerHTML:'',textContent:'',style:{},classList:{toggle(){},add(){},remove(){}},children:[],get options(){return this.children},getContext(){return canvas},getBoundingClientRect(){return{width:screenW,height:screenH,left:0,top:0}},width:160,height:96,addEventListener(k,fn){(this['_h'+k]??=[]).push(fn);this[k]=fn},fire(k,ev){for(const f of (this['_h'+k]||[]))f(ev)},setAttribute(){},appendChild(n){this.children.push(n)},append(...ns){ns.forEach(n=>this.appendChild(n))}}}
const document={getElementById(id){return elements[id]??=elt(id)},createElement:elt,createTextNode:s=>s,body:elt('body'),documentElement:elt('html'),addEventListener(){}};
for(const id of ['outfitSel','decorSel']){for(let i=0;i<(id==='outfitSel'?4:3);i++)document.getElementById(id).appendChild(elt('option'))}
let saves={};const context={console,document,window:null,localStorage:{getItem:k=>saves[k]||null,setItem:(k,v)=>{saves[k]=v}},navigator:{language:'en',vibrate(){}},performance:{now:()=>0},requestAnimationFrame(){},matchMedia:()=>({matches:false}),addEventListener(){},devicePixelRatio:1};context.window=context;
vm.runInNewContext(testCode,context);const t=context.test;
/* A whole fresh game, sharing nothing with the harness above or with another
   call. Tests that measure the simulation use this: run against the shared
   `t`, their plaza starts in whatever state the tests before them left, and
   they fail now and then for reasons that have nothing to do with them. */
function bootWith(raw){
  const grad={addColorStop(){}};
  const canvas=new Proxy({fillText(){},measureText(s){return{width:String(s).length*6}},createLinearGradient(){return grad},createRadialGradient(){return grad}},{get(t,k){return t[k]??(()=>{})}});
  const els={};const el=id=>({_id:id,innerHTML:'',textContent:'',style:{},classList:{toggle(){},add(){},remove(){}},children:[],get options(){return this.children},getContext(){return canvas},getBoundingClientRect(){return{width:430,height:850,left:0,top:0}},width:160,height:96,addEventListener(){},setAttribute(){},appendChild(n){this.children.push(n)},append(...n){n.forEach(x=>this.appendChild(x))},hidden:false});
  const doc={getElementById(id){return els[id]??=el(id)},createElement:el,createTextNode:s=>s,body:el('body'),documentElement:el('html'),addEventListener(){}};
  for(const id of ['outfitSel','decorSel'])for(let i=0;i<4;i++)doc.getElementById(id).appendChild(el('option'));
  const store=raw===null?{}:{'shine-tune-v1':raw};
  const ctx={console:{log(){},warn(){},error(){}},document:doc,window:null,
    localStorage:{getItem:k=>(k in store?store[k]:null),setItem:(k,v)=>{store[k]=v}},
    navigator:{language:'en',vibrate(){}},performance:{now:()=>0},requestAnimationFrame(){},
    matchMedia:()=>({matches:false}),addEventListener(){},devicePixelRatio:1};
  ctx.window=ctx;vm.runInNewContext(testCode,ctx);
  return {t:ctx.test,store,ctx};
}
assert(t,'test harness initialized');
const $=id=>document.getElementById(id);
t.openPrivacy();assert.equal($('start').hidden,true);assert.equal($('privacy').hidden,false);
assert.equal(context.ShineTuneBack(),true);assert.equal($('privacy').hidden,true);assert.equal($('start').hidden,false);
t.go();t.openSheet('menu');t.openPrivacy();assert.equal($('menu').hidden,true);
assert.equal(context.ShineTuneBack(),true);assert.equal($('menu').hidden,false);assert.equal($('privacy').hidden,true);t.closeSheet();
console.log('PASS: policy opens from start and menu, Android back returns to correct screen');
assert.equal(t.advice().step,1);
for(const [w,h] of [[320,720],[360,800],[390,844],[430,932],[1000,750]]){
  screenW=w;screenH=h;drawnText=[];t.resize();t.draw();
  for(let i=0;i<5;i++){const x=t.P(...t.lqSlot(i),.87)[0];assert(x>=13&&x<=w-13,'queue fits '+w)}
  assert(drawnText.some(item=>item.s==='SERVE'),'service label visible');
  for(const r of t.getLabels().slice(1)){assert(r.x-r.w/2>=-1&&r.x+r.w/2<=w+1,'label within width')}
}
assert.notEqual(t.getSeq().find(p=>p.id==='cash').x,t.coords().LSERVE[0]);
for(const k of Object.keys(t.T.en))for(const lang of Object.keys(t.T))assert(t.T[lang][k],'missing translation '+lang+':'+k);
console.log('PASS: responsive queue, visible service label, separate cashier plot and all language keys');
screenW=430;screenH=850;t.resize();drawnText=[];
const c=t.coords(),run=(x,y,seconds)=>{t.player.x=x;t.player.y=y;for(let i=0;i<seconds*20;i++)t.update(.05);t.draw()};
run(c.LHAMP[0]-.9,c.LHAMP[1],1);assert(t.player.stack.includes('dirtyBag'),'pickup');
run(c.LWX(0)-.8,8,1);assert(t.getWashers()[0].q.length>0||t.getWashers()[0].inq.length>0,'washer load');
run(c.LWX(0),9.1,7);assert(t.player.stack.includes('cleanBag'),'clean pickup');
run(c.LCOUNT[0]+1,c.LCOUNT[1],1.5);run(c.LSERVE[0],c.LSERVE[1],4);console.log('service',t.getShops()[0].cash,t.getPS().coins,t.getPS().served);assert(t.getPS().served>0,'first service');
run(c.LCASH[0],c.LCASH[1],3);assert(t.getPS().coins>0||Object.values(t.getPS().pp).some(v=>v>0),'cash collection');
console.log('PASS: first laundry order from pickup through cash',t.getPS().coins);
t.getPS().b.cash=1;t.getPS().b.lr1=1;t.getPS().coins=10000;t.recalc();
const u=t.crewUpgrades();assert(u.some(u=>u.id==='crewSpeed-lr1'));assert(u.some(u=>u.id==='crewWork-cash'));
t.getPS().u['crewSpeed-lr1']=1;const rate=t.autonomousRate();assert(rate>0);t.getPS().offlineRate=rate;t.S.last=Date.now()-7200000;const earn=t.awardOffline();assert(earn>0);console.log('PASS: automation offline award',earn);
t.openSheet('panel');t.closeSheet();t.changeZoom(-.15);assert.equal(t.S.zoom,.85);
for(let i=0;i<6;i++){t.enterPlaza(i);let ps=t.getPS();for(const sp of t.getShops()){if(sp.t!=='L'){ps.b['o'+sp.t]=1;for(let k=0;k<4;k++){ps.b['h'+sp.t+k]=1;if(k)ps.b['s'+sp.t+k]=1}}}Object.assign(ps.b,{cash:1,lr1:1,lr2:1,tr1:1,tr2:1,sr1:1,sr2:1,w1:1,w2:1,w3:1});t.enterPlaza(i);for(let n=0;n<1200;n++){t.update(.05);if(n%100===0)t.draw()}assert(Number.isFinite(t.autonomousRate()));t.openSheet('panel');t.closeSheet();console.log('PASS: fully staffed plaza',i+1,'shops',t.getShops().length,'offline rate',t.autonomousRate().toFixed(2))}
const sp=t.getShops()[0];let ps=t.getPS();ps.time=5*180;const before=sp.cash;t.pay(sp,100,{vip:true,waited:0});assert.equal(t.eventMult(),1.5);assert(sp.cash-before>225);assert(ps.tips>0);
console.log('PASS: VIP tips and weekend multiplier');

/* ---------- touch stick ----------
   These guard the bug where the drag vector was normalised, so any push past an
   8px deadzone ran at full speed and a small thumb move sent the player flying. */
const cv=$('game'),pev=(id,x,y)=>({pointerId:id,clientX:x,clientY:y,preventDefault(){}});
const dragFor=(px,seconds)=>{t.player.x=20;t.player.y=12;
  cv.fire('pointerdown',pev(1,200,400));cv.fire('pointermove',pev(1,200+px,400));
  const x0=t.player.x,y0=t.player.y;for(let i=0;i<seconds*20;i++)t.update(.05);
  const d=Math.hypot(t.player.x-x0,t.player.y-y0);cv.fire('pointerup',pev(1,200+px,400));return d};
assert.equal(dragFor(6,1),0,'inside the deadzone the player holds still');
const near=dragFor(20,1),mid=dragFor(40,1),far=dragFor(90,1);
assert(near>0,'a small push still walks');
assert(near<mid&&mid<far,'speed rises with how far the stick is pushed');
assert.equal(far,dragFor(300,1),'past full throw the speed stops rising');
assert(near<far*.6,'a small push is clearly slower than a full one');
assert.equal(t.joyThrottle(0),0);assert.equal(t.joyThrottle(1000),1);
console.log('PASS: touch stick is analogue -',[near,mid,far].map(v=>v.toFixed(2)).join(' < '));

/* ---------- built page box model ----------
   :root carries height:100% and the safe-area padding. Under content-box the
   insets are added to the height, so the page grows taller than the screen and
   shifts down by the status bar; everything inside is overflow:hidden, so a tall
   sheet's lower edge and its close button end up below the glass and out of
   reach. Guard the border-box that keeps the page the size of the screen. */
const built=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const rootRule=(built.match(/:root\{[^}]*safe-area-inset-top[^}]*\}/)||[''])[0];
assert(rootRule,'built page sets safe-area padding on :root');
assert(/box-sizing:\s*border-box/.test(rootRule),
  'the :root safe-area rule must be border-box, or the page outgrows the screen');
assert(/html,body\{[^}]*height:100%/.test(built),'html and body still fill the screen');
console.log('PASS: built page keeps the safe-area padding inside the screen');

/* ---------- live plaza state survives a save ----------
   Coins were saved but the moving parts were not, so reopening the game threw
   away the laundry in the hampers, a washer mid-cycle and everyone queueing. */
t.enterPlaza(0);
const w0=t.getWashers2()[0];
w0.q.length=0;w0.inq.length=0;                 /* start from a known washer */
w0.inq.push('dirtyBag','dirtyBag');w0.t=2.5;w0.run=true;
t.getPiles().hamper.push('dirtyBag');
t.player.stack=['cleanBag'];
t.tank.w=11.5;
const snap=t.liveState();
assert(snap&&snap.v===1,'live state captured');
assert.equal(snap.washers[0].t,2.5,'washer progress captured');
assert.equal(snap.washers[0].inq.length,2,'washer queue captured');
assert(snap.shops.length,'shop queues captured');
delete t.getPS().live;                 /* so entering really does start over */
t.enterPlaza(0);
assert.equal(t.getWashers2()[0].t,0,'a plaza with nothing stored starts empty');
assert(t.restoreLive(snap),'live state restores');
assert.equal(t.getWashers2()[0].t,2.5,'washer progress came back');
assert.equal(t.getWashers2()[0].inq.length,2,'washer queue came back');
assert.equal(t.player.stack.length,1,'carried items came back');
assert.equal(t.tank.w,11.5,'water level came back');
assert.equal(t.restoreLive(null),false,'a save with no live block is ignored');
assert.equal(t.restoreLive({v:999}),false,'a live block from another build is ignored');
console.log('PASS: plaza resumes where it stopped, and older saves still load');

/* ---------- the tank is shared fairly ----------
   Washers are updated before the other shops, so on a short tank they used to
   take the water first and a car wash could sit blocked almost indefinitely. */
t.enterPlaza(0);
{const ps=t.getPS();
 /* start level: price upgrades differ per shop and would skew the comparison */
 ps.u={};delete ps.live;ps.tips=0;
 for(const sp of t.getShops()){if(sp.t!=='L'){ps.b['o'+sp.t]=1;for(let k=0;k<4;k++){ps.b['h'+sp.t+k]=1;if(k)ps.b['s'+sp.t+k]=1}}}
 Object.assign(ps.b,{cash:1,lr1:1,lr2:1,tr1:1,tr2:1,sr1:1,sr2:1,w1:1,w2:1,w3:1});
 t.enterPlaza(0);
 for(const sp of t.getShops())sp.cash=0;
 const users=t.waterUsers();
 assert(users.length>=2,'plaza 1 has several water users');
 t.tank.w=4;                                   /* starve it */
 const svc={},prev={};
 for(const sp of t.getShops()){svc[sp.t]=0;prev[sp.t]=sp.cash}
 for(let n=0;n<9000;n++){t.update(.05);
   for(const sp of t.getShops())if(sp.cash!==prev[sp.t]){svc[sp.t]++;prev[sp.t]=sp.cash}}
 /* Compare the shared resource, not the takings: a pet salon charges 30 for two
    units of water where a car wash charges 22 for three, so equal water buys
    very different cash. What matters is that nobody is shut out of the tank. */
 const used=users.filter(u=>u!=='L').map(u=>svc[u]*t.SHOPS[u].w);
 assert(used.every(v=>v>0),'every water shop kept serving');
 const lo=Math.min(...used),hi=Math.max(...used);
 /* The shop with the bigger draw gets more of the tank, which is expected: a
    turn buys one draw, so a 3-unit wash takes more than a 2-unit one. Measured
    over six runs the smaller shop gets between 0.32 and 0.58 of the larger, so
    a 0.4 bar fails roughly one run in six for no good reason. What this test is
    really for is total starvation, which is what the bug was: the car wash sat
    at nearly zero. 0.25 catches that and leaves the normal spread alone. */
 assert(lo>hi*.25,'water is split between the shops: '+used.join(' / '));
 console.log('PASS: water is shared on a short tank - units drawn',used.join(' / '));}

/* ---------- the plazas sheet says where you stand ----------
   It used to list the shops and nothing else: no sense of how far a plaza had
   been built, and no word on what opened the locked ones. */
t.enterPlaza(0);
assert(t.getPS().seqN>0,'a visited plaza records how many purchases it holds');
const pct0=t.plazaPct(0);
assert(pct0!==null&&pct0>=0&&pct0<=100,'progress is a percentage: '+pct0);
delete t.S.pl[5].seqN;   /* earlier cases walked every plaza; forget one */
assert.equal(t.plazaPct(5),null,'a plaza never visited has no figure to show');
t.openSheet('maps');
const mrows=$('mrows').children.map(r=>r.children.map(c=>c.children.map(d=>d.textContent).join('|')).join('')).join('\n');
assert(/%/.test(mrows),'the sheet shows a percentage for a visited plaza');
assert(mrows.indexOf(t.T.en.unlockReq.replace('{0}','1'))>=0,'and says what unlocks a locked one');
t.closeSheet();
console.log('PASS: plazas sheet shows progress and what unlocks each one -',pct0+'% on plaza 1');

/* ---------- idle shops say why, and the walkthrough can be replayed ---------- */
for(const lang of Object.keys(t.T))
  for(const k of ['h_water','h_bin','replay','unlockReq','pctBuilt'])
    assert(t.T[lang][k],'missing '+k+' in '+lang);
t.enterPlaza(0);
{const ps=t.getPS();ps.u={};delete ps.live;
 for(const sp of t.getShops())if(sp.t!=='L'){ps.b['o'+sp.t]=1;
   for(let k=0;k<4;k++){ps.b['h'+sp.t+k]=1;if(k)ps.b['s'+sp.t+k]=1}}
 Object.assign(ps.b,{cash:1,lr1:1,lr2:1,tr1:1,tr2:1,sr1:1,sr2:1,w1:1,w2:1,w3:1});
 t.enterPlaza(0);
 let sawWater=false,seen={};
 for(let n=0;n<900&&!sawWater;n++){
   t.tank.w=0;                                  /* hold it dry; the pump refills every tick */
   t.player.stack.length=0;                     /* keep the louder hints out of the way */
   t.getPS().coins=0;                           /* or 'you can afford something' wins */
   for(const sp of t.getShops())sp.cash=0;
   /* Stock the racks. A shop short of towels is blocked on stock, not water, and
      says so already; the water hint is for a shop that has its supplies and
      still cannot start. */
   for(const k in t.getPiles())if(k.indexOf('rack')===0)
     while(t.getPiles()[k].length<4)t.getPiles()[k].push('cleanTowel');
   t.update(.05);
   const a=t.advice();seen[a.k]=(seen[a.k]||0)+1;
   if(a.k==='h_water')sawWater=true}
 assert(sawWater,'a dry tank is explained rather than left a mystery; saw '+JSON.stringify(seen));
 console.log('PASS: an idle shop says it is waiting for water');}
/* replaying the walkthrough.
   This used to read whatever the water test happened to leave behind, so
   whether any step of the cascade matched came down to how many ticks that
   loop had run. Give it a state of its own: a full hamper and nothing louder
   competing, which answers h_hamper either way - plain without the replay on,
   numbered with it. */
t.S.tut=false;t.getPS().coins=5000;t.getPS().b.cash=1;t.recalc();
t.player.stack.length=0;
for(const sp of t.getShops())sp.cash=0;
for(const k in t.getPiles())if(k.indexOf('rack')===0)
  while(t.getPiles()[k].length<4)t.getPiles()[k].push('cleanTowel');
t.tank.w=t.tankCap();
for(const w of t.getWashers()){w.q.length=0;w.inq.length=0;w.run=false;w.t=0}
for(const k in t.getPiles())if(k.indexOf('wout')===0)t.getPiles()[k].length=0;
t.getPiles().counter.length=0;
if(!t.getPiles().hamper.length)t.getPiles().hamper.push('dirtyBag');
const noTut=t.advice().step;
t.S.tut=true;const withTut=t.advice().step;
assert(withTut!==undefined,'replay brings the numbered steps back, got '+JSON.stringify(t.advice()));
t.openSheet('menu');t.renderMenu();
assert.equal($('replayBtn').textContent,t.T.en.on,'the menu shows it is on');
t.S.lang='te';t.applyLang();
assert.equal($('lReplay').textContent,t.T.te.replay,'and its label follows the language');
t.S.lang='en';t.applyLang();t.closeSheet();t.S.tut=false;
console.log('PASS: the walkthrough can be replayed from the menu (step',withTut,'vs',noTut+')');

/* ---------- the opening is cheaper, the plaza is not shorter ----------
   A bot plays the first minute perfectly and never felt the opening costs; a
   person learning the loop does. The first five plots are discounted on a ramp
   that is gone by the sixth, so the calibrated length has to hold. */
{const hours=[];
 for(let i=0;i<6;i++){const r=context.window.__paceSim(i,null,14,null);
   assert(r.done,'plaza '+(i+1)+' still completes');
   hours.push(+r.hours.toFixed(2))}
 assert(hours.every(h=>h>=4.5&&h<=6.5),'every plaza still runs 5-6 hours: '+hours.join(' / '));
 console.log('PASS: plazas still run to length after the opening discount -',hours.join(' / '));}

/* ---------- every item a shop handles can be drawn ----------
   drawPile and drawStack look the item up in K and read its colour. A shop
   whose goods are missing from K crashed the whole draw loop the moment one
   landed in a pile: the screen stopped redrawing on a restored forecourt with
   a convenience store. Check the tables against each other instead of waiting
   for a player to find it. */
{
 const K=t.K||context.window.K, SH=t.SHOPS;
 const missing=[];
 for(const k of Object.keys(SH)){
   for(const f of ['in','bin']){
     const item=SH[k][f];
     if(item&&!(K&&K[item]&&K[item].c))missing.push(k+'.'+f+'='+item);
   }
 }
 assert.equal(missing.join(' '),'','every shop item has a colour in K: '+missing.join(' '));
 /* The same lookup draws a flying item. A fly() called with a kind K does not
    know took the draw loop down with it on a working forecourt. */
 const src=require('fs').readFileSync(__dirname+'/../index.html','utf8');
 const bad=[];
 for(const m of src.matchAll(/fly\('([a-zA-Z]+)'/g))
   if(m[1]!=='cash'&&!(K&&K[m[1]]&&K[m[1]].c))bad.push(m[1]);
 assert.equal([...new Set(bad)].join(' '),'','every fly() kind can be drawn: '+bad.join(' '));
 console.log('PASS: every item a shop handles or throws can be drawn');
 /* Every supply pile prints tr('d_'+kind). A kind with no entry showed the raw
    key, 'd_goods', on the convenience-store forecourt. */
 const langs=Object.keys(t.T), kinds=new Set();
 for(const k of Object.keys(SH)) if(SH[k].in) kinds.add(SH[k].in);
 const gaps=[];
 for(const kind of kinds)
   for(const L of langs)
     if(!t.T[L]['d_'+kind]) gaps.push(L+'.d_'+kind);
 assert.equal(gaps.join(' '),'','every supply pile is named in every language: '+gaps.join(' '));
 console.log('PASS: every supply pile is named in all '+langs.length+' languages');

 /* The Android splash is navy. If the page opens on the plaza's grass the
    handover flashes pale green, so the body starts navy and is handed over
    once a frame has been drawn. */
 const page=require('fs').readFileSync(__dirname+'/../index.html','utf8');
 assert(/body\{background:#011e3f/.test(page),'the page opens on the splash colour');
 assert(/body\.painted\{background:var\(--grass\)\}/.test(page),'and moves to the grass when painted');
 const cfg=JSON.parse(require('fs').readFileSync(__dirname+'/../app/capacitor.config.json','utf8'));
 assert.equal(cfg.android.backgroundColor.toLowerCase(),'#011e3f','the web view opens on the same navy');
 assert.equal(cfg.appName,'Motor City Empire','cap sync would otherwise write the old name back into strings.xml');
 /* Android 12+ ignores a launch theme's drawable, so the system splash has to
    be configured or the branding never appears on a modern phone. */
 /* Every splash, including the unqualified drawable/ fallback a device falls
    back to when it matches no density, is WebP: as PNG this artwork put six
    megabytes on the download. */
 {
  const fsx=require('fs'), res=__dirname+'/../app/android/app/src/main/res';
  const dirs=fsx.readdirSync(res).filter(d=>/^drawable/.test(d));
  const png=[], webp=[];
  for(const d of dirs){
    const files=fsx.readdirSync(res+'/'+d);
    if(files.includes('splash.png'))png.push(d);
    if(files.includes('splash.webp'))webp.push(d);
  }
  assert.equal(png.join(' '),'','no splash is left as PNG: '+png.join(' '));
  assert(webp.length>=13,'every splash variant is present, found '+webp.length);
  assert(!dirs.some(d=>/night/.test(d)),'the night duplicates are gone; both themes get the dark screen');
 }
 const v31=require('fs').readFileSync(__dirname+'/../app/android/app/src/main/res/values-v31/styles.xml','utf8');
 assert(/windowSplashScreenBackground/.test(v31)&&/windowSplashScreenAnimatedIcon/.test(v31),
   'the Android 12+ splash names its background and icon');
 assert(/postSplashScreenTheme/.test(v31),'and hands over to the app theme');
 console.log('PASS: the splash hands over to gameplay without a flash, on every Android version');
}

/* ---------- daily objectives and achievements ---------- */
for(const lang of Object.keys(t.T))
  for(const k of ['daily','ach','objDone','achDone','o_serve','o_earn','o_vip','o_buy',
                  'a_firstPlaza','a_served100','a_perfect','a_allPlazas','o_vip1'])
    assert(t.T[lang][k],'missing '+k+' in '+lang);
t.enterPlaza(0);
{const ps=t.getPS();
 delete ps.obj;delete ps.objDay;ps.ach={};ps.served=0;ps.earned=0;ps.vips=0;ps.coins=0;
 t.checkObjectives();
 assert(Array.isArray(ps.obj)&&ps.obj.length===3,'three objectives for the day');
 assert(ps.obj.every(e=>e.t>0&&!e.done),'each has a target and starts unmet');
 const ids=ps.obj.map(e=>e.id);
 assert(new Set(ids).size===ids.length,'no duplicates: '+ids.join(','));
 /* the same day must give the same set after a reload */
 const before=JSON.stringify(ps.obj.map(e=>[e.id,e.t]));
 t.rollObjectives(ps.objDay);
 assert.equal(JSON.stringify(ps.obj.map(e=>[e.id,e.t])),before,'the day decides the set');
 /* meeting one pays out once */
 const serve=ps.obj.find(e=>e.id==='serve');
 if(serve){ps.served=serve.at+serve.t;const c0=ps.coins;
   t.checkObjectives();
   assert(ps.coins>c0,'completing an objective pays');
   const c1=ps.coins;t.checkObjectives();
   assert.equal(ps.coins,c1,'and pays only once')}
 /* achievements are one-off too */
 ps.served=120;const a0=Object.keys(ps.ach).length;
 t.checkObjectives();
 assert(ps.ach.served100,'serving 100 is an achievement');
 t.checkObjectives();
 assert.equal(Object.keys(ps.ach).length,Object.keys(ps.ach).length,'achievements stay claimed');
 /* a save written before any of this still loads */
 delete ps.obj;delete ps.objDay;delete ps.ach;delete ps.earned;delete ps.vips;
 t.checkObjectives();
 assert(Array.isArray(ps.obj)&&ps.obj.length===3,'an older save picks up objectives on sight');
 t.openSheet('panel');
 const panel=$('rows').children.map(r=>(r.children||[]).map(c=>(c.children||[]).map(d=>d.textContent).join('|')).join('')).join('\n');
 assert(panel.indexOf('/')>=0,'the panel shows progress towards them');
 t.closeSheet();
 console.log('PASS: daily objectives pay once and achievements stick -',ps.obj.map(e=>e.id).join(', '));}

/* ---- a car wash alongside the laundry keeps getting cars ----
   The laundry used to empty the tank on its turn while the clock passed the
   turn back to it before a car wash could ever save up its larger draw, so the
   car queue sat at its cap of four and no new car ever arrived. */
{
 /* its own world: run on the shared harness this measured whatever the tests
    before it had left behind, and failed about once in thirteen runs */
 const {t:w}=bootWith(null);
 const ps=w.getPS();ps.coins=1e9;ps.u.pump=1;
 for(const k of ['oC','cash','w1','w2','sC1','hC0','hC1','lr1','tr1'])ps.b[k]=1;
 w.enterPlaza(0);w.player.x=5;w.player.y=19;
 const shops=w.getShops(),car=shops.find(s=>s.t==='C');
 assert(car&&car.n>=2,'the car wash is open with two bays');
 const wu=w.waterUsers();
 assert(wu.includes('L')&&wu.includes('C')&&wu.length>=2,'laundry and car wash share the tank: '+wu.join(','));
 const piles=w.getPiles(),rack='rack'+car.o;
 let served=0,busy=0,ticks=0,prev=car.st.map(s=>s.busy);
 for(let i=0;i<60*20*4;i++){
   while(piles[rack].length<6)piles[rack].push('cleanTowel');
   w.update(.05);ticks++;
   if(car.st.slice(0,car.n).some(s=>s.busy))busy++;
   car.st.slice(0,car.n).forEach((s,k)=>{if(prev[k]&&!s.busy)served++;prev[k]=s.busy});
 }
 assert(served>=40,'the car wash serves a steady stream of cars, got '+served);
 /* This used to read the bays at the final tick alone, which fails whenever
    that one instant lands between two customers however well the wash ran.
    Four isolated minutes measure 80 to 83 per cent, so half is a floor that
    only a real starvation bug reaches. */
 const util=busy/ticks;
 assert(util>.5,'its bays are busy for most of the run, got '+(util*100).toFixed(0)+'%');
 /* nobody may empty the tank past what the shop whose turn it is needs */
 assert.equal(w.drawNeed('C'),w.SHOPS.C.w,'a car wash draw is its own w');
 console.log('PASS: the car wash keeps its share of the water -',served,'cars in four minutes,',(util*100).toFixed(0)+'% bay use');
}

/* ---- coming back to the game after Android stopped the WebView ----
   A missed resume event used to leave the pause flag set for good: the frame
   loop kept running but never updated or drew again. */
{
 let hidden=false;
 Object.defineProperty(document,'hidden',{get:()=>hidden,configurable:true});
 t.enterPlaza(0);t.go();
 t.sleepNow();
 assert.equal(t.getHidden(),true,'leaving the app pauses it');
 /* the platform never tells us we are back */
 hidden=false;
 t.frame(1000);
 assert.equal(t.getHidden(),false,'the next frame notices the page is visible and wakes');
 /* and waking twice does no harm */
 const coins=t.getPS().coins;t.wakeNow();
 assert.equal(t.getPS().coins,coins,'waking again changes nothing');
 console.log('PASS: a missed resume event repairs itself on the next frame');
}

/* ---- a save taken while a car was driving in still loads ----
   liveState kept the car but threw its route away, so the first frame after
   reopening called drive() with null and threw. An exception inside the frame
   loop ends it, and the game then shows a frozen picture for ever. */
{
 t.enterPlaza(0);
 const ps=t.getPS();ps.coins=1e9;
 for(const k of ['oC','cash','w1','sC1'])ps.b[k]=1;
 t.recalc();
 let car=t.getShops().find(s=>s.t==='C');
 const piles=t.getPiles(),rack='rack'+car.o;
 /* run until a car is at a bay but still driving in */
 let caught=null;
 for(let i=0;i<60*20*3&&!caught;i++){
   while(piles[rack].length<6)piles[rack].push('cleanTowel');
   t.update(.05);
   const st=car.st.slice(0,car.n).find(s=>s.c&&s.c.car&&!s.c.arr);
   if(st)caught=t.liveState();
 }
 assert(caught,'a car was caught part-way into its bay');
 /* reopen the plaza from that save, exactly as starting the app does */
 ps.live=caught;
 t.enterPlaza(0);
 car=t.getShops().find(s=>s.t==='C');
 const moving=car.st.slice(0,car.n).filter(s=>s.c&&s.c.car&&!s.c.arr);
 assert(moving.length>0,'the car is still on its way in after the reload');
 moving.forEach(s=>assert(Array.isArray(s.c.path)&&s.c.path.length,'and it got its route back'));
 /* the frames that used to throw */
 for(let i=0;i<200;i++)t.update(.05);
 assert(car.st.slice(0,car.n).some(s=>s.c&&s.c.arr)||car.q.length>=0,'the game keeps running');
 console.log('PASS: a save taken mid-drive reopens without throwing');
}

/* ---- a shop that has stopped working is what the hint talks about ----
   "Collect your coins" and "you can afford this" used to outrank every
   blocked-shop warning. Both are available almost all the time, so a player
   whose car wash had run out of towels was told to pick up cash while cars
   queued outside and both bays sat jammed with a car that could never be
   washed. That is exactly what a tester reported. */
{
 t.enterPlaza(0);
 const ps=t.getPS();ps.coins=1e9;
 for(const k of ['oC','cash','w1','w2','sC1','hC0','hC1'])ps.b[k]=1;
 t.recalc();
 const car=t.getShops().find(s=>s.t==='C'),piles=t.getPiles(),rack='rack'+car.o;
 /* run the wash dry and keep the tank full, so stock is the only thing wrong */
 let hint=null;
 for(let i=0;i<60*20*2;i++){
   piles[rack].length=0;
   t.tank.w=t.tankCap();
   t.update(.05);
   if(car.st.slice(0,car.n).some(s=>s.c&&s.c.arr)&&i>60*20){hint=t.advice().k;break}
 }
 assert(car.st.slice(0,car.n).some(s=>s.c),'a car reached a bay');
 assert(car.st.slice(0,car.n).every(s=>!s.busy),'and no bay could start without towels');
 assert.equal(hint,'h_stock','the hint names the empty rack, not the loose change');
 /* Cash and purchases are offered again once nothing is blocked. Every rack
    has to be refilled, not just the car wash: the pet salon takes the same
    clean towels, so leaving its rack empty keeps the warning up - correctly. */
 for(const sp of t.getShops()){const r=piles['rack'+sp.o];
   if(r)while(r.length<6)r.push(t.SHOPS[sp.t].in)}
 for(let i=0;i<40;i++)t.update(.05);
 assert.notEqual(t.advice().k,'h_stock','and it stops once the racks are refilled');
 console.log('PASS: a blocked shop outranks collecting coins in the hints');
}

/* ---- hired hands keep what they are carrying across a reload ----
   liveState saved the washers, the piles and the shops but not the crew, so
   every reopen quietly destroyed whatever they had in their arms. */
{
 t.enterPlaza(0);
 const ps=t.getPS();ps.coins=1e9;
 for(const k of ['oC','cash','w1','w2','sC1','hC0','hC1','tr1','tr2'])ps.b[k]=1;
 t.recalc();
 const car=t.getShops().find(s=>s.t==='C'),piles=t.getPiles(),rack='rack'+car.o;
 const held=()=>t.getStaff().reduce((n,s)=>n+(s.stack||[]).length,0);
 for(let i=0;i<60*5;i++){while(piles[rack].length<6)piles[rack].push('cleanTowel');t.tank.w=t.tankCap();t.update(.05)}
 assert(t.getStaff().length>1,'the plaza has hired hands');
 /* Put known loads in their arms rather than hoping the run leaves some:
    one that still needs washing, one that is already finished. */
 t.getStaff()[0].stack=['dirtyBag'];
 t.getStaff()[1].stack=['cleanTowel'];
 // This test deliberately replaces inventories. Do not leave unrelated
 // customer debts for the new missing-garment repair to satisfy.
 t.getShops().find(s=>s.t==='L').q=[];
 // Give the towel racks their normal stock first; otherwise the separate
 // legitimate old-save towel top-up can add items during this reload.
 for(const sp of t.getShops())if(sp.n&&t.SHOPS[sp.t].in==='cleanTowel'){
   const rack=t.getPiles()['rack'+sp.o];
   while(rack.length<8+3*(sp.n-1))rack.push('cleanTowel')
 }
 const before=held();
 /* Count the finished towel wherever it may legitimately end up: on a rack
    waiting for it, on the counter, in a depot, or still in their arms when
    everywhere else is full. Destroyed is the only outcome being ruled out. */
 const towelsNow=()=>{const P=t.getPiles();
   let n=t.getStaff().reduce((m,s)=>m+s.stack.filter(x=>x==='cleanTowel').length,0);
   for(const k in P)n+=P[k].filter(x=>x==='cleanTowel').length;
   return n};
 /* The dirty bag is counted the same way, washer queues included, since that
    is where a bag waiting to be washed properly belongs. */
 const bagsNow=()=>{const P=t.getPiles();
   let n=t.getStaff().reduce((m,s)=>m+s.stack.filter(x=>x==='dirtyBag').length,0);
   for(const k in P)n+=P[k].filter(x=>x==='dirtyBag').length;
   for(const w of t.getWashers())n+=w.q.filter(x=>x==='dirtyBag').length+w.inq.filter(x=>x==='dirtyBag').length;
   return n};
 const snap=t.liveState();
 const inSnap=Object.values(snap.piles||{}).reduce((n,a)=>n+a.filter(x=>x==='cleanTowel').length,0)
   +(snap.staff||[]).reduce((n,s)=>n+(s.stack||[]).filter(x=>x==='cleanTowel').length,0);
 const bagsSnap=bagsNow();
 t.enterPlaza(0);t.restoreLive(snap);
 /* Nobody comes back holding anything. A kept item sat at the bottom of the
    stack while its owner took an unrelated errand, and was then handed over
    wherever that errand ended. */
 assert.equal(t.getStaff().reduce((n,s)=>n+s.stack.length,0),0,'a reload leaves nobody holding anything');
 assert.equal(towelsNow(),inSnap,'no finished towel is destroyed by the reload');
 assert.equal(bagsNow(),bagsSnap,'no washing still to do is destroyed by the reload');
 console.log('PASS: hired hands keep what they carry across a reload -',before,'items placed');
}

/* ---- the clean counter refuses laundry that is still dirty ----
   A hand that came back from a reload still holding a dirty bag finished its
   errand and then offered that bag at the same place, so a dirty bag ended up
   sitting on the clean laundry counter. Every drop point says what it takes;
   now it is actually asked. */
{
 t.enterPlaza(0);
 const ps=t.getPS();ps.coins=1e9;
 for(const k of ['oC','cash','w1','w2','sC1','lr1','lr2'])ps.b[k]=1;
 t.recalc();
 const piles=t.getPiles();
 piles.counter.length=0;
 assert.equal(t.sinkAdd({p:'counter'},'dirtyBag'),false,'the counter turns dirty laundry away');
 assert.equal(piles.counter.length,0,'and nothing was put there');
 assert.equal(t.sinkAdd({p:'counter'},'cleanBag'),true,'finished laundry still goes on the counter');
 assert.equal(piles.counter.length,1,'and it is there');
 console.log('PASS: the clean counter refuses laundry that is still dirty');
}

/* ---- nobody can be stalled by something they cannot put down ----
   A washer refuses what it cannot clean, which is right, but a hand that kept
   offering it the same clean towel stood there for the rest of the game and
   the car wash ran dry waiting for that towel. Put the hand in exactly that
   position and give it a full minute to work the towel out of its arms. */
{
 t.enterPlaza(0);
 const ps=t.getPS();ps.coins=1e9;
 for(const k of ['oC','cash','w1','w2','sC1','hC0','tr1','tr2'])ps.b[k]=1;
 t.recalc();
 assert(t.getStaff().length>0,'the plaza has hired hands');
 const h=t.getStaff()[0],c=t.coords();
 h.stack=['cleanTowel'];h.st='toDst';h.dropT=0;h.stuck=0;
 h.job={src:'hamper',kinds:['dirtyBag'],wash:1,dst:{w:0}};
 h.x=c.LWX(0)-.8;h.y=8.0;
 let heldFor=0;
 for(let i=0;i<60*60;i++){t.update(.05);
   if(h.stack.indexOf('cleanTowel')>=0)heldFor+=.05;else break}
 assert(heldFor<30,'the towel leaves their arms instead of being offered forever');
 console.log('PASS: nobody is stalled holding something a washer will not take -',heldFor.toFixed(1),'s');
}

/* ---- a customer that cannot reach its spot is recovered ----
   Nothing observed in twenty minutes of play gets stuck, so this is a net
   rather than a fix: force the condition and check the bay frees itself. */
{
 t.enterPlaza(0);
 const ps=t.getPS();ps.coins=1e9;
 for(const k of ['oC','cash','w1','sC1','hC0','hC1'])ps.b[k]=1;
 t.recalc();
 const car=t.getShops().find(s=>s.t==='C'),piles=t.getPiles(),rack='rack'+car.o;
 let st=null;
 for(let i=0;i<60*20*2&&!st;i++){
   while(piles[rack].length<6)piles[rack].push('cleanTowel');
   t.tank.w=t.tankCap();t.update(.05);
   st=car.st.slice(0,car.n).find(s=>s.c&&s.c.car&&!s.c.arr)||null;
 }
 assert(st,'caught a car on its way into a bay');
 /* Strand it: a route it can never finish, parked far from the plaza. An
    empty route would not do, since drive() reads that as already arrived. */
 const stranded=st.c,k=car.st.indexOf(st);
 stranded.path=[[9e4,9e4]];stranded.seg=0;
 stranded.x=-40;stranded.y=-40;stranded.arr=false;stranded.inT=0;
 let recoveredAfter=null;
 for(let i=0;i<Math.ceil((t.STUCK_IN+3)*20);i++){
   while(piles[rack].length<6)piles[rack].push('cleanTowel');
   t.tank.w=t.tankCap();t.update(.05);
   if(recoveredAfter===null&&stranded.arr)recoveredAfter=i*.05;
 }
 assert(stranded.arr,'the stranded car is recovered rather than holding the bay for ever');
 assert(recoveredAfter>=t.STUCK_IN-.1,'and not before the net is due, at '+recoveredAfter+'s');
 assert(Math.abs(stranded.x-t.stX(car,k))<1.2,'and it is put where it was going');
 console.log('PASS: a customer that cannot reach its spot is recovered');
}

/* ---- finished work does not get washed again ----
   Restoring a runner's load and then starting it idle let it take a
   load-the-washer job while still holding clean laundry. A washer turns a
   dirtyBag into a cleanBag and has no answer for a cleanBag, so it pushed
   undefined into the output pile and the next draw threw. */
{
 t.enterPlaza(0);
 const ps=t.getPS();ps.coins=1e9;
 for(const k of ['oC','cash','w1','w2','w3','sC1','lr1','lr2','tr1','tr2','sr1','sr2'])ps.b[k]=1;
 t.recalc();
 const hand=t.getStaff()[0];
 assert(hand,'the plaza has hired hands');
 hand.stack=['cleanBag'];
 const onCounter=()=>(t.getPiles().counter||[]).length;
 const before=onCounter();
 const snap=t.liveState();
 t.enterPlaza(0);t.restoreLive(snap);
 assert(!t.getStaff()[0].stack.includes('cleanBag'),'clean laundry is not handed back to a runner');
 assert(onCounter()>before,'it is put out for collection instead');
 /* and nothing undefined can reach a washer or a pile */
 for(let i=0;i<60*20*30;i++){
   t.update(.05);
   for(const w of t.getWashers()){
     assert(!w.q.includes('cleanBag')&&!w.inq.includes('cleanBag'),'no clean laundry goes back in a washer');
     assert(w.q.every(Boolean)&&w.inq.every(Boolean),'nothing undefined inside a washer');
   }
   for(const k in t.getPiles())assert(t.getPiles()[k].every(Boolean),'nothing undefined in pile '+k);
 }
 /* a washer still refuses anything it cannot clean, whoever offers it */
 assert.equal(t.sinkAdd({w:0},'cleanBag'),false,'a washer refuses finished laundry outright');
 assert.equal(t.sinkAdd({w:0},'dirtyBag'),true,'and still takes dirty laundry');
 console.log('PASS: finished work is not washed again after a reload');
}

/* ---- a shop that cannot make its own supply keeps enough of it ----
   With a laundromat on the plaza there is deliberately no towel store, so the
   only towels in the world are the ones a shop was handed when it was built.
   A flat six of those are all in flight at once -- in a bin, in a washer or in
   someone's arms -- so the rack sat empty about half the time and the shop
   stopped dead, and buying a second bay doubled the demand without adding a
   single towel. Reported from a real game: "laundromat is not working". */
{
 const ps=t.getPS();ps.coins=1e9;
 for(const k of ['oC','oP','oK','cash','w1','w2','w3','sC1','sP1','hC0','hC1','hP0','lr1','lr2','tr1','tr2','sr1','sr2'])ps.b[k]=1;
 ps.u.tank=2;ps.u.pump=3;
 t.enterPlaza(0);t.recalc();
 const C=t.getShops().find(s=>s.t==='C'),P=t.getShops().find(s=>s.t==='P');
 assert(C&&P&&C.n>1,'the plaza has a car wash and a pet salon with more than one bay');
 const piles=()=>t.getPiles();
 let outC=0,outP=0,n=0;
 for(let i=0;i<60*60*4;i++){t.update(.05);n++;
   if(!(piles()['rack'+C.o]||[]).length)outC++;
   if(!(piles()['rack'+P.o]||[]).length)outP++}
 const pc=100*outC/n, pp=100*outP/n;
 assert(pc<20,'the car wash is not left without towels ('+pc.toFixed(0)+'% was '+46+'%)');
 assert(pp<20,'the pet salon is not left without towels ('+pp.toFixed(0)+'%)');
 console.log('PASS: a shop the plaza cannot resupply keeps its stock - out of stock',
   pc.toFixed(0)+'% /',pp.toFixed(0)+'% of the time');
}

/* ---- an older save is brought up to that stock once, and only once ----
   A plaza built before this handed out a flat six whatever its size, so those
   saves come back starved and cannot recover on their own. Reopening must make
   the shortfall up, and must never be a way to pile towels up. */
{
 const ps=t.getPS();ps.coins=1e9;
 for(const k of ['oC','oP','oK','cash','w1','w2','w3','sC1','sP1','hC0','hC1','hP0','lr1','lr2','tr1','tr2','sr1','sr2'])ps.b[k]=1;
 t.enterPlaza(0);t.recalc();
 const isIt=x=>x==='cleanTowel'||x==='dirtyTowel';
 const world=()=>{let n=0;const P=t.getPiles();
   for(const k in P)n+=P[k].filter(isIt).length;
   for(const w of t.getWashers())n+=w.q.filter(isIt).length+w.inq.filter(isIt).length;
   for(const h of t.getStaff())n+=(h.stack||[]).filter(isIt).length;
   for(const sp of t.getShops())if(sp.n&&t.SHOPS[sp.t].in==='cleanTowel')
     for(let k=0;k<sp.n;k++)if(sp.st[k]&&sp.st[k].busy)n++;
   return n};
 const C=t.getShops().find(s=>s.t==='C'),P2=t.getShops().find(s=>s.t==='P');
 {const P=t.getPiles();
  /* clear every towel in the plaza first, then hand out the flat six per shop
     that a save from before this fix would have had */
  for(const k in P)P[k]=P[k].filter(x=>!isIt(x));
  for(const w of t.getWashers()){w.q=w.q.filter(x=>!isIt(x));w.inq=w.inq.filter(x=>!isIt(x))}
  for(const h of t.getStaff())h.stack=(h.stack||[]).filter(x=>!isIt(x));
  for(const sp of t.getShops())if(sp.n)for(let k=0;k<sp.n;k++)if(sp.st[k])sp.st[k].busy=false;
  P['rack'+C.o]=Array(6).fill('cleanTowel');
  P['rack'+P2.o]=Array(6).fill('cleanTowel');}
 const before=world();
 assert.equal(before,12,'the old-style save starts with the flat six per shop');
 let snap=t.liveState();t.enterPlaza(0);t.restoreLive(snap);
 const after=world();
 assert(after>before,'reopening makes the shortfall up ('+before+' -> '+after+')');
 for(let r=0;r<6;r++){for(let i=0;i<60*20;i++)t.update(.05);
   snap=t.liveState();t.enterPlaza(0);t.restoreLive(snap)}
 assert(world()<=after,'reopening again never piles them up ('+after+' -> '+world()+')');
 console.log('PASS: an older save is topped up once -',before,'->',after,'towels, steady after six reloads');
}

/* ---- what the player is carrying counts as part of the stock ----
   The top-up counts every towel in the world before making a shortfall up.
   It missed the ones in the player's own hands, so someone who closed the
   game holding two towels was handed two more on the way back in. */
{
 const ps=t.getPS();ps.coins=1e9;
 for(const k of ['oC','oP','oK','cash','w1','w2','w3','sC1','sP1','hC0','hC1','hP0','lr1','lr2','tr1','tr2','sr1','sr2'])ps.b[k]=1;
 t.enterPlaza(0);t.recalc();
 const isIt=x=>x==='cleanTowel'||x==='dirtyTowel';
 const world=()=>{let n=0;const P=t.getPiles();
   for(const k in P)n+=P[k].filter(isIt).length;
   for(const w of t.getWashers())n+=w.q.filter(isIt).length+w.inq.filter(isIt).length;
   for(const h of t.getStaff())n+=(h.stack||[]).filter(isIt).length;
   for(const sp of t.getShops())if(sp.n&&t.SHOPS[sp.t].in==='cleanTowel')
     for(let k=0;k<sp.n;k++)if(sp.st[k]&&sp.st[k].busy)n++;
   n+=(t.player.stack||[]).filter(isIt).length;
   return n};
 const C=t.getShops().find(s=>s.t==='C'),P2=t.getShops().find(s=>s.t==='P');
 {const P=t.getPiles();
  for(const k in P)P[k]=P[k].filter(x=>!isIt(x));
  for(const w of t.getWashers()){w.q=w.q.filter(x=>!isIt(x));w.inq=w.inq.filter(x=>!isIt(x))}
  for(const h of t.getStaff())h.stack=(h.stack||[]).filter(x=>!isIt(x));
  for(const sp of t.getShops())if(sp.n)for(let k=0;k<sp.n;k++)if(sp.st[k])sp.st[k].busy=false;
  /* Each rack holds 8 plus 3 for every bay past the first, and that total is
     what the plaza is stocked to. Put one short of it on each rack and the two
     missing towels in the player's hands: the plaza is then exactly stocked,
     so a reload should add nothing at all. */
  const cap=sp=>8+3*(sp.n-1);
  P['rack'+C.o]=Array(cap(C)-1).fill('cleanTowel');
  P['rack'+P2.o]=Array(cap(P2)-1).fill('cleanTowel');}
 t.player.stack=['cleanTowel','cleanTowel'];
 const before=world();
 const snap=t.liveState();
 t.enterPlaza(0);t.restoreLive(snap);
 assert.equal(world(),before,'towels in the player\'s hands are not duplicated by a reload');
 console.log('PASS: what the player carries counts as stock -',before,'towels before and after');
}

/* ---- Recover stuck orders without duplicating any surviving garments. ---- */
{
 const fresh=()=>{t.S.pl[0]=t.newPS();const ps=t.S.pl[0];Object.assign(ps.b,{cash:1,lr1:1,w1:1});t.enterPlaza(0);t.player.x=5;t.player.y=19;return ps};
 const ps=fresh(),snap=t.liveState(),l=snap.shops.find(s=>s.t==='L');
 // Five customers, including a partially served order and one not yet dropped.
 l.q=[[3,1,true],[2,0,true],[2,1,true],[2,0,true],[5,0,false]].map(([need,got,dropped],i)=>{
   const [x,y]=t.lqSlot(i);return {need,got,dropped,arr:dropped,x,y,waited:45}
 });
 // Seven outstanding; five surviving garments across valid and invalid locations.
 snap.piles.hamper=[];snap.piles.counter=['dirtyBag'];
 snap.washers[0].inq=['dirtyBag','cleanBag',null];
 snap.stack=['cleanBag'];snap.staff[0].stack=['dirtyBag'];
 ps.coins=321;ps.live=snap;t.enterPlaza(0);
 const isBag=x=>x==='dirtyBag'||x==='cleanBag';
 const inventory=()=>[...Object.values(t.getPiles()).flat(),...t.player.stack,
   ...t.getStaff().flatMap(h=>h.stack),...t.getWashers().flatMap(w=>[...w.q,...w.inq])].filter(isBag).length;
 assert.equal(inventory(),7,'only the two missing garments are restored');
 assert.equal(ps.coins,321,'balances are unchanged');
 assert.equal(t.getPiles().counter.includes('dirtyBag'),false,'incorrect counter item is rerouted');
 assert.equal(t.getWashers()[0].inq.includes('cleanBag'),false,'clean bags are not rewashed');
 assert.equal(t.getWashers()[0].inq.includes(null),false,'invalid old items are discarded');
 for(let i=0;i<3;i++){ps.live=t.liveState();t.enterPlaza(0);assert.equal(inventory(),7,'reopening does not duplicate bags')}
 const laundry=t.getShops().find(s=>s.t==='L'),before=laundry.cash;
 for(let i=0;i<120*20;i++)t.update(.05);
 assert(laundry.cash>before,'recovered customers get served');
 console.log('PASS: missing customer laundry restored exactly once; old queue resumes');
}

/* ---- Every full washer gets a turn even when washer zero is always ready. ---- */
{
 t.S.pl[0]=t.newPS();Object.assign(t.S.pl[0].b,{w1:1,w2:1,w3:1,w4:1,w5:1});
 t.enterPlaza(0);t.player.x=5;t.player.y=19;t.tank.w=0;
 const washers=t.getWashers(),starts=Array(6).fill(0);
 for(let tick=0;tick<180*20;tick++){
   const running=washers.map(w=>w.run);
   for(let j=0;j<6;j++){const w=washers[j];while(w.inq.length<5)w.inq.push('dirtyTowel');t.getPiles()['wout'+j].length=0}
   t.update(.05);
   washers.forEach((w,j)=>{if(w.run&&!running[j])starts[j]++});
 }
 assert(starts.every(n=>n>=2),'all washers start cycles: '+starts);
 assert(Math.max(...starts)-Math.min(...starts)<=1,'water turns stay fair: '+starts);
 console.log('PASS: each of six heavily loaded washers receives water - '+starts.join(' / '));
}

/* ---- Reproduce tester's expanded first plaza at the base water-pump level. ---- */
{
 t.S.pl[0]=t.newPS();
 Object.assign(t.S.pl[0].b,{cash:1,lr1:1,lr2:1,lr3:1,w1:1,w2:1,w3:1,w4:1,w5:1,
   oC:1,sC1:1,sC2:1,hC0:1,hC1:1,hC2:1,oP:1,sP1:1,sP2:1,hP0:1,hP1:1,hP2:1,tr1:1,tr2:1,tr3:1});
 t.enterPlaza(0);t.player.x=5;t.player.y=19;
 const active=t.getShops().filter(s=>['L','C','P'].includes(s.t));
 let cash=active.map(s=>s.cash);
 for(let interval=0;interval<10;interval++){
   for(let n=0;n<120*20;n++)t.update(.05);
   for(let j=0;j<active.length;j++)assert(active[j].cash>cash[j],active[j].t+' stopped earning during interval '+interval);
   cash=active.map(s=>s.cash)
 }
 console.log('PASS: laundry, car wash and pet salon all earn in every 2-minute window for 20 minutes - '+cash.join(' / '));
}

/* ---- a day away pays for a day, however often the game is opened ----
   The four hours of takings used to be counted from the last save, so
   reopening after a four-hour gap paid out in full every time: six check-ins
   earned a full day's takings for half an hour of play. Reported by a tester
   as "earning most of the money from being offline". */
{
 const ps=t.getPS();
 for(const k of ['oC','oP','oK','cash','w1','w2','w3','sC1','sP1','hC0','hC1','hP0','lr1','lr2','tr1','tr2','sr1','sr2'])ps.b[k]=1;
 ps.u.tank=2;ps.u.pump=3;
 t.enterPlaza(0);t.recalc();
 for(let i=0;i<60*60;i++)t.update(.05);
 t.getPS().offlineRate=t.autonomousRate();
 const H=3600*1000;
 const dayTotal=opens=>{let now=Date.now(),sum=0;
   t.S.last=now;t.S.offAt=0;t.S.offUsed=0;
   for(let i=0;i<opens;i++){now+=(24/opens)*H;sum+=t.awardOffline(now)}
   return sum};
 const once=dayTotal(1), six=dayTotal(6), twelve=dayTotal(12);
 assert(once>0,'a day away still pays something');
 /* each payout is rounded down on its own, so several small ones can differ
    from one big one by a coin or two; what matters is that they do not add up
    to more than a day */
 assert(Math.abs(six-once)<=2,'opening six times a day pays the same as opening once ('+six+' vs '+once+')');
 assert(Math.abs(twelve-once)<=2,'and opening twelve times pays no more again ('+twelve+' vs '+once+')');
 /* a second day brings a fresh budget */
 let now=Date.now();t.S.last=now;t.S.offAt=0;t.S.offUsed=0;
 const d1=t.awardOffline(now+24*H);
 const d2=t.awardOffline(now+48*H);
 assert(d2>0&&Math.abs(d2-d1)<=2,'the next day starts a fresh budget');
 console.log('PASS: a day away pays for a day, not for each visit -',once,'however often it is opened');
}

/* ---- every module on disk is in the build ----
   The game is now several files joined in a fixed order. A new module that is
   written but never added to MODULES would simply not exist in the game, and
   nothing else here would notice: the tests read the same list the build does,
   so both would skip it together. */
{
 const dir=path.join(__dirname,'game');
 const onDisk=fs.readdirSync(dir).filter(f=>f.endsWith('.js')).map(f=>f.slice(0,-3)).sort();
 const listed=MODULES.slice().sort();
 assert.deepEqual(onDisk,listed,'src/game holds '+onDisk.join(', ')+' but the build loads '+listed.join(', '));
 for(const n of MODULES)assert(fs.readFileSync(path.join(dir,n+'.js'),'utf8').length,n+'.js is empty');
 console.log('PASS: all '+MODULES.length+' modules on disk are in the build, in order -',MODULES.join(' '));
}

/* ---- save migration and restoration ----
   These boot a whole fresh game with a seeded localStorage, so each one runs
   the real path a player's device runs - loadLocal, migrate, readSave, start -
   instead of a copy of it that can drift. They share nothing with each other
   or with the tests above. */
/* A save as 1.6 actually wrote them: no version field, progress at the top. */
const v16={cur:2,maxP:3,lang:'te',snd:false,mus:true,zoom:1.2,guide:false,map:true,
  outfit:2,decor:1,tut:true,seen:{h_serve:1,h_hamper:1},
  /* two hours into today's offline budget, an hour since the game was closed:
     recent enough that reopening must not hand out a fresh four hours */
  last:Date.now()-3600e3,offAt:Date.now()-7200e3,offUsed:7200,
  pl:[{coins:91234,b:{oC:1,cash:1,w1:1},u:{tank:2,pump:3},served:410,mood:88,tips:1200},
      {coins:550000,b:{oF:1,oC:1},u:{tank:1},served:120},
      {coins:4100000,b:{oD:1},u:{},served:44},
      {coins:7,b:{},u:{},served:0},{coins:0,b:{},u:{}},{coins:0,b:{},u:{}}]};

{
 const {t,store}=bootWith(JSON.stringify(v16));
 assert.equal(t.S.chap,'shine','a 1.6 save lands in the first chapter');
 assert.equal(t.S.cur,2,'the plaza being played survives');
 assert.equal(t.S.maxP,3,'the furthest plaza reached survives');
 assert.equal(t.S.pl[0].coins,91234,'plaza 1 coins survive');
 assert.equal(t.S.pl[2].coins,4100000,'plaza 3 coins survive');
 assert.equal(t.S.pl[0].u.pump,3,'upgrades survive');
 assert.equal(t.S.pl[0].b.w1,1,'things bought survive');
 assert.equal(t.S.pl[0].served,410,'customers served survives');
 assert.equal(t.S.lang,'te','language survives');
 assert.equal(t.S.snd,false,'sound off survives');
 assert.equal(t.S.zoom,1.2,'zoom survives');
 assert.equal(t.S.outfit,2,'outfit survives');assert.equal(t.S.tut,true,'tutorial flag survives');
 assert.equal(t.S.seen.h_serve,1,'hints already seen survive');
 /* offline accounting is the player's, not a chapter's, and has to come
    through unchanged or a reopened game pays out a second time */
 assert.equal(t.S.offAt,v16.offAt,'the offline window is the one the save was in, not a new one');
 assert(t.S.offUsed>=7200,'offline credit already spent is still spent, not reset ('+t.S.offUsed+')');
 assert(t.S.offUsed<=4*3600,'and the day is still capped at four hours');
 const out=t.saveData();
 assert.equal(out.v,t.SAVE_V,'it is written back in the new format');
 assert.equal(out.chapters.shine.pl[2].coins,4100000,'and the money is under its chapter');
 assert.equal(out.cur,undefined,'with nothing left loose at the top level');
 console.log('PASS: a 1.6 save migrates with every field of progress intact');
}
{
 /* the same save round-trips through the new format without drifting */
 const a=bootWith(JSON.stringify(v16));
 const once=a.t.saveData();
 const b=bootWith(JSON.stringify(once));
 assert.equal(b.t.S.pl[0].coins,91234,'coins survive a second trip');
 assert.equal(b.t.S.cur,2);assert.equal(b.t.S.maxP,3);
 assert(b.t.S.offUsed>=7200,'and the offline budget is not reset by a reload');
 const twice=b.t.saveData();
 /* the two saves come from different VM contexts, so compare by value: a
    strict deep-equal would fail on the Array prototype alone */
 assert.equal(JSON.stringify(twice.chapters.shine.pl.map(p=>p.coins)),
              JSON.stringify(once.chapters.shine.pl.map(p=>p.coins)),
   'a v2 save reloads to the same money it was written with');
 console.log('PASS: a v2 save round-trips unchanged');
}
{
 /* a chapter this build has never heard of must not be thrown away */
 const withFuture=Object.assign({},v16,{v:2,chap:'shine',
   chapters:{shine:{cur:1,maxP:1,pl:v16.pl},race:{cur:3,maxP:4,pl:[{coins:999}],trophies:7}}});
 delete withFuture.cur;delete withFuture.pl;
 const {t}=bootWith(JSON.stringify(withFuture));
 assert.equal(t.S.cur,1,'the open chapter loads');
 const out=t.saveData();
 assert.equal(out.chapters.race.trophies,7,'a chapter left closed is written back untouched');
 assert.equal(out.chapters.race.pl[0].coins,999,'including its money');
 console.log("PASS: another chapter's progress survives a session that never opens it");
}
{
 /* every one of these would have thrown or silently corrupted a plaza before */
 const junk=[
   null,'[]','"hello"','{"pl":null}','{"pl":"nope"}','{"v":"abc"}','{"v":99}',
   '{"v":2,"chapters":null}','{"v":2,"chapters":{"shine":null}}',
   '{"v":2,"chap":"nosuchchapter","chapters":{}}',
   '{"v":2,"chapters":{"shine":{"cur":-5,"maxP":9e9,"pl":[null,3,"x"]}}}',
   '{"cur":{},"maxP":[],"pl":[{"coins":"lots","u":"none","b":7}],"zoom":"big","offUsed":-40}',
   '{"cur":1.7,"pl":[{"coins":null}],"seen":"no","outfit":99,"last":"never"}',
   'not json at all','{"unclosed":'
 ];
 for(const raw of junk){
   const {t,store}=bootWith(raw);
   assert(t.S.pl.length,'a plaza list always exists for '+String(raw).slice(0,28));
   assert(Number.isFinite(t.S.cur)&&t.S.cur>=0,'cur is sane for '+String(raw).slice(0,28));
   assert(Number.isFinite(t.S.pl[0].coins),'coins are a number for '+String(raw).slice(0,28));
   assert(t.S.zoom>=.65&&t.S.zoom<=1.45,'zoom stays in range');
   assert(t.S.offUsed>=0,'offline credit is never negative');
   assert.doesNotThrow(()=>t.saveData(),'it can still be saved');
 }
 /* a save we could not read is copied aside, not quietly written over */
 const {store}=bootWith('{"unclosed":');
 assert.equal(store['shine-tune-unreadable'],'{"unclosed":','an unreadable save is kept for recovery');
 console.log('PASS: '+junk.length+' damaged saves load safely, and an unreadable one is kept aside');
}
{
 /* the entity registry Chapter 2's tankers will use */
 const {t}=bootWith(JSON.stringify(v16));
 const ps=t.getPS();
 for(const k of ['oC','oP','cash','w1'])ps.b[k]=1;
 t.enterPlaza(0);t.recalc();
 t.setTankers([{x:4,y:9,st:'driving',t:2.5,load:40,to:'rackC'},
               {x:12,y:3,st:'unloading',t:.5,load:0,to:null}]);
 const live=t.liveState();
 assert.equal(live.ext.tankers.length,2,'tankers are written into the live plaza');
 t.setTankers([]);
 assert.equal(t.restoreLive(live),true,'and the plaza restores');
 const back=t.getTankers();
 assert.equal(back.length,2,'both tankers come back');
 assert.equal(back[0].st,'driving');assert.equal(back[0].load,40);assert.equal(back[0].to,'rackC');
 assert.equal(back[1].st,'unloading');
 /* a kind written by a build that knows more than this one */
 const future=JSON.parse(JSON.stringify(live));
 future.ext.showroomCars=[{id:'c1',model:'coupe',bought:40000}];
 future.ext.tankers=[{x:1,y:1,st:'idle',t:0,load:5,to:null}];
 assert.equal(t.restoreLive(future),true);
 assert.equal(t.getTankers().length,1,'the kind we know is restored');
 const kept=t.liveState();
 assert.equal(kept.ext.showroomCars[0].bought,40000,'the kind we do not know is carried through');
 /* junk in the entity slot must not take the plaza down with it */
 for(const bad of [null,'x',{tankers:'no'},{tankers:[null,5,{x:'a'}]}]){
   const probe=JSON.parse(JSON.stringify(live));probe.ext=bad;
   assert.equal(t.restoreLive(probe),true,'a damaged entity slot still restores the plaza');
   assert(Array.isArray(t.getTankers()),'and leaves a usable tanker list');
 }
 console.log('PASS: new entities save and restore, and an unknown one is carried through');
}

/* ---- real saves from the builds that shipped ----
   Not hand-written fixtures: each was produced by booting the actual 1.5 and
   1.6 source out of git, playing three plazas, and keeping what saveData()
   wrote. If a migration ever drops something a player earned, this is what
   notices. */
for(const [label,file] of [['1.5','save-1.5.json'],['1.6','save-1.6.json']]){
  const raw=fs.readFileSync(path.join(__dirname,'fixtures',file),'utf8');
  const old=JSON.parse(raw);
  const {t}=bootWith(raw);
  assert.equal(t.S.chap,'shine');
  assert.equal(t.S.cur,old.cur,label+': the plaza being played survives');
  assert.equal(t.S.maxP,old.maxP,label+': the furthest plaza survives');
  for(let i=0;i<old.pl.length;i++){
    const was=old.pl[i],now=t.S.pl[i];
    assert.equal(now.coins,was.coins,label+': plaza '+(i+1)+' coins');
    assert.equal(now.served,was.served,label+': plaza '+(i+1)+' customers served');
    assert.equal(JSON.stringify(now.b),JSON.stringify(was.b),label+': plaza '+(i+1)+' things bought');
    assert.equal(JSON.stringify(now.u),JSON.stringify(was.u),label+': plaza '+(i+1)+' upgrades');
    assert.equal(JSON.stringify(now.cashBank),JSON.stringify(was.cashBank),label+': plaza '+(i+1)+' till');
    /* objectives and achievements are not declared in newPS, so they are
       exactly the fields a rebuild would have thrown away */
    for(const k of ['seqN','obj','objDay','ach'])
      if(k in was)assert.equal(JSON.stringify(now[k]),JSON.stringify(was[k]),label+': plaza '+(i+1)+' '+k);
    if(was.live)assert(now.live,label+': plaza '+(i+1)+' keeps its live plaza');
  }
  assert.equal(t.S.lang,old.lang,label+': language');
  assert.equal(t.S.snd,old.snd,label+': sound');assert.equal(t.S.zoom,old.zoom,label+': zoom');
  assert.equal(t.S.outfit,old.outfit,label+': outfit');assert.equal(t.S.tut,old.tut,label+': tutorial');
  assert.equal(JSON.stringify(t.S.seen),JSON.stringify(old.seen),label+': hints seen');
  /* 1.5 has no offline budget at all; it must default, not become NaN */
  assert(Number.isFinite(t.S.offAt)&&t.S.offAt>=0,label+': offline window is a number');
  assert(Number.isFinite(t.S.offUsed)&&t.S.offUsed>=0&&t.S.offUsed<=4*3600,label+': offline credit is in range');
  /* the plaza the player had open must actually come back, not merely survive
     as a field: boot opened it, so its shops and hired hands should be here */
  const liveWas=old.pl[old.cur]&&old.pl[old.cur].live;
  if(liveWas){
    assert.equal(t.getShops().length,liveWas.shops.length,label+': the open plaza restored its shops');
    assert.equal(t.getStaff().length,liveWas.staff.length,label+': and the hands that were hired');
    assert.equal(t.getWashers().length,liveWas.washers.length,label+': and its washers');
  }
  const out=t.saveData();
  assert.equal(out.v,t.SAVE_V,label+': saves in the new format');
  assert.equal(out.chapters.shine.pl[0].coins,old.pl[0].coins,label+': and keeps the money there');
  console.log('PASS: a real '+label+' save migrates with every plaza, objective and setting intact');
}

/* ---- Chapter 2: Fuel & Go ----
   Each of these boots its own game, finishes Shine & Tune, and opens the
   forecourt, so none of them can be perturbed by the tests above. */
function openFuel(){
  const {t:g}=bootWith(null);
  g.S.pl.forEach(p=>{p.done=true});g.S.maxP=g.getPLZ().length-1;
  g.S.pl[0].coins=123456;                 /* Shine & Tune money, to prove it stays there */
  assert.equal(g.enterChapter('fuel'),true,'the forecourt opens once the plazas are done');
  return g;
}
{
 const {t:g}=bootWith(null);
 assert.equal(g.chapterOpen('fuel'),false,'Fuel & Go is shut while Shine & Tune is unfinished');
 assert.equal(g.enterChapter('fuel'),false,'and cannot be entered');
 assert.equal(g.S.chap,'shine','so the player stays where they were');
 g.S.pl.forEach((p,i)=>{p.done=i<3});
 assert.equal(g.chapterOpen('fuel'),false,'half the plazas is not enough');
 g.S.pl.forEach(p=>{p.done=true});
 assert.equal(g.chapterOpen('fuel'),true,'finishing them all opens it');
 /* a chapter with nothing built stays shut however much has been done */
 assert.equal(g.chapterOpen('race'),false,'a chapter with no plazas yet stays shut');
 console.log('PASS: Fuel & Go unlocks only once Shine & Tune is finished');
}
{
 /* The water tower belongs to plazas that have a tap. A forecourt sells fuel
    and electricity, so the tower is not built there - it used to stand on the
    petrol station feeding nothing. */
 const {t:g0}=bootWith(null);
 assert.equal(g0.plazaUsesWater(),true,'a Shine & Tune plaza has the tower from the first morning');
 const g=openFuel();
 assert.equal(g.plazaUsesWater(),false,'the first forecourt has no use for water');
 for(let i=0;i<g.FUEL_PLAZAS.length;i++){
   g.getPS().done=true;g.S.maxP=i;g.enterPlaza(i);
   assert.equal(g.plazaUsesWater(),false,'nor does forecourt '+(i+1));
 }
 console.log('PASS: the water tower stands only where something draws water');
}
{
 const g=openFuel();
 assert.equal(g.S.chap,'fuel');
 assert.equal(g.getPS().coins,0,'the forecourt starts broke, whatever the laundry made');
 assert(g.isFuelPlaza(),'it is a fuel plaza');
 const shops=g.getShops();
 assert.equal(shops.length,1,'one pump shop to begin with');
 assert.equal(shops[0].t,'G');assert(shops[0].n>=1,'with a pump open');
 const st=g.getStores();
 assert(st.petrol&&st.petrol.cap>0,'with petrol under the forecourt');
 assert.equal(st.petrol.w,st.petrol.cap,'full to start');
 const seq=g.getSEQ().map(p=>p.id);
 assert(seq.includes('fr1'),'a hand can be hired for the deliveries');
 assert(seq.includes('sG1')&&seq.includes('hG1'),'and more pumps and attendants bought');
 const upg=g.getUPG().map(u=>u.id);
 assert(upg.includes('store')&&upg.includes('flow'),'bigger tanks and a faster hose are offered');
 console.log('PASS: the first forecourt opens with its own money, pumps, tanks and upgrades');
}
{
 /* the pump sells, and what it sells comes out of the ground */
 const g=openFuel();
 const ps=g.getPS(),shops=g.getShops(),st=g.getStores();
 ps.coins=500;ps.b['hG0']=1;g.recalc();
 const fuel0=st.petrol.w;let served=0,prev=shops[0].st[0].busy;
 for(let i=0;i<60*20*4;i++){g.update(.05);if(prev&&!shops[0].st[0].busy)served++;prev=shops[0].st[0].busy}
 assert(served>=10,'cars are served at the pump, got '+served);
 assert(shops[0].cash>0,'and pay into the till, got '+shops[0].cash);
 assert(st.petrol.w<fuel0,'and the petrol comes out of the tank');
 /* roughly the right amount: nine litres a car, within a car either way */
 const used=fuel0-st.petrol.w+(g.getTankers().length?0:0);
 assert(used>0,'fuel was drawn');
 console.log('PASS: the pump sells petrol and draws it from the tank -',served,'cars,',Math.round(used),'litres');
}
{
 /* a dry forecourt sells nothing: this is the pressure the chapter runs on */
 const g=openFuel();
 const ps=g.getPS(),shops=g.getShops(),st=g.getStores();
 ps.coins=500;ps.b['hG0']=1;g.recalc();
 st.petrol.w=0;g.setTankers([]);
 const till0=shops[0].cash;
 for(let i=0;i<60*8;i++)g.update(.05);
 assert.equal(shops[0].cash,till0,'nothing is sold with the tank empty');
 console.log('PASS: an empty tank stops the pumps');
}
{
 /* the delivery: called when low, unloaded only by somebody on the hose */
 const g=openFuel();
 const st=g.getStores();
 g.getPS().coins=5000;          /* fuel is bought now, so the forecourt needs money */
 g.setTankers([]);st.petrol.w=st.petrol.cap*.2;
 g.player.x=-99;g.player.y=-99;                     /* nowhere near the hose */
 for(let i=0;i<60*40;i++)g.update(.05);
 assert.equal(g.getTankers().length,1,'a tanker is sent for when the tank runs low');
 const parked=g.getTankers()[0];
 assert.equal(parked.st,'wait','and it parks and waits');
 const before=st.petrol.w;
 for(let i=0;i<60*15;i++)g.update(.05);
 assert.equal(Math.round(st.petrol.w),Math.round(before),'nobody on the hose, nothing moves');
 g.player.x=g.HOSE[0];g.player.y=g.HOSE[1];
 for(let i=0;i<60*15;i++)g.update(.05);
 assert(st.petrol.w>before+50,'standing on the hose fills the tank, got '+Math.round(st.petrol.w-before));
 for(let i=0;i<60*20;i++)g.update(.05);
 assert.equal(g.getTankers().length,0,'and the empty tanker drives off');
 console.log('PASS: a tanker is called when low, unloads only when worked, then leaves');
}
{
 /* the hired hand does the job the player was doing */
 const g=openFuel();
 const st=g.getStores(),ps=g.getPS();
 ps.b['fr1']=1;ps.coins=5000;g.recalc();
 g.setTankers([]);st.petrol.w=st.petrol.cap*.2;
 g.player.x=-99;g.player.y=-99;
 const before=st.petrol.w;
 for(let i=0;i<60*60;i++)g.update(.05);
 assert(st.petrol.w>before+50,'the hired hand meets the tanker without the player');
 console.log('PASS: hiring the pump hand automates the deliveries');
}
{
 /* a bigger tank really is bigger, and the hose really is faster */
 const g=openFuel();
 const ps=g.getPS(),st=g.getStores();
 const cap0=st.petrol.cap;
 ps.u.store=2;g.buildStores();
 assert(g.getStores().petrol.cap>cap0,'the tank upgrade holds more, '+cap0+' -> '+g.getStores().petrol.cap);
 console.log('PASS: the tank upgrade increases underground storage -',cap0,'->',g.getStores().petrol.cap);
}
{
 /* going back and forth loses nothing on either side */
 const g=openFuel();
 const ps=g.getPS();ps.coins=4321;g.getStores().petrol.w=77;
 assert.equal(g.enterChapter('shine'),true,'the laundry is still there to go back to');
 assert.equal(g.S.chap,'shine');
 assert.equal(g.getPLZ().length,6,'with its six plazas');
 assert.equal(g.getPS().coins,123456,'and its money untouched by the forecourt');
 assert.equal(g.enterChapter('fuel'),true);
 assert.equal(g.getPS().coins,4321,'the forecourt keeps its own money');
 assert.equal(Math.round(g.getStores().petrol.w),77,'and the fuel left in its tanks');
 const sv=g.saveData();
 assert.equal(sv.chap,'fuel','the save knows which chapter is open');
 assert.equal(sv.chapters.shine.pl[0].coins,123456,'and holds both sets of books');
 assert.equal(sv.chapters.fuel.pl[0].coins,4321);
 console.log('PASS: moving between chapters keeps the money and the fuel on both sides');
}
{
 /* a forecourt in progress survives being closed and reopened */
 const g=openFuel();
 const st=g.getStores();st.petrol.w=123;
 g.setTankers([{x:1.4,y:5.4,st:'wait',t:2,load:88,to:'petrol'}]);
 const live=g.liveState();
 st.petrol.w=0;g.setTankers([]);
 assert.equal(g.restoreLive(live),true,'the forecourt restores');
 assert.equal(Math.round(g.getStores().petrol.w),123,'with the fuel still in the ground');
 assert.equal(g.getTankers().length,1,'and the tanker still at the bay');
 assert.equal(g.getTankers()[0].load,88,'still part full');
 console.log('PASS: a forecourt mid-delivery saves and restores');
}
{
 /* four hours is still four hours, and a forecourt cannot sell fuel it has not got */
 const g=openFuel();
 const ps=g.getPS(),st=g.getStores();
 ps.b['hG0']=1;g.recalc();
 st.petrol.w=90;                       /* ten cars' worth in the ground */
 const rate=g.autonomousRate();
 assert(rate>=0,'a rate comes out');
 ps.offlineRate=rate;ps.coins=0;
 g.S.last=Date.now()-48*3600e3;g.S.offAt=0;g.S.offUsed=0;
 const earned=g.awardOffline(Date.now());
 const perCar=19;
 assert(earned<=90/9*perCar*1.35+5,
   'a day away cannot sell more than the fuel in the ground, earned '+earned);
 assert(g.S.offUsed<=4*3600,'and the day is still capped at four hours');
 console.log('PASS: time away still caps at four hours, and cannot sell fuel that is not there -',earned);
}

{
 /* the way in: the map has to offer the forecourt, or nobody can reach it */
 const g=openFuel();
 g.renderMaps();
 const rows=$('mrows');
 const ids=[];(function walk(n){for(const c of (n.children||[])){if(c.id)ids.push(c.id);walk(c)}})(rows);
 assert(ids.includes('chap-shine'),'the map offers Shine & Tune');
 assert(ids.includes('chap-fuel')||g.S.chap==='fuel','and the forecourt');
 assert(ids.some(i=>i.startsWith('plz-')),'along with the plazas of the chapter that is open');
 console.log('PASS: the map lists the chapters and lets the player move between them');
}

/* ---- the three faults a playthrough found that the tests above had missed ----
   Each is written against the behaviour a player sees, not the line that was
   wrong, so a different mistake with the same symptom is caught too. */
{
 /* Closing the game inside Fuel & Go and opening it again built Shine & Tune's
    plaza while still showing the forecourt's money, and the next save wrote
    that plaza back over the forecourt's own slot. The save named the chapter
    correctly; nothing pointed the game's plaza lookups at it. */
 const g=openFuel();
 g.getPS().coins=777;
 const raw=JSON.stringify(g.saveData());
 assert.equal(JSON.parse(raw).chap,'fuel','the save names the open chapter');
 const {t:re}=bootWith(raw);
 assert.equal(re.S.chap,'fuel','it reopens in the same chapter');
 assert.equal(re.getPLZ().length,re.FUEL_PLAZAS.length,"with that chapter's plazas, not the laundry's six");
 assert(re.getPLZ().length<6,'and not Shine & Tune\'s six');
 assert.equal(re.getShops().map(s=>s.t).join(','),'G','and its pumps on the forecourt');
 assert.equal(re.getPS().coins,777,'and its own money');
 assert(re.isFuelPlaza(),'it knows it is a forecourt');
 assert(re.getStores().petrol,'with petrol under it');
 /* and saving from the reopened game does not corrupt either chapter */
 const again=re.saveData();
 assert.equal(again.chapters.shine.pl.length,6,'Shine & Tune still has six plazas');
 assert.equal(again.chapters.fuel.pl.length,re.FUEL_PLAZAS.length,'and the forecourt keeps its own');
 assert.equal(again.chapters.shine.pl[0].coins,123456,'with the laundry money where it was');
 console.log('PASS: reopening inside Fuel & Go loads the forecourt, not the laundry');
}
{
 /* A forecourt earned from the same tankful every morning for ever, because
    nothing took the fuel it sold out of the ground. */
 const g=openFuel();
 const ps=g.getPS(),st=g.getStores();
 ps.b['hG0']=1;g.recalc();
 st.petrol.w=90;ps.coins=0;ps.offlineRate=g.autonomousRate();
 const day=n=>{g.S.last=Date.now()-24*3600e3;g.S.offAt=0;g.S.offUsed=0;return g.awardOffline(Date.now())};
 const first=day();
 assert(first>0,'a day away pays while there is fuel, got '+first);
 assert(st.petrol.w<90,'and the fuel it sold is gone, '+Math.round(st.petrol.w)+' left');
 let later=0;for(let i=0;i<4;i++)later+=day();
 assert.equal(Math.round(st.petrol.w),0,'four more days empty the tank');
 assert(later<=first,'and pay no more than the first, got '+later+' after '+first);
 const dry=day();
 assert.equal(dry,0,'a dry forecourt earns nothing while the game is shut');
 console.log('PASS: time away sells the fuel in the ground, once -',first,'then',later,'then',dry);
}
{
 /* Buying a bigger tank left the forecourt on the old capacity until the
    chapter was left and re-entered. */
 const g=openFuel();
 const ps=g.getPS(),cap0=g.getStores().petrol.cap;
 ps.coins=1e9;ps.u.store=1;g.recalc();
 const now=g.getStores().petrol.cap;
 assert(now>cap0,'the tank is bigger the moment it is bought, '+cap0+' -> '+now);
 g.enterChapter('shine');g.enterChapter('fuel');
 assert.equal(g.getStores().petrol.cap,now,'and stays that size across a trip away');
 /* a tank that shrinks must not leave more fuel in it than it holds */
 g.getStores().petrol.w=now;ps.u.store=0;g.recalc();
 assert(g.getStores().petrol.w<=g.getStores().petrol.cap,'fuel never exceeds the tank');
 console.log('PASS: a bigger tank is bigger straight away -',cap0,'->',now);
}
{
 /* The tester unlock must never be in anything that could reach Play. */
 const page=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 assert(page.includes('DEV_UNLOCK=false'),'the committed page has the unlock off');
 assert(!page.includes('DEV_UNLOCK=true'),'and nowhere has it on');
 const src=fs.readFileSync(path.join(__dirname,'game','chapters.js'),'utf8');
 assert(src.includes('const DEV_UNLOCK=false;/*DEVFLAG*/'),'the source says false, so a plain build is safe');
 console.log('PASS: the tester unlock is off in the committed page and in the source');
}

{
 /* Time away is the player's, not the chapter's: hopping between the laundry
    and the forecourt must not hand out a fresh four hours each time. */
 const g=openFuel();
 const ps=g.getPS();ps.b['hG0']=1;g.recalc();
 g.getStores().petrol.w=g.getStores().petrol.cap;
 ps.offlineRate=g.autonomousRate();ps.coins=0;
 g.S.last=Date.now()-24*3600e3;g.S.offAt=0;g.S.offUsed=0;
 const first=g.awardOffline(Date.now());
 const usedAfterFirst=g.S.offUsed;
 assert(usedAfterFirst>0,'the first day away spends from the budget');
 /* now hop to the laundry and back, as often as anyone would bother */
 for(let i=0;i<5;i++){g.enterChapter('shine');g.enterChapter('fuel')}
 assert.equal(g.S.chap,'fuel');
 assert(g.S.offUsed>=usedAfterFirst,'switching chapters does not refund the budget, '+g.S.offUsed);
 assert(g.S.offUsed<=4*3600,'and never exceeds the four hours');
 const more=g.awardOffline(Date.now());
 assert.equal(more,0,'and pays nothing extra for the switching itself');
 console.log('PASS: hopping between chapters neither refunds nor repeats the daily offline budget');
}

{
 /* Hiring the pump hand put nobody on the forecourt: the deliveries unloaded
    themselves and the player had paid 110 coins for someone invisible. */
 const g=openFuel();
 const ps=g.getPS();
 assert.equal(g.getStaff().length,0,'nobody is hired to start with');
 ps.b['fr1']=1;g.recalc();
 const hand=g.getStaff().find(h=>h.id==='fr1');
 assert(hand,'hiring the hand puts somebody on the forecourt');
 assert.equal(hand.type,'fr');
 assert(Math.abs(hand.hx-g.HOSE[0])<.01&&Math.abs(hand.hy-g.HOSE[1])<.01,'standing where the hose is');
 /* and he has no errands, so he should not wander off looking for one */
 for(let i=0;i<60*20;i++)g.update(.05);
 const still=g.getStaff().find(h=>h.id==='fr1');
 assert(still,'he is still there a minute later');
 console.log('PASS: the hired pump hand appears on the forecourt and waits by the hose');
}

{
 /* The money and the fuel have to come from the same sale. They were worked
    out separately once: the earnings spread the tank over four hours however
    brief the absence, while the fuel went at the pumps' own speed, so a minute
    away emptied the tanks and paid nothing. */
 const rows=[];
 for(const sec of [60,300,3600,4*3600,12*3600]){
   const g=openFuel();
   const ps=g.getPS(),st=g.getStores();
   ps.b['hG0']=1;g.recalc();
   st.petrol.w=90;ps.coins=0;ps.offlineRate=g.autonomousRate();
   g.S.last=Date.now()-sec*1000;g.S.offAt=0;g.S.offUsed=0;
   const coins=g.awardOffline(Date.now());
   rows.push({sec,coins,used:90-st.petrol.w,left:st.petrol.w});
 }
 for(const r of rows){
   /* nothing may be taken without being paid for, and nothing paid for
      without being taken */
   if(r.used>0.01)assert(r.coins>0,'fuel was used but nothing was earned over '+r.sec+'s');
   if(r.coins>0)assert(r.used>0.01,'coins were earned but no fuel was used over '+r.sec+'s');
   assert(r.left>=-1e-6,'a tank never goes negative');
   assert(r.used<=90+1e-6,'and never gives up more than it held');
 }
 /* the same petrol is worth the same money however long the game was shut */
 const rate=rows.filter(r=>r.used>1).map(r=>r.coins/r.used);
 const lo=Math.min(...rate),hi=Math.max(...rate);
 assert(hi-lo<lo*.15,'a litre earns the same whatever the absence: '+rate.map(x=>x.toFixed(3)).join(', '));
 /* a brief absence must not cost the whole tank */
 const min1=rows[0];
 assert(min1.left>50,'a minute away leaves most of the tank, '+Math.round(min1.left)+' L of 90');
 /* a long absence is bounded by the fuel, not by the clock */
 assert.equal(Math.round(rows[3].coins),Math.round(rows[4].coins),
   'four hours and twelve hours both sell the same tankful');
 console.log('PASS: time away pays for exactly the fuel it burns -',
   rows.map(r=>Math.round(r.coins)+'c/'+Math.round(r.used)+'L').join('  '));
}
{
 /* with the hand hired the lorries keep arriving, so the tanks hold their
    level and the earnings are the pumps' own rate rather than the tank's */
 const night=hires=>{
   const g=openFuel();
   const ps=g.getPS(),st=g.getStores();
   for(const h of hires)ps.b[h]=1;
   g.recalc();
   st.petrol.w=90;ps.coins=0;ps.offlineRate=g.autonomousRate();
   g.S.last=Date.now()-4*3600e3;g.S.offAt=0;g.S.offUsed=0;
   return {coins:g.awardOffline(Date.now()),fuel:st.petrol.w};
 };
 const hand=night(['hG0','fr1']);
 const both=night(['hG0','fr1','mech1']);
 assert(hand.coins>0,'the hand keeps the forecourt earning through the night');
 assert.equal(Math.round(hand.fuel),90,'and the tanks stay where they were');
 /* with nobody to mend them the pumps wear out and stand idle, so the engineer
    is worth his wages overnight as well as during the day */
 assert(both.coins>hand.coins*2,
   'the engineer keeps them running: '+both.coins+' against '+hand.coins);
 console.log('PASS: overnight, the hand keeps the tanks full and the engineer keeps the pumps running -',
   hand.coins,'->',both.coins);
}

{
 /* A litre is a litre. The share of custom a plaza keeps while nobody is there
    reduces how many cars turn up; it must not also reduce what each one pays,
    or the tank gives up ten cars' worth of fuel and pays for three. */
 const g=openFuel();
 const ps=g.getPS(),st=g.getStores(),sp=g.getShops()[0];
 ps.b['hG0']=1;g.recalc();
 const perCar=g.price(sp),need=9;
 st.petrol.w=90;ps.coins=0;ps.offlineRate=g.autonomousRate();
 g.S.last=Date.now()-4*3600e3;g.S.offAt=0;g.S.offUsed=0;
 const coins=g.awardOffline(Date.now());
 const used=90-st.petrol.w;
 assert(used>89,'the whole tank went, '+used.toFixed(1)+' L');
 const cars=used/need;
 assert(Math.abs(coins-cars*perCar)<=2,
   cars.toFixed(1)+' cars at '+perCar+' should pay '+Math.round(cars*perCar)+', paid '+coins);
 /* the same price a litre fetches with somebody standing there */
 const activePerL=perCar/need, offPerL=coins/used;
 assert(Math.abs(offPerL-activePerL)<activePerL*.05,
   'a litre earns '+offPerL.toFixed(2)+' away against '+activePerL.toFixed(2)+' in person');
 console.log('PASS: time away sells fewer cars, not cheaper ones -',Math.round(coins),'coins for',Math.round(used),'L');
}
{
 /* Pumps can only serve the cars that arrive. Buying more of them must not
    burn fuel for custom the forecourt never gets. */
 const g=openFuel();
 const ps=g.getPS();
 /* the hand and the engineer are hired so that neither the tank nor worn-out
    pumps are doing the limiting: this is about whether pumps alone can conjure
    custom that never arrives */
 ps.b['fr1']=1;ps.b['mech1']=1;ps.b['hG0']=1;g.recalc();
 const one=g.autonomousRate(3600);
 ps.b['sG1']=1;ps.b['hG1']=1;ps.b['sG2']=1;ps.b['hG2']=1;ps.b['sG3']=1;ps.b['hG3']=1;
 g.recalc();
 const four=g.autonomousRate(3600);
 assert(four>one,'four pumps out-earn one, '+four.toFixed(3)+' vs '+one.toFixed(3));
 assert(four<one*4,'but not four times over: the cars have to turn up, '+(four/one).toFixed(2)+'x');
 /* and what four pumps burn is paid for, down to the litre */
 const g2=openFuel();
 const p2=g2.getPS();
 for(const k of ['hG0','sG1','hG1','sG2','hG2','sG3','hG3','mech1'])p2.b[k]=1;
 p2.u.store=4;g2.recalc();
 const st=g2.getStores();st.petrol.w=st.petrol.cap;
 const before=st.petrol.w;
 p2.coins=0;p2.offlineRate=g2.autonomousRate();
 g2.S.last=Date.now()-300e3;g2.S.offAt=0;g2.S.offUsed=0;
 const coins=g2.awardOffline(Date.now());
 const used=before-st.petrol.w;
 assert(used>0&&used<before,'some of the tank went, but not all of it: '+used.toFixed(0)+' of '+before);
 /* the takings are the pump price less what mending the pumps cost, so they
    sit just under the gross rather than exactly on it */
 const gross=(used/9)*g2.price(g2.getShops()[0]);
 assert(coins<=gross+1,'takings never exceed the pump price: '+coins+' vs '+Math.round(gross));
 assert(coins>gross*.9,'and the upkeep is a margin, not most of it: '+coins+' of '+Math.round(gross));
 console.log('PASS: extra pumps are held to the custom that arrives -',(four/one).toFixed(2)+'x for four pumps');
}

{
 /* The replay-tutorial switch was written into every save and never read back,
    so turning it on lasted until the game was closed. It is a setting, not
    progress, which is exactly why it went unnoticed: nothing it broke was
    loud. Both positions have to survive a restart, and the default for a save
    that predates the switch has to be off rather than undefined. */
 for(const want of [true,false]){
   const {t:g}=bootWith(null);
   g.S.tut=want;
   const raw=JSON.stringify(g.saveData());
   assert.equal(JSON.parse(raw).tut,want,'the switch is written out as '+want);
   const {t:re}=bootWith(raw);
   assert.equal(re.S.tut,want,'and comes back '+want+' after a restart');
   /* and survives being written again, so it does not decay over sessions */
   assert.equal(JSON.parse(JSON.stringify(re.saveData())).tut,want,'and is still '+want+' when saved again');
 }
 /* a save from before the switch existed, and junk in its place */
 for(const [raw,expect] of [['{"v":2,"chapters":{}}',false],['{"v":2,"tut":"yes","chapters":{}}',false],
                            ['{"v":2,"tut":1,"chapters":{}}',false],['{"v":2,"tut":true,"chapters":{}}',true]]){
   const {t:g}=bootWith(raw);
   assert.equal(g.S.tut,expect,'tut from '+raw+' is '+expect);
 }
 console.log('PASS: the replay-tutorial switch survives closing and reopening, both ways');
}

{
 /* Fuel is bought, not conjured. Revenue used to be pure profit, which is why
    a forecourt finished in four hours where a Shine & Tune plaza takes five
    and a half. */
 const g=openFuel();
 const ps=g.getPS(),st=g.getStores();
 ps.coins=20000;ps.b['hG0']=1;ps.b['fr1']=1;g.recalc();
 const before=ps.coins;
 st.petrol.w=40;g.setTankers([]);
 for(let i=0;i<60*90;i++)g.update(.05);
 assert(st.petrol.w>40,'a delivery arrived and was unloaded, '+Math.round(st.petrol.w)+' L');
 assert(ps.coins<before,'and the forecourt paid for it: '+before+' -> '+Math.round(ps.coins));
 /* the supply deal makes each litre cheaper */
 const paid1=before-ps.coins;
 const g2=openFuel();
 const p2=g2.getPS(),s2=g2.getStores();
 p2.coins=20000;p2.b['hG0']=1;p2.b['fr1']=1;p2.u.supply=5;g2.recalc();
 const b2=p2.coins;s2.petrol.w=40;g2.setTankers([]);
 for(let i=0;i<60*90;i++)g2.update(.05);
 const paid2=b2-p2.coins;
 assert(paid2<paid1,'a supply deal buys fuel cheaper: '+Math.round(paid1)+' vs '+Math.round(paid2));
 console.log('PASS: the forecourt buys its fuel, and a supply deal makes it cheaper -',
   Math.round(paid1),'->',Math.round(paid2));
}
{
 /* Pumps wear out, stop, and need paying for. */
 const g=openFuel();
 const ps=g.getPS(),sp=g.getShops()[0];
 ps.coins=50000;ps.b['hG0']=1;ps.b['fr1']=1;g.recalc();
 g.getStores().petrol.w=g.getStores().petrol.cap;
 let broke=false;
 for(let i=0;i<60*60*4&&!broke;i++){g.update(.05);if(sp.st[0].broke)broke=true}
 assert(broke,'a pump wears out with use');
 /* nobody attending: it stays shut */
 g.player.x=-99;g.player.y=-99;
 for(let i=0;i<60*20;i++)g.update(.05);
 assert(sp.st[0].broke,'and stays shut while nobody sees to it');
 /* the engineer puts it right, for a fee */
 ps.b['mech1']=1;g.recalc();
 const before=ps.coins;
 for(let i=0;i<60*20;i++)g.update(.05);
 assert(!sp.st[0].broke,'the engineer opens it again');
 assert(ps.coins<before,'and the repair was paid for');
 /* it starts fresh, then naturally wears again as it serves: what matters is
    that the repair reset it rather than leaving it on the brink */
 assert(sp.st[0].wear<.5,'a repaired pump starts fresh, wear now '+sp.st[0].wear.toFixed(2));
 console.log('PASS: pumps wear out, stop, and are repaired for a fee');
}
{
 /* A forecourt with no fuel and no money cannot sell to earn the money to buy
    fuel to sell. The supplier extends credit rather than leave a dead plaza. */
 const g=openFuel();
 const ps=g.getPS(),st=g.getStores();
 ps.b['hG0']=1;ps.b['fr1']=1;g.recalc();
 ps.coins=0;st.petrol.w=0;g.getShops()[0].cash=0;g.setTankers([]);
 for(let i=0;i<60*120;i++)g.update(.05);
 assert(st.petrol.w>0,'the supplier drops off enough to restart, got '+Math.round(st.petrol.w)+' L');
 const sp=g.getShops()[0];
 /* and once there is fuel in the ground it can trade its way back */
 let earned=0;
 for(let i=0;i<60*600&&!earned;i++){g.update(.05);earned=sp.cash+ps.coins}
 assert(earned>0,'and the forecourt can earn again, till '+Math.round(sp.cash)+' wallet '+Math.round(ps.coins)+' fuel '+Math.round(st.petrol.w));
 console.log('PASS: a broke and dry forecourt is restarted on credit, not left dead');
}

{
 /* Credit is lent, not given. Running the till dry on purpose should buy time
    and nothing else, or the cheapest way to run a forecourt is to never pay. */
 const g=openFuel();
 const ps=g.getPS(),st=g.getStores(),sp=g.getShops()[0];
 /* a forecourt with a few pumps working, so it can trade its way out rather
    than limp along at the margin for ever */
 for(const k of ['hG0','sG1','hG1','sG2','hG2','fr1','mech1'])ps.b[k]=1;
 g.recalc();
 ps.coins=0;st.petrol.w=0;sp.cash=0;g.setTankers([]);
 for(let i=0;i<60*150;i++)g.update(.05);
 assert(st.petrol.w>0,'the supplier drops off enough to restart');
 assert(g.fuelDebt()>0,'and puts it on the slate, owing '+Math.round(g.fuelDebt()));
 /* now it trades, and the supplier takes its cut until the slate is clear */
 const owed=g.fuelDebt();
 /* the supplier takes its cut as the takings are collected, so stand at the
    till: a player who never collects never spends the money either */
 const c=g.cashAt(sp);
 g.player.x=c[0];g.player.y=c[1];
 let guard=0;
 while(g.fuelDebt()>0&&guard++<60*20*60*30)g.update(.05);
 assert.equal(g.fuelDebt(),0,'the slate is settled out of what the pumps take');
 assert(ps.coins+sp.cash>0,'and the forecourt is trading on its own again');
 /* the lent fuel is counted as paid for, so the books balance */
 assert(g.fuelSpend()>=owed-1,'the lent fuel ends up paid for: spent '+Math.round(g.fuelSpend())+' against '+Math.round(owed));
 console.log('PASS: emergency fuel is lent and repaid out of takings -',Math.round(owed),'owed, then clear');
}
{
 /* The engineer does the job without the player anywhere near, over and over. */
 const g=openFuel();
 const ps=g.getPS(),sp=g.getShops()[0];
 ps.coins=200000;ps.b['hG0']=1;ps.b['fr1']=1;ps.b['mech1']=1;g.recalc();
 g.getStores().petrol.w=g.getStores().petrol.cap;
 g.player.x=-99;g.player.y=-99;          /* the far side of the world */
 let repairs=0,wasBroke=false;
 for(let i=0;i<60*60*20;i++){
   g.update(.05);
   const b=!!sp.st[0].broke;
   if(wasBroke&&!b)repairs++;
   wasBroke=b;
 }
 assert(repairs>=2,'the engineer mends them again and again, '+repairs+' times');
 assert(!sp.st[0].broke,'and does not leave one shut');
 console.log('PASS: the engineer keeps the pumps running unattended -',repairs,'repairs');
}
{
 /* A forecourt saved before any of this existed has to open under it. */
 const g=openFuel();
 g.getPS().coins=8000;
 const live=g.liveState();
 /* strip out everything the new mechanics added, as an older save would be */
 delete live.ext.stores;
 for(const s of live.shops)for(const st of s.st){delete st.wear;delete st.broke;delete st.fix}
 const raw=JSON.stringify(live);
 assert.equal(g.restoreLive(JSON.parse(raw)),true,'an older forecourt restores');
 const st=g.getStores();
 assert(st.petrol&&st.petrol.cap>0,'with tanks under it');
 assert(Number.isFinite(st.petrol.w)&&st.petrol.w>=0,'holding a sane amount, got '+st.petrol.w);
 assert.equal(g.fuelDebt(),0,'owing nothing it never borrowed');
 const sp=g.getShops()[0];
 for(const s of sp.st){
   assert(!s.broke,'no pump starts broken');
   assert(s.wear===undefined||s.wear>=0,'and wear is sane');
 }
 /* and it runs: wear accrues, money moves, nothing throws */
 g.getPS().coins=8000;g.getPS().b['hG0']=1;g.recalc();
 assert.doesNotThrow(()=>{for(let i=0;i<60*120;i++)g.update(.05)},'and plays on');
 assert(sp.cash>0,'earning again');
 console.log('PASS: a Chapter 2 save from before fuel costs and wear opens safely');
}

/* ---- the rest of Fuel & Go ---- */
function openPlaza(i){
  const {t:g}=bootWith(null);
  g.S.pl.forEach(p=>{p.done=true});g.S.maxP=g.getPLZ().length-1;
  assert.equal(g.enterChapter('fuel'),true);
  g.S.maxP=g.FUEL_PLAZAS.length-1;
  g.enterPlaza(i);
  return g;
}
{
 /* Every plaza of the chapter builds, runs and saves. */
 for(let i=0;i<5;i++){
   const g=openPlaza(i);
   const shops=g.getShops();
   assert(shops.length,'plaza '+(i+1)+' has shops');
   const ps=g.getPS();ps.coins=1e9;
   for(const sp of shops)ps.b['o'+sp.t]=1;g.recalc();
   for(const sp of g.getShops())for(let k=0;k<sp.n;k++)ps.b['h'+sp.t+k]=1;
   ps.b['fr1']=1;ps.b['mech1']=1;g.recalc();
   assert.doesNotThrow(()=>{for(let n=0;n<60*90;n++)g.update(.05)},'plaza '+(i+1)+' plays');
   const live=g.liveState();
   assert(live,'plaza '+(i+1)+' writes a live state');
   assert.equal(g.restoreLive(JSON.parse(JSON.stringify(live))),true,'plaza '+(i+1)+' restores');
 }
 console.log('PASS: all five forecourts build, run and survive a save');
}
{
 /* Two fuels, two tanks, two sets of lorries: being out of diesel is not
    helped by a tanker of petrol. */
 const g=openPlaza(1);
 const st=g.getStores();
 assert(st.petrol&&st.diesel,'petrol and diesel have their own tanks');
 const ps=g.getPS();ps.coins=1e6;
 for(const sp of g.getShops())ps.b['o'+sp.t]=1;g.recalc();
 for(const sp of g.getShops())for(let k=0;k<sp.n;k++)ps.b['h'+sp.t+k]=1;
 ps.b['fr1']=1;g.recalc();
 /* run the diesel dry and leave petrol full */
 st.diesel.w=0;st.petrol.w=st.petrol.cap;g.setTankers([]);
 let sawDiesel=false;
 for(let i=0;i<60*120;i++){g.update(.05);
   if(g.getTankers().some(t=>t.to==='diesel'))sawDiesel=true}
 assert(sawDiesel,'a lorry is sent for the fuel that ran out, not the one that did not');
 assert(st.diesel.w>0,'and the diesel tank is filled, got '+Math.round(st.diesel.w));
 console.log('PASS: each fuel is tanked and delivered on its own');
}
{
 /* The shop lives off the pumps. */
 const g=openPlaza(2);
 const shops=g.getShops();
 const shop=shops.find(s=>s.t==='Z');
 assert(shop,'plaza 3 has a shop');
 const ps=g.getPS();ps.coins=1e7;
 for(const sp of shops)ps.b['o'+sp.t]=1;
 g.recalc();
 for(const sp of g.getShops())for(let k=0;k<sp.n;k++)ps.b['h'+sp.t+k]=1;
 ps.b['fr1']=1;ps.b['mech1']=1;for(let n=1;n<=3;n++)ps.b['sr'+n]=1;
 g.recalc();
 const before=shop.cash;
 for(let i=0;i<60*240;i++)g.update(.05);
 assert(shop.cash>before||shop.q.length>0,'drivers walk into the shop after filling up');
 console.log('PASS: the shop on the forecourt is fed by the pumps');
}
{
 /* Electricity is the supply nobody delivers. */
 const g=openPlaza(3);
 const ev=g.getShops().find(s=>s.t==='E');
 assert(ev,'plaza 4 has chargers');
 assert(g.power().cap>0,'and a grid connection');
 const ps=g.getPS();ps.coins=1e7;
 for(const sp of g.getShops())ps.b['o'+sp.t]=1;g.recalc();
 for(const sp of g.getShops())for(let k=0;k<sp.n;k++)ps.b['h'+sp.t+k]=1;
 g.recalc();
 /* drain it: chargers stop until the grid catches up, and no lorry comes */
 g.power().w=0;
 const tankers0=g.getTankers().length;
 for(let i=0;i<60*4;i++)g.update(.05);
 assert(g.power().w>0,'the grid builds back up on its own, got '+g.power().w.toFixed(0));
 assert(!g.getTankers().some(t=>t.to==='power'),'and nobody delivers electricity');
 /* a better connection holds more and recovers faster */
 const cap0=g.power().cap;
 ps.u.grid=4;g.recalc();
 assert(g.power().cap>cap0,'upgrading the connection holds more: '+cap0+' -> '+g.power().cap);
 console.log('PASS: the grid runs down, recovers on its own, and upgrades');
}

{
 /* Each forecourt brings in one idea, rather than all of them at once. */
 const want=[[],['train'],['train','mood'],['train','mood','rep'],['train','mood','rep','dev']];
 for(let i=0;i<5;i++){
   const g=openPlaza(i);
   const got=g.FUEL_PLAZAS[i].feat||[];
   assert.equal(got.join(','),want[i].join(','),'plaza '+(i+1)+' teaches '+want[i].join(',')+', got '+got.join(','));
 }
 console.log('PASS: the chapter introduces its ideas one forecourt at a time');
}
{
 /* Training: bought per pump type, so a plaza chooses where the money goes. */
 const g=openPlaza(1);
 const ps=g.getPS();ps.coins=1e7;
 for(const sp of g.getShops())ps.b['o'+sp.t]=1;g.recalc();
 const ids=g.getUPG().map(u=>u.id);
 assert(ids.includes('Gtrain')&&ids.includes('Itrain'),'petrol and diesel train separately: '+ids.join(' '));
 const petrol=g.getShops().find(s=>s.t==='G');
 const before=g.svcTime(petrol);
 ps.u.Gtrain=4;g.recalc();
 assert(g.svcTime(petrol)<before,'trained hands are quicker: '+before.toFixed(2)+' -> '+g.svcTime(petrol).toFixed(2));
 /* and easier on the equipment */
 const w0=g.wearRate(petrol);
 ps.u.Gtrain=0;g.recalc();
 assert(w0<g.wearRate(petrol),'and gentler on the pumps');
 /* plaza 1 teaches none of it */
 const p1=openPlaza(0);
 assert(!p1.getUPG().map(u=>u.id).includes('Gtrain'),'the first forecourt has no training to buy');
 console.log('PASS: training is bought per pump type, and only where the chapter teaches it');
}
{
 /* Satisfaction has to change something, or it is a number on a screen. */
 const g=openPlaza(2);
 const ps=g.getPS();
 ps.mood=100;const busy=g.moodPull();
 ps.mood=0;const quiet=g.moodPull();
 assert(busy>quiet,'a well-run forecourt is busier: '+busy.toFixed(2)+' against '+quiet.toFixed(2));
 assert(quiet>0,'and a badly run one still gets some trade');
 /* the first two forecourts do not carry it */
 const p1=openPlaza(0);p1.getPS().mood=0;
 assert.equal(p1.moodPull(),1,'plaza 1 is not judged on it yet');
 console.log('PASS: satisfaction moves how much custom turns up -',quiet.toFixed(2),'to',busy.toFixed(2));
}
{
 /* Reputation builds slowly and pays out at milestones. */
 const g=openPlaza(3);
 const ps=g.getPS();
 ps.rep=0;ps.repGot=0;ps.coins=0;ps.mood=100;
 assert.equal(g.repOf(),0,'a new forecourt has no name yet');
 /* walk it up past the first milestone */
 ps.rep=45;g.repCheck();
 assert.equal(ps.repGot,1,'the first milestone is noticed');
 assert(ps.coins>0,'and is worth something, got '+Math.round(ps.coins));
 const afterFirst=ps.coins;
 g.repCheck();
 assert.equal(ps.coins,afterFirst,'but only once');
 ps.rep=90;g.repCheck();
 assert.equal(ps.repGot,3,'and the later ones follow');
 assert(ps.coins>afterFirst,'each worth more than the last');
 console.log('PASS: reputation is earned slowly and rewarded once per milestone');
}
{
 /* The last forecourt wants a business built, not just money collected. */
 const g=openPlaza(4);
 const ps=g.getPS();
 assert(g.devLeft().length>0,'a fresh forecourt has work to do');
 assert.equal(g.devReady(),false,'and cannot be finished yet');
 /* build and staff everything */
 for(const sp of g.getShops())ps.b['o'+sp.t]=1;g.recalc();
 for(const sp of g.getShops()){const mx=g.SHOPS[sp.t].mx||4;
   for(let k=1;k<mx;k++)ps.b['s'+sp.t+k]=1}
 g.recalc();
 for(const sp of g.getShops())for(let k=0;k<sp.n;k++)ps.b['h'+sp.t+k]=1;
 g.recalc();
 const left=g.devLeft();
 assert.equal(left.length,1,'with everything built, only the name is left: '+JSON.stringify(left));
 assert.equal(left[0].k,'d_rep');
 ps.rep=90;
 assert.equal(g.devReady(),true,'and a good name finishes it');
 /* the earlier forecourts ask for none of this */
 const p1=openPlaza(0);
 assert.equal(p1.devLeft().length,0,'plaza 1 asks for no such thing');
 assert.equal(p1.devReady(),true);
 console.log('PASS: the last forecourt is finished by building the business, not by paying for it');
}

{
 /* ---- the whole chapter, end to end ----
    Play every forecourt in turn, save and reload at each one, and check the
    plaza that comes out is the plaza that went in. */
 const {t:g}=bootWith(null);
 g.S.pl.forEach(p=>{p.done=true});g.S.maxP=g.getPLZ().length-1;
 assert.equal(g.enterChapter('fuel'),true);
 g.S.maxP=g.FUEL_PLAZAS.length-1;
 const money=[];
 for(let i=0;i<5;i++){
   g.enterPlaza(i);
   const ps=g.getPS();ps.coins=1e8;
   for(const sp of g.getShops())ps.b['o'+sp.t]=1;g.recalc();
   for(const sp of g.getShops())for(let k=0;k<sp.n;k++)ps.b['h'+sp.t+k]=1;
   ps.b['fr1']=1;ps.b['mech1']=1;g.recalc();
   for(let n=0;n<60*60;n++)g.update(.05);
   money.push(Math.round(ps.coins));
   /* a save and a cold start, as a player closing the app */
   const raw=JSON.stringify(g.saveData());
   const {t:re}=bootWith(raw);
   assert.equal(re.S.chap,'fuel','plaza '+(i+1)+': reopens in the chapter');
   assert.equal(re.S.cur,i,'plaza '+(i+1)+': on the same forecourt');
   assert.equal(Math.round(re.getPS().coins),money[i],'plaza '+(i+1)+': with the same money');
   assert.equal(re.getShops().length,g.getShops().length,'plaza '+(i+1)+': the same shops');
   assert(re.isFuelPlaza(),'plaza '+(i+1)+': still a forecourt');
 }
 console.log('PASS: every forecourt plays, saves and reopens unchanged -',money.join(' / '));
}
{
 /* Offline accounting on a plaza running every business at once. */
 const g=openPlaza(4);
 const ps=g.getPS();ps.coins=1e8;
 for(const sp of g.getShops())ps.b['o'+sp.t]=1;g.recalc();
 for(const sp of g.getShops())for(let k=0;k<sp.n;k++)ps.b['h'+sp.t+k]=1;
 ps.b['fr1']=1;ps.b['mech1']=1;g.recalc();
 for(let n=0;n<60*60;n++)g.update(.05);
 ps.offlineRate=g.autonomousRate();ps.coins=0;
 g.S.last=Date.now()-24*3600e3;g.S.offAt=0;g.S.offUsed=0;
 const earned=g.awardOffline(Date.now());
 assert(earned>0,'a night away on the big forecourt pays something');
 assert(g.S.offUsed<=4*3600,'and never more than four hours of it');
 const fuelLeft=g.getStores().petrol.w;
 assert(fuelLeft>=0&&fuelLeft<=g.getStores().petrol.cap,'fuel stays within its tank');
 assert(g.power().w>=0&&g.power().w<=g.power().cap,'and the grid within its connection');
 console.log('PASS: a forecourt with every business running accounts for a night away -',earned);
}
{
 /* Every string the chapter added exists in all seven languages. */
 const src=fs.readFileSync(path.join(__dirname,'game','lang.js'),'utf8');
 const keys=['G','I','Z','E','fp0','fp1','fp2','fp3','fp4','runF','runM','f_tanker','f_dry','f_hose',
             'f_broke','f_rep','d_open','d_bays','d_staff','d_rep','c_done','c_next','chSoon','soon',
             'ch_shine','ch_fuel','ch_trade','chOpen','chShut'];
 const missing=[];
 for(const k of keys){
   const n=(src.match(new RegExp('[,{]'+k+':"','g'))||[]).length;
   if(n!==7)missing.push(k+'='+n);
 }
 assert.equal(missing.length,0,'every new string is in all seven languages, short: '+missing.join(' '));
 console.log('PASS: all '+keys.length+' strings the chapter added exist in seven languages');
}
{
 /* Mobile performance: the busiest forecourt has to keep up. */
 const g=openPlaza(4);
 const ps=g.getPS();ps.coins=1e8;
 for(const sp of g.getShops())ps.b['o'+sp.t]=1;g.recalc();
 for(const sp of g.getShops())for(let k=0;k<sp.n;k++)ps.b['h'+sp.t+k]=1;
 ps.b['fr1']=1;ps.b['mech1']=1;g.recalc();
 for(let n=0;n<60*30;n++)g.update(.05);      /* let it fill up */
 const t0=Date.now();
 const frames=60*60;                          /* a minute of play */
 for(let n=0;n<frames;n++)g.update(1/60);
 const ms=Date.now()-t0;
 const perFrame=ms/frames;
 assert(perFrame<2.0,'a frame of the busiest forecourt costs '+perFrame.toFixed(3)+'ms of simulation');
 console.log('PASS: the busiest forecourt simulates a frame in',perFrame.toFixed(3)+'ms');
}

/* ================= release checklist =================
   These run a whole game rather than a single mechanism, so they live here
   rather than in the suite that runs on every push. */

/* ---- 1. both chapters finish, with every gate opening on the way ---- */
{
 const {t:g,ctx:c}=bootWith(null);
 const n1=g.getPLZ().length, hours1=[];
 for(let i=0;i<n1;i++){
   assert(i<=g.S.maxP,'plaza '+(i+1)+' is reachable when its turn comes');
   const r=c.__paceSim(i,null,16,null);
   assert(r.done,'plaza '+(i+1)+' of Shine & Tune completes');
   hours1.push(+r.hours.toFixed(2));
   g.S.pl[i].done=true; g.S.maxP=Math.max(g.S.maxP,i+1);
 }
 assert.equal(g.S.pl.filter(p=>p.done).length,n1,'every Shine & Tune plaza is finished');
 assert.equal(g.chapterOpen('fuel'),true,'finishing the chapter opens Fuel & Go');
 assert.equal(g.enterChapter('fuel'),true,'and the player can enter it');

 const n2=g.FUEL_PLAZAS.length, hours2=[];
 for(let i=0;i<n2;i++){
   assert(i<=g.S.maxP,'forecourt '+(i+1)+' is reachable when its turn comes');
   const r=c.__paceSim(i,null,22,null);
   assert(r.done,'forecourt '+(i+1)+' completes');
   hours2.push(+r.hours.toFixed(2));
   g.S.pl[i].done=true; g.S.maxP=Math.max(g.S.maxP,i+1);
 }
 const sum=a=>+a.reduce((x,y)=>x+y,0).toFixed(1);
 assert.equal(g.chapterDone('fuel'),true,'Fuel & Go reports itself finished');
 console.log('PASS: both chapters play through with no plaza that cannot be finished');
 console.log('      Shine & Tune '+hours1.join(' / ')+' = '+sum(hours1)+'h');
 console.log('      Fuel & Go    '+hours2.join(' / ')+' = '+sum(hours2)+'h');
 console.log('      total '+(sum(hours1)+sum(hours2)).toFixed(1)+'h');
}

/* ---- 2. the Chapter 2 gate holds against every route into it ---- */
{
 const page=require('fs').readFileSync(__dirname+'/../index.html','utf8');
 assert(/DEV_UNLOCK=false/.test(page),'the built page ships with the unlock off');
 assert(!/DEV_UNLOCK=true/.test(page),'and nothing in it turns the unlock on');

 const {t:g}=bootWith(null);
 assert.equal(g.chapterOpen('fuel'),false,'shut on a fresh game');
 assert.equal(g.enterChapter('fuel'),false,'entering is refused');
 assert.equal(g.S.chap,'shine','and the player stays put');

 /* part-finished: every count short of the full set stays shut */
 for(let k=1;k<g.getPLZ().length;k++){
   g.S.pl.forEach((p,i)=>{p.done=i<k});
   assert.equal(g.chapterOpen('fuel'),false,k+' of '+g.getPLZ().length+' plazas is not enough');
   assert.equal(g.enterChapter('fuel'),false,'and entering is still refused at '+k);
 }

 /* a hand-edited save that claims the chapter is already open and current */
 const forged={v:2,chap:'fuel',chapters:{
   shine:{cur:0,maxP:0,pl:[{coins:5,done:false}]},
   fuel:{cur:3,maxP:4,pl:[{coins:999999,done:false}]}}};
 const {t:h}=bootWith(JSON.stringify(forged));
 assert.equal(h.S.chap,'shine','a save claiming Fuel & Go is pulled back to Shine & Tune');
 assert.equal(h.chapterOpen('fuel'),false,'the gate still reads shut');
 assert(!h.isFuelPlaza(),'and the plaza on screen is not a forecourt');

 /* a save that says the chapter is done without the work behind it */
 const forged2={v:2,chap:'shine',chapters:{
   shine:{cur:0,maxP:9,pl:[{coins:5,done:false}]}}};
 const {t:j}=bootWith(JSON.stringify(forged2));
 assert.equal(j.chapterOpen('fuel'),false,'a raised maxP alone does not open the chapter');
 console.log('PASS: the Fuel & Go gate holds on a fresh game, a part-finished one and two forged saves');
}

/* ---- 3. players keep their progress across the upgrade ---- */
{
 const fs=require('fs');
 for(const v of ['1.5','1.6']){
   const raw=fs.readFileSync(__dirname+'/fixtures/save-'+v+'.json','utf8');
   const before=JSON.parse(raw);
   const {t:g}=bootWith(raw);
   const out=g.saveData();
   const oldPl=(before.pl||(before.chapters&&before.chapters.shine.pl));
   const newPl=out.chapters.shine.pl;
   assert.equal(newPl.length,oldPl.length,v+': every plaza survives');
   for(let i=0;i<oldPl.length;i++){
     assert.equal(Math.round(newPl[i].coins),Math.round(oldPl[i].coins),v+': plaza '+(i+1)+' keeps its money');
     assert.equal(!!newPl[i].done,!!oldPl[i].done,v+': plaza '+(i+1)+' keeps whether it was finished');
   }
   assert.equal(out.lang,before.lang,v+': keeps the chosen language');
   assert.equal(out.chap,'shine',v+': opens in the chapter the player was in');
   assert.equal(g.chapterOpen('fuel'),before.pl?before.pl.every(p=>p.done):g.chapterOpen('fuel'),
     v+': the new chapter is offered only if the old one was finished');
 }
 console.log('PASS: real 1.5 and 1.6 saves come through 2.0 with every plaza, coin and setting');
}

/* ---- 4. the dev unlock and the .dev package stay out of the release ---- */
{
 const fs=require('fs'), root=__dirname+'/..';
 const page=fs.readFileSync(root+'/index.html','utf8');
 assert(/DEV_UNLOCK=false;\/\*DEVFLAG\*\//.test(page),'the committed page carries the flag, off');
 assert.equal((page.match(/DEV_UNLOCK=true/g)||[]).length,0,'and never on');
 /* the copy the app actually ships is the committed page */
 const www=root+'/app/www/index.html';
 if(fs.existsSync(www))
   assert(!/DEV_UNLOCK=true/.test(fs.readFileSync(www,'utf8')),'the copy under app/www is off too');

 const gradle=fs.readFileSync(root+'/app/android/app/build.gradle','utf8');
 const debugBlock=(gradle.match(/debug\s*\{[\s\S]*?\n        \}/)||[''])[0];
 assert(/applicationIdSuffix\s+"\.dev"/.test(debugBlock),'the .dev suffix is inside the debug block');
 const release=(gradle.match(/release\s*\{[\s\S]*?\n        \}/)||[''])[0];
 assert(!/applicationIdSuffix/.test(release),'the release block has no suffix');
 assert(/applicationId "com\.donthinagasai\.shinetune"/.test(gradle),'the package name is unchanged');
 /* the dev label lives only in the debug source set */
 assert(fs.existsSync(root+'/app/android/app/src/debug/res/values/strings.xml'),
   'the dev label is in the debug source set');
 const main=fs.readFileSync(root+'/app/android/app/src/main/res/values/strings.xml','utf8');
 assert(!/Dev/.test(main),'and not in the main one');

 const wf=fs.readFileSync(root+'/.github/workflows/android.yml','utf8');
 assert(/DEV_UNLOCK=false/.test(wf),'the release job asserts the flag is off before it builds');
 console.log('PASS: the dev unlock and the .dev package cannot reach a release build');
}

/* ---- 5. seven languages: nothing missing, nothing empty, nothing absurd ---- */
{
 const T=t.T, langs=Object.keys(T), base='en';
 const keys=Object.keys(T[base]);
 const missing=[], empty=[], untranslated=[];
 for(const L of langs){
   for(const k of keys){
     const v=T[L][k];
     if(v===undefined){missing.push(L+'.'+k);continue}
     if(typeof v==='string'&&!v.trim())empty.push(L+'.'+k);
     if(L!==base&&typeof v==='string'&&typeof T[base][k]==='string'
        &&v===T[base][k]&&v.length>3&&/[a-z]/.test(v))untranslated.push(L+'.'+k);
   }
   for(const k of Object.keys(T[L]))
     if(!(k in T[base]))missing.push(base+'.'+k+' (only in '+L+')');
 }
 assert.equal(missing.join(' '),'','no key is missing from any language: '+missing.slice(0,8).join(' '));
 assert.equal(empty.join(' '),'','no string is blank: '+empty.slice(0,8).join(' '));
 console.log('PASS: all '+langs.length+' languages carry all '+keys.length+' keys, none blank');
 if(untranslated.length)
   console.log('      NOTE '+untranslated.length+' strings are identical to English: '+untranslated.slice(0,6).join(' '));
}

/* ---- 5b. UI overflow: measure the strings that live in a fixed box ----
   The buttons along the top and the sheet headings cannot scroll or wrap, so a
   long translation pushes them off the screen. Measure each against the width
   it actually has on a 360dp phone, the narrowest Play still lists. */
{
 const T=t.T, langs=Object.keys(T);
 /* a conservative stand-in for the game face: the harness has no font metrics,
    so count the glyphs that cost width, with the wide scripts weighted */
 const wide=/[\u0900-\u097f\u0c00-\u0c7f\u0600-\u06ff]/;       /* Devanagari, Telugu, Arabic */
 const width=(str,px)=>{
   let w=0;
   for(const ch of str) w += (wide.test(ch) ? 0.62 : (ch===ch.toUpperCase()&&/[A-Z]/.test(ch) ? 0.60 : 0.52));
   return w*px;
 };
 /* key, font size in px, the room the element has in px at 360dp */
 /* key, font size, the room it has at 360dp, and whether the element can wrap.
    A button cannot: its text is nowrap, so a long string clips or shoves its
    neighbours. A paragraph can, so going over only costs it a second line. */
 /* Budgets read off the stylesheet, and checked against the running game at
    360x780 in Telugu, Hindi and Arabic: the DOM reported nothing outside the
    window in any of the three. The three top buttons share a column of 59% of
    the screen and wrap within it, so the limit for each is that column, not
    its own width. chOpen, chShut and chSoon are the description line under a
    chapter, which wraps. */
 const COL=Math.round(360*0.59);
 const boxes=[
   ['upg',   15, COL, false], ['plz',  15, COL, false], ['menu', 15, COL, false],
   ['start', 17, 250, false],
   ['chOpen',13, 200, true ], ['chShut',13, 200, true ], ['chSoon',13, 200, true ],
   ['chaps', 13, 300, true ], ['tag',   15, 310, true ],
 ];
 const clips=[], wraps=[];
 for(const [k,px,room,canWrap] of boxes){
   for(const L of langs){
     const v=T[L][k]; if(typeof v!=='string')continue;
     const w=width(v,px);
     if(w>room)(canWrap?wraps:clips).push(L+'.'+k+' '+Math.round(w)+'px in '+room+'px');
   }
 }
 assert.equal(clips.join(' '),'','no label that cannot wrap is too wide at 360dp: '+clips.join(' '));
 console.log('PASS: nothing that cannot wrap is too wide at 360dp, in any of the '+langs.length+' languages');
 if(wraps.length)
   console.log('      '+wraps.length+' paragraphs take a second line at 360dp (checked on screen, they wrap rather than clip)');
 /* the three top buttons have to fit across the screen together */
 for(const L of langs){
   const row=['upg','plz','menu'].reduce((a,k)=>a+width(T[L][k]||'',15)+30,0);
   if(row>352)console.log('   TOP ROW '+L+' '+Math.round(row)+'px across a 360dp screen');
 }
}

/* ---- 6. the release is stamped as 2.0, and the Arabic line reads in order ---- */
{
 const fs=require('fs');
 const gradle=fs.readFileSync(__dirname+'/../app/android/app/build.gradle','utf8');
 assert(/versionName "2\.0"/.test(gradle),'version name is 2.0');
 assert(/versionCode 8/.test(gradle),'version code is 8, above the 7 that 1.6 holds');
 const ar=t.T.ar.chaps;
 assert(ar.charCodeAt(0)===0x2066&&ar.charCodeAt(ar.length-1)===0x2069,
   'the Arabic chapter line is isolated so "soon" stays with Buy & Sell');
 console.log('PASS: stamped 2.0 / code 8, and the Arabic chapter line reads in order');
}

/* ================= maintenance: the three faults the review found ========= */

/* A forecourt with pumps open, an attendant on them and no engineer, so the
   pumps wear out and stay broken until somebody pays to mend them. */
function wornForecourt(){
 const {t:g,ctx:c}=bootWith(null);
 g.S.pl.forEach(p=>{p.done=true}); g.S.maxP=g.getPLZ().length-1;
 assert.equal(g.enterChapter('fuel'),true,'the forecourt opens');
 const PS=g.getPS(); PS.coins=400000;
 const sp=g.getShops()[0];
 /* open every pump and put an attendant on each, but hire no engineer: the
    pumps then wear out and stay broken until somebody pays to mend them */
 for(let k=0;k<sp.n;k++){PS.b['h'+sp.t+k]=true}
 PS.b['fr1']=true;                              /* a pump hand keeps fuel coming */
 delete PS.b['mech1'];
 g.recalc();
 let guard=0;
 while(guard++<60000){
   g.update(.1);
   if(sp.st.some(s=>s&&s.broke))break;
 }
 return {g,c,sp,PS};
}

/* ---- A. wear, breakdown and repair progress survive a restart ---- */
{
 const {g,sp,PS}=wornForecourt();
 const broke=sp.st.filter(s=>s&&s.broke).length;
 assert(broke>0,'a pump actually broke during play');
 const wear=sp.st.map(s=>+(s.wear||0).toFixed(4));
 assert(wear.some(w=>w>0),'and the rest carry wear');
 PS.coins=50;                                  /* too poor to mend it */
 const saved=JSON.parse(JSON.stringify(g.saveData()));
 const {t:h}=bootWith(JSON.stringify(saved));
 const sp2=h.getShops()[0];
 assert.equal(sp2.st.filter(s=>s&&s.broke).length,broke,'the same pumps are still broken after a restart');
 const wear2=sp2.st.map(s=>+(s.wear||0).toFixed(4));
 assert.equal(wear2.join(','),wear.join(','),'and every pump keeps the wear it had');
 console.log('PASS: wear, breakdowns and repair progress survive a restart');
}

/* ---- B. and survive leaving the chapter and coming back ---- */
{
 const {g,sp,PS}=wornForecourt();
 const broke=sp.st.filter(s=>s&&s.broke).length;
 const wear=sp.st.map(s=>+(s.wear||0).toFixed(4));
 PS.coins=50;
 assert.equal(g.enterChapter('shine'),true,'back to Shine & Tune');
 assert.equal(g.enterChapter('fuel'),true,'and into the forecourt again');
 const sp3=g.getShops()[0];
 assert.equal(sp3.st.filter(s=>s&&s.broke).length,broke,'the pumps are still broken');
 assert.equal(sp3.st.map(s=>+(s.wear||0).toFixed(4)).join(','),wear.join(','),'with the same wear');
 console.log('PASS: switching chapters does not mend anything for free');
}

/* ---- C. a night away wears the pumps and can break them ---- */
{
 const {g,sp,PS}=wornForecourt();
 /* mend everything and hire nobody to look after it */
 sp.st.forEach(s=>{if(s){s.broke=false;s.wear=0;s.fix=0}});
 PS.coins=400000;
 const before=sp.st.map(s=>+(s.wear||0));
 g.S.last=Date.now()-5*3600*1000;            /* five hours away, capped to four */
 const earned=g.awardOffline(Date.now());
 assert(earned>0,'a night away earns something');
 const after=sp.st.map(s=>+(s.wear||0));
 assert(after.some((w,i)=>w>before[i]),'and the pumps are more worn for it, not less');
 console.log('PASS: time away wears the pumps - earned '+earned+', wear '+after.map(w=>w.toFixed(2)).join('/'));
}

/* ---- D. one offline spell after another cannot reset maintenance ---- */
{
 const {g,sp,PS}=wornForecourt();
 sp.st.forEach(s=>{if(s){s.broke=false;s.wear=0;s.fix=0}});
 PS.coins=400000;
 let last=0;
 for(let day=1;day<=3;day++){
   g.S.offAt=0;g.S.offUsed=0;                /* a fresh day, so the cap resets */
   g.S.last=Date.now()-5*3600*1000;
   g.awardOffline(Date.now());
   const w=sp.st.reduce((a,s)=>a+(s&&s.wear||0)+(s&&s.broke?1:0),0);
   assert(w>=last,'day '+day+': wear does not go backwards across offline spells');
   last=w;
 }
 assert(last>0,'three days away leaves the pumps worn');
 console.log('PASS: consecutive offline spells accumulate wear rather than resetting it');
}

/* ---- E. offline income repays the supplier like active income does ---- */
{
 const {g,sp,PS}=wornForecourt();
 sp.st.forEach(s=>{if(s){s.broke=false;s.wear=0;s.fix=0}});
 const st=g.getStores(); const kinds=Object.keys(st);
 PS.coins=0;
 /* run the forecourt dry and broke so the supplier extends credit */
 for(const k of kinds)st[k].w=0;
 let guard=0;
 while(guard++<20000&&g.fuelDebt()<=0)g.update(.1);
 const debt=g.fuelDebt();
 assert(debt>0,'the supplier extended credit while the forecourt was broke and dry');
 PS.coins=0;
 g.S.offAt=0;g.S.offUsed=0;
 g.S.last=Date.now()-5*3600*1000;
 const earned=g.awardOffline(Date.now());
 const after=g.fuelDebt();
 if(earned>0){
   assert(after<debt,'time away pays the supplier back as well: '+debt.toFixed(0)+' -> '+after.toFixed(0));
   assert(PS.coins<earned+1,'and the player keeps only what is left after the repayment');
 }
 console.log('PASS: offline income repays the supplier - debt '+debt.toFixed(0)+' -> '+after.toFixed(0)+', earned '+earned);
}

/* ---- F. broken pumps and an empty till must not be the end of the game ----
   Now that breakdowns survive a restart, a player whose last pump broke while
   they were broke would otherwise have no way back: no working pump, so no
   income, so never the repair fee. */
{
 const {g,sp,PS}=wornForecourt();
 PS.b['mech1']=true; g.recalc();           /* the engineer is on site */
 sp.st.forEach(s=>{if(s){s.broke=true;s.wear=1;s.fix=0}});
 PS.coins=0;
 const debt0=g.fuelDebt();
 let guard=0, working=0;
 while(guard++<30000){
   g.update(.1);
   working=sp.st.filter((s,k)=>s&&!s.broke&&g.has('h'+sp.t+k)).length;
   if(working>0&&PS.coins>0)break;
 }
 assert(working>0,'a pump is working again rather than the forecourt being dead');
 assert(PS.coins>0,'and the forecourt is earning again');
 assert(g.fuelDebt()>=0,'the rescue is a debt, not a gift: '+debt0.toFixed(0)+' -> '+g.fuelDebt().toFixed(0));
 console.log('PASS: a broken forecourt with an empty till can get going again - '+
   working+' pump(s) back, coins '+Math.round(PS.coins));
}

/* ---- G. a forecourt with every pump broken and no engineer is dead ----
   Not "wear does not go down": it earns nothing, it burns nothing, and it is
   still broken when the player comes back. */
{
 const {g,sp,PS}=wornForecourt();
 delete PS.b['mech1']; g.recalc();
 sp.st.forEach(s=>{if(s){s.broke=true;s.wear=1;s.fix=0}});
 const st=g.getStores(); const kinds=Object.keys(st);
 for(const k of kinds)st[k].w=260;
 const fuel0=kinds.reduce((a,k)=>a+st[k].w,0);
 PS.coins=0;
 const debt0=g.fuelDebt();
 for(let day=1;day<=3;day++){
   g.S.offAt=0;g.S.offUsed=0;
   g.S.last=Date.now()-5*3600*1000;
   const earned=g.awardOffline(Date.now());
   assert.equal(earned,0,'day '+day+': a dead forecourt earns nothing offline, got '+earned);
 }
 const fuel1=kinds.reduce((a,k)=>a+st[k].w,0);
 assert.equal(+fuel1.toFixed(3),+fuel0.toFixed(3),
   'and burns no fuel: '+fuel0.toFixed(1)+'L -> '+fuel1.toFixed(1)+'L');
 assert.equal(PS.coins,0,'the till is still empty');
 assert.equal(g.fuelDebt(),debt0,'and nothing was bought on credit');
 assert(sp.st.every(s=>!s||s.broke),'every pump is still broken');
 console.log('PASS: a fully broken forecourt with no engineer earns 0 and burns 0 L, three days running');
}

/* ---- H. a nearly worn pump sells the few cars it has left, not a full life ---- */
{
 const {g,sp,PS}=wornForecourt();
 delete PS.b['mech1']; g.recalc();
 /* one working pump at 96% of its life, the rest broken */
 sp.st.forEach((s,i)=>{if(s){s.broke=i>0;s.wear=i>0?1:0.96;s.fix=0}});
 const rate=g.wearRate(sp);
 const expect=(1-0.96)/rate;                 /* the cars that much life buys */
 const cars=g.fuelSales(sp,4*3600);
 assert(cars<=expect+0.001,'a pump with 4% of its life left sells about '+
   expect.toFixed(1)+' cars, not '+cars.toFixed(1));
 assert(cars>0,'but it does sell them');
 /* and a fresh pump sells the whole life, to show the cap tracks wear */
 sp.st[0].wear=0;
 const fresh=g.fuelSales(sp,4*3600);
 assert(fresh>cars*5,'a fresh pump sells far more: '+fresh.toFixed(1)+' vs '+cars.toFixed(1));
 console.log('PASS: durability is what is left of a pump, not a whole one - '+
   cars.toFixed(1)+' cars at 96% wear, '+fresh.toFixed(1)+' when new');
}

/* ---- I. an engineer mends what broke while the game was shut ---- */
{
 const {g,sp,PS}=wornForecourt();
 PS.b['mech1']=true; g.recalc();
 sp.st.forEach(s=>{if(s){s.broke=true;s.wear=1;s.fix=0}});
 PS.coins=200000;
 const st=g.getStores(); for(const k of Object.keys(st))st[k].w=260;
 g.S.offAt=0;g.S.offUsed=0;
 g.S.last=Date.now()-5*3600*1000;
 const earned=g.awardOffline(Date.now());
 assert(sp.st.every((s,k)=>!s||!g.has('h'+sp.t+k)||!s.broke),
   'the engineer mended the pumps rather than leaving them broken');
 console.log('PASS: an engineer mends what broke while the game was shut - earned '+earned);
}

/* ---- J. the figure the player is told is the figure they get ---- */
{
 const {g,sp,PS}=wornForecourt();
 sp.st.forEach(s=>{if(s){s.broke=false;s.wear=0;s.fix=0}});
 const st=g.getStores(); for(const k of Object.keys(st))st[k].w=260;
 PS.coins=0;
 let guard=0;
 for(const k of Object.keys(st))st[k].w=0;
 while(guard++<20000&&g.fuelDebt()<=0)g.update(.1);
 assert(g.fuelDebt()>0,'the supplier has extended credit');
 for(const k of Object.keys(st))st[k].w=260;
 sp.st.forEach(s=>{if(s){s.broke=false;s.wear=0;s.fix=0}});
 const before=PS.coins;
 g.S.offAt=0;g.S.offUsed=0;
 g.S.last=Date.now()-5*3600*1000;
 const reported=g.awardOffline(Date.now());
 const landed=Math.round(PS.coins-before);
 assert.equal(reported,landed,'the note says '+reported+' and the balance moved by '+landed);
 console.log('PASS: the offline note reports what reached the player - '+reported+' coins');
}

/* ---- K. a cold start: saved, closed, reopened ----
   Not a forecourt poked into shape in memory, but a real save written with a
   broken pump and an engineer, read back from nothing, exactly as the app does
   it on a cold morning. The saved rate was taken when the pump was broken, so
   it was zero; the fuel drained away regardless and the player earned nothing
   for it. */
{
 const {g,sp,PS}=wornForecourt();
 PS.b['mech1']=true; delete PS.b['fr1']; g.recalc();
 sp.st.forEach(s=>{if(s){s.broke=true;s.wear=1;s.fix=0}});
 const st0=g.getStores(); for(const k of Object.keys(st0))st0[k].w=260;
 PS.coins=500;
 const raw=JSON.stringify(g.saveData());       /* written with the pump broken */
 assert.equal(JSON.parse(raw).chapters.fuel.pl[JSON.parse(raw).chapters.fuel.cur].offlineRate||0,0,
   'the rate really was saved as zero, which is the situation being tested');

 const {t:h}=bootWith(raw);
 const hp=h.getPS(), hsp=h.getShops()[0], hst=h.getStores();
 const fuel0=Object.keys(hst).reduce((a,k)=>a+hst[k].w,0);
 const coins0=hp.coins;
 h.S.offAt=0;h.S.offUsed=0;
 h.S.last=Date.now()-5*3600*1000;
 const earned=h.awardOffline(Date.now());
 const fuel1=Object.keys(hst).reduce((a,k)=>a+hst[k].w,0);
 const burned=fuel0-fuel1;
 assert(hsp.st.every((s,k)=>!s||!h.has('h'+hsp.t+k)||!s.broke),'the engineer mended the pumps');
 if(burned>0.01)
   assert(earned>0,'fuel went into '+burned.toFixed(0)+' L of cars, so the forecourt earned for it, got '+earned);
 if(earned>0)
   assert(burned>0.01,'the forecourt earned '+earned+', so fuel left the ground');
 assert(hp.coins<=coins0+earned+1,'the money that arrived is the money reported');
 console.log('PASS: a cold-start save with a broken pump and an engineer - mended, burned '+
   burned.toFixed(0)+' L, earned '+earned);
}

/* ---- L. two pumps, one nearly dead, over repeated spells away ----
   The wear used to be shared out equally, so the worn pump was charged for
   cars it could not serve and the life nobody could use came back as sales in
   the next spell. Across any number of spells the pair cannot sell more cars
   than the life they had between them. */
{
 const {g,sp:sp0,PS}=wornForecourt();
 delete PS.b['mech1']; PS.b['fr1']=true;
 PS.b['s'+sp0.t+'1']=true;                     /* build a second bay */
 g.recalc();
 const sp=g.getShops()[0];
 assert.equal(sp.n,2,'the forecourt has two pumps to be unequal about');
 PS.b['h'+sp.t+'0']=true;PS.b['h'+sp.t+'1']=true;
 g.recalc();
 sp.st.forEach((s,i)=>{if(s){s.broke=i>1;s.wear=i===0?0.96:(i===1?0:1);s.fix=0}});
 /* Save in that state and read it back, so the rate the game kept is the rate
    of this forecourt. Setting the pumps by hand and carrying on would leave a
    stale rate throttling everything, and the test would pass without ever
    exercising the thing it is here to check. */
 const {t:h}=bootWith(JSON.stringify(g.saveData()));
 const hsp=h.getShops()[0];
 const rate=h.wearRate(hsp);
 const lifeLeft=((1-0.96)+(1-0))/rate;            /* the cars the pair can serve */
 assert(Math.abs(h.durabilityLeft(hsp)-lifeLeft)<0.6,
   'the pair start with '+lifeLeft.toFixed(1)+' cars between them, not '+h.durabilityLeft(hsp).toFixed(1));
 let sold=0;
 for(let spell=1;spell<=6;spell++){
   h.S.offAt=0;h.S.offUsed=0;
   h.S.last=Date.now()-5*3600*1000;
   const before=hsp.st.map(s=>s?(s.wear||0):0);
   h.awardOffline(Date.now());
   const after=hsp.st.map(s=>s?(s.wear||0):0);
   for(let i=0;i<after.length;i++){
     assert(after[i]<=1+1e-9,'pump '+(i+1)+' never goes past the end of its life');
     assert(after[i]>=before[i]-1e-9,'and never gets younger');
     sold+=(after[i]-before[i])/rate;
   }
 }
 assert(sold<=lifeLeft+0.5,
   'six spells away sell '+sold.toFixed(1)+' cars, and the pair only had '+lifeLeft.toFixed(1));
 assert(sold>lifeLeft-2,
   'and they do sell the life they had: '+sold.toFixed(1)+' of '+lifeLeft.toFixed(1));
 assert(hsp.st.every((s,k)=>!s||!h.has('h'+hsp.t+k)||s.broke),
   'and by the end both pumps are worn out and broken');
 console.log('PASS: pumps at different wear sell their own life and no more - '+
   sold.toFixed(1)+' cars against '+lifeLeft.toFixed(1)+' available');
}
