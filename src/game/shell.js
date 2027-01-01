let painted=false;
/* ---------- shell ---------- */
function resize(){const r=cv.getBoundingClientRect();if(r.width<=0||r.height<=0)return;DPR=Math.min(window.devicePixelRatio||1,DCAP);W=r.width;H=r.height;
  cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);
  baseZ=clamp(Math.max(.9,Math.min(1.9,Math.min(W,H*1.25)/430))*S.zoom,.58,2.45);
  viewSnap=true;sceneDirty=true}
let last=0,slow=0;
function frame(ts){
  /* The body opens on the splash's navy so the handover from the Android
     splash does not flash. Once a frame has been drawn the canvas covers the
     page, so hand the background back to the plaza's grass. */
  if(!painted){painted=true;try{document.body.classList.add('painted')}catch(e){}}
  /* last resort: if the page is visible but we still think it is hidden, a
     resume event went missing, so wake here rather than freeze for good */
  if(hiddenPause&&!document.hidden)wakeNow();
  const raw=(ts-last)/1000||0,dt=Math.min(.05,raw);last=ts;
  const run=S.started&&!sheet&&!hiddenPause;
  if(run){update(dt);musicTick();if(raw>.03&&raw<.5){slow+=Math.min(.08,raw);if(slow>3&&DCAP>1){DCAP=Math.max(1,DCAP-.5);slow=0;resize()}}else slow=Math.max(0,slow-raw*.5)}
  if(W>0&&H>0&&!hiddenPause&&(run||sceneDirty)){draw(dt);sceneDirty=false}requestAnimationFrame(frame)}

function openSheet(id){for(const k of ['panel','maps','menu'])$(k).hidden=k!==id;sheet=id;joy=null;for(const k in keys)keys[k]=false;
  if(id==='panel')renderPanel();if(id==='maps')renderMaps();if(id==='menu')renderMenu()}
function closeSheet(){for(const k of ['panel','maps','menu'])$(k).hidden=true;sheet=null;sceneDirty=true;last=performance.now()}
let privacyPrevious=null;
function openPrivacy(e){
  if(e)e.preventDefault();
  if(sheet==='privacy')return;
  privacyPrevious=sheet;
  if(S.started)$('menu').hidden=true;else $('start').hidden=true;
  $('privacy').hidden=false;sheet='privacy';joy=null;
  for(const k in keys)keys[k]=false;
  if($('privacyClose').focus)$('privacyClose').focus();
}
function closePrivacy(){
  $('privacy').hidden=true;sheet=privacyPrevious;privacyPrevious=null;
  if(S.started)$('menu').hidden=false;else $('start').hidden=false;
  const link=$(S.started?'menuPrivacy':'startPrivacy');if(link.focus)link.focus();
  sceneDirty=true;last=performance.now();
}
function back(){if(sheet==='privacy'){closePrivacy();return}if(!S.started)return;if(sheet)closeSheet();else openSheet('menu')}
/* Android hardware back, used by the native shell: close an open sheet, or pause.
   Returns false from the pause menu so the shell knows it may exit the app. */
window.ShineTuneBack=function(){if(sheet==='privacy'){closePrivacy();return true}if(!S.started)return false;
  if(sheet==='menu'){save();return false}
  if(sheet){closeSheet();return true}
  openSheet('menu');return true};
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
function crewUpgrades(){
  const u=[];
  for(const h of staff){if(h.type==='all')continue;const name=tr(h.type==='lr'?'runL':h.type==='tr'?'runT':'runS')+' '+h.id.slice(2);
    u.push({id:'crewSpeed-'+h.id,sec:'crew',n:3,base:120,r:2.6,name:name+' · '+tr('crewSpeed'),detail:()=>sSpeed(h).toFixed(1)+' → '+(sSpeed(h)+.45).toFixed(1)},
      {id:'crewCap-'+h.id,sec:'crew',n:3,base:140,r:2.7,name:name+' · '+tr('crewCap'),detail:()=>sCap(h)+' → '+(sCap(h)+1)})}
  if(lau&&has('cash'))u.push({id:'crewWork-cash',sec:'crew',n:3,base:100,r:2.8,name:tr('cnt')+' · '+tr('crewWork')});
  for(const sp of shops)if(sp.t!=='L')for(let k=0;k<sp.n;k++)if(has('h'+sp.t+k))u.push({id:'crewWork-h'+sp.t+k,sec:'crew',n:3,base:180,r:2.8,name:tr(sp.t)+' '+(k+1)+' · '+tr('crewWork')});
  return u;
}
function upgradeDetail(u,l){if(l>=u.n)return tr('max');if(u.detail)return u.detail();
  const pair=(a,b,s='')=>a+s+' → '+b+s;
  if(u.id.startsWith('crewWork'))return pair(100+15*l,115+15*l,'%');
  if(u.id==='carry')return pair(carryCap(),carryCap()+2);
  if(u.id==='speed')return pair(pSpeed().toFixed(1),(pSpeed()+.5).toFixed(1));
  if(u.id==='scarry')return pair(sCap(),sCap()+1);
  if(u.id==='sspeed')return pair(sSpeed().toFixed(1),(sSpeed()+.5).toFixed(1));
  if(u.id==='tank')return pair(tankCap(),tankCap()+15);
  if(u.id==='store'){const k=Object.keys(stores)[0]||'petrol';return pair(storeCapAt(k,l),storeCapAt(k,l+1),' L')}
  if(u.id==='flow')return pair(unloadRateAt(l).toFixed(0),unloadRateAt(l+1).toFixed(0),' L/s');
  if(u.id==='supply'){const k=Object.keys(stores)[0]||'petrol';return pair(fuelBuyAt(k,l).toFixed(2),fuelBuyAt(k,l+1).toFixed(2),' a litre')}
  if(u.id==='grid')return pair(gridCapAt(l)+' at '+gridRateAt(l).toFixed(1),gridCapAt(l+1)+' at '+gridRateAt(l+1).toFixed(1),'/s');
  if(u.id==='service')return pair(Math.round(1/(WEAR_PER_CAR*(1-.16*l))),Math.round(1/(WEAR_PER_CAR*(1-.16*(l+1)))),' cars');
  if(/train$/.test(u.id)){const sp=shops.find(s=>s.t===u.id[0]);if(sp)return pair((SHOPS[sp.t].t*Math.pow(.8,lvl(sp.t+'speed'))*Math.pow(.88,l)).toFixed(1),(SHOPS[sp.t].t*Math.pow(.8,lvl(sp.t+'speed'))*Math.pow(.88,l+1)).toFixed(1),'s')}
  if(u.id==='pump')return pair(pumpRate().toFixed(1),(pumpRate()+.7).toFixed(1),'/s');
  if(u.id==='Lload')return pair(loadCap(),loadCap()+1);
  if(u.id==='Lwspeed')return pair(washTime().toFixed(1),(washTime()*.8).toFixed(1),'s');
  const sp=shops.find(x=>x.t===u.sec);if(!sp)return '';
  if(u.id.endsWith('price'))return pair(fmt(price(sp)),fmt(Math.round(PZ.pm*SHOPS[sp.t].p*Math.pow(1.38,l+1))));
  return pair(svcTime(sp).toFixed(1),(svcTime(sp)*.8).toFixed(1),'s');
}
function renderPanel(){const rows=$('rows');rows.textContent='';let sec=null;
  /* Today's three objectives and the achievements, above the upgrades. They are
     claimed automatically, so this is a progress board rather than a shop. */
  if(!SIM&&Array.isArray(PS.obj)&&PS.obj.length){
    rows.appendChild(el('h3','',tr('daily')));
    for(const e of PS.obj){const row=el('div','row'),info=el('div','info');
      info.appendChild(el('div','name',objLabel(e)));
      info.appendChild(el('div','desc',Math.min(objProgress(e),e.t)+' / '+e.t));
      const b=el('div','pips');const got=Math.min(e.t,objProgress(e));
      for(let i=0;i<10;i++)b.appendChild(el('i',i<Math.round(10*got/e.t)?'on':''));
      info.appendChild(b);row.appendChild(info);
      const tag=el('button');tag.type='button';tag.disabled=true;
      tag.textContent=e.done?tr('max'):fmt(objReward(PS.objDay||0));row.appendChild(tag);
      rows.appendChild(row)}
    rows.appendChild(el('h3','',tr('ach')));
    for(const a of ACH){const row=el('div','row'),info=el('div','info');
      info.appendChild(el('div','name',tr('a_'+a.id)));
      const tag=el('button');tag.type='button';tag.disabled=true;
      tag.textContent=(PS.ach&&PS.ach[a.id])?tr('max'):'—';
      row.append(info,tag);rows.appendChild(row)}}
  for(const u of [...UPG,...crewUpgrades()]){if(u.sec!=='crew'&&!secOn(u.sec))continue;
    if(u.sec!==sec){sec=u.sec;rows.appendChild(el('h3','',['you','staff','water'].indexOf(sec)>=0?tr(sec):tr(sec)))}
    const l=lvl(u.id),cost=upCost(u),row=el('div','row'),info=el('div','info');
    const shopU=/^[A-Z]/.test(u.id);
    const nm=u.id==='Lload'?'u_load':u.id==='Lwspeed'?'u_wspeed':shopU?(u.id.indexOf('price')>0?'u_tprice':'u_tspeed'):'u_'+u.id;
    info.appendChild(el('div','name',u.name||tr(nm)));info.appendChild(el('div','desc',upgradeDetail(u,l)));
    const pips=el('div','pips');for(let i=0;i<u.n;i++)pips.appendChild(el('i',i<l?'on':''));info.appendChild(pips);
    const b=el('button');b.type='button';b.id='up-'+u.id;
    if(l>=u.n){b.textContent=tr('max');b.disabled=true}
    else{b.appendChild(el('span','coin'));b.appendChild(document.createTextNode(' '+fmt(cost)));b.disabled=PS.coins<cost;
      b.addEventListener('click',()=>{if(PS.coins<cost)return;PS.coins-=cost;PS.u[u.id]=l+1;recalc();setMoney();sfx('buy');vib(15);save();renderPanel()})}
    row.append(info,b);rows.appendChild(row)}}
const plazaPct=i=>{const st=S.pl[i];if(!st||!st.seqN)return null;
  return Math.max(0,Math.min(100,Math.round(100*Object.keys(st.b||{}).length/st.seqN)))};
function renderMaps(){const rows=$('mrows');rows.textContent='';
  /* The chapters, above the plazas of whichever one is open. A chapter that
     has nothing built yet is listed as coming, so the map shows where the
     game is going without pretending the rest is ready. */
  if(CHAPTERS.some(c=>c.id!==S.chap&&chapterPlazas(c.id).length)){
    for(const c of CHAPTERS){
      const built=chapterPlazas(c.id).length;
      /* a chapter with nothing built yet is still worth naming: the map is
         where a player sees the game is going somewhere */
      if(!built&&c.id!=='trade'&&c.id!==CH0)continue;
      const row=el('div','row'),info=el('div','info');
      info.appendChild(el('div','name',tr('ch_'+c.id)));
      const soon=!chapterPlazas(c.id).length;
      info.appendChild(el('div','desc',soon?tr('chSoon'):chapterDone(c.id)?tr('complete'):chapterOpen(c.id)?tr('chOpen'):tr('chShut')));
      const b=el('button');b.type='button';b.id='chap-'+c.id;
      if(soon){b.textContent=tr('soon');b.disabled=true}
      else if(c.id===S.chap){b.textContent=tr('here');b.disabled=true}
      else if(!chapterOpen(c.id)){b.textContent=tr('locked');b.disabled=true}
      else{b.textContent=tr('go');b.addEventListener('click',()=>{enterChapter(c.id);closeSheet();curAdvice=advice()})}
      row.append(info,b);rows.appendChild(row)}
  }
  PLZ.forEach((p,i)=>{const row=el('div','row'),info=el('div','info');info.appendChild(el('div','name',(i+1)+'. '+tr(p.nm||('p'+i))));
    info.appendChild(el('div','desc',p.shops.map(s=>tr(s)).join(' · ')));
    /* A plaza opens when the one before it is finished, and progress is how much
       of its build-out has been bought. A plaza never visited has no denominator
       yet, so it shows what unlocks it rather than a figure. */
    const st=S.pl[i],pct=plazaPct(i);
    info.appendChild(el('div','desc',
      st.done?tr('complete'):
      i>S.maxP?tr('unlockReq',i):
      pct===null?'':tr('pctBuilt',pct)));
    const b=el('button');b.type='button';b.id='plz-'+i;
    if(i===S.cur){b.textContent=tr('here');b.disabled=true}else if(i>S.maxP){b.textContent=tr('locked');b.disabled=true}
    else{b.textContent=tr('go');b.addEventListener('click',()=>{save();enterPlaza(i);save();closeSheet();curAdvice=advice()})}
    row.append(info,b);rows.appendChild(row)})}
let resetArmed=false;
function renderMenu(){$('replayBtn').textContent=tr(S.tut?'on':'off');$('sndBtn').textContent=tr(S.snd?'on':'off');$('musBtn').textContent=tr(S.mus?'on':'off');$('guideBtn').textContent=tr(S.guide?'on':'off');$('miniBtn').textContent=tr(S.map?'on':'off');$('outfitSel').value=S.outfit;$('decorSel').value=S.decor;resetArmed=false;$('resetBtn').textContent=tr('restart')}
function fillLang(sel){sel.textContent='';for(const l of LANGS){const o=el('option','',l[1]);o.value=l[0];sel.appendChild(o)}sel.value=S.lang}
function applyLang(){sceneDirty=true;document.documentElement.lang=S.lang;$('wrap').dir=S.lang==='ar'?'rtl':'ltr';
  $('upTxt').textContent=tr('upg');$('mapBtn').textContent=tr('plz');$('menuBtn').textContent=tr('menu');
  $('sTag').textContent=tr('tag');$('sChaps').textContent=tr('chaps');$('sHow').textContent=tr('how');$('sLang').textContent=tr('lang');
  $('goBtn').textContent=tr(S.pl.some(p=>p.coins>0||Object.keys(p.b).length)?'back':'open');
  $('pTitle').textContent=tr('upg');$('closeBtn').textContent=tr('back');$('mTitle').textContent=tr('plz');$('mClose').textContent=tr('back');
  $('mnTitle').textContent=tr('paused');$('lSnd').textContent=tr('snd');$('lMus').textContent=tr('mus');$('lLang').textContent=tr('lang');$('resumeBtn').textContent=tr('resume');
  for(const id of ['startPrivacy','menuPrivacy','privacyTitle'])$(id).textContent=tr('privacy');
  $('privacyFrame').setAttribute('title',tr('privacy'));$('privacyClose').textContent=tr('privacyClose');
  $('langSel').value=$('langSel2').value=S.lang;SEQ=buildSeq();
  const labels={lGuide:'guide',lMini:'mapLabel',lReplay:'replay',lOutfit:'outfit',lDecor:'decor'};
  for(const [id,k] of Object.entries(labels))$(id).textContent=tr(k);
  for(const [id,prefix] of [['outfitSel','look'],['decorSel','dec']])Array.from($(id).options).forEach((o,i)=>o.textContent=tr(prefix+i));
  $('zoomIn').setAttribute('aria-label',tr('zoomIn'));$('zoomOut').setAttribute('aria-label',tr('zoomOut'));$('miniMap').setAttribute('aria-label',tr('mapLabel'));renderMenu();
  if(sheet==='panel')renderPanel();if(sheet==='maps')renderMaps();if(sheet==='menu')renderMenu();
  curAdvice=advice();$('hint').textContent=tr(curAdvice.k,curAdvice.a);
  /* The HUD and the menu's own toggles were left in the old language: the game is
     paused while a sheet is open, so nothing redrew them, and the language picker
     sits inside that very menu. updHud() also carries the day, the event banner
     and the tutorial step. */
  if(S.started)updHud()}
function setLang(l){S.lang=l;applyLang();save()}

function start(data){
  /* A live reload hands its own state across; anything else comes off disk and
     through the migration chain first. Both end up in the same shape. */
  const handed=(data&&(data.pl||data.chapters))?migrate(data):null;
  const sv=handed||loadLocal();
  if(!readSave(sv)){const nl=(navigator.language||'en').slice(0,2).toLowerCase();if(T[nl])S.lang=nl}
  fillLang($('langSel'));fillLang($('langSel2'));
  enterPlaza(S.cur);resize();applyLang();const earned=awardOffline();if(earned>0){$('offlineNote').textContent=tr('offNote',fmt(earned));$('offlineNote').hidden=false}updHud();requestAnimationFrame(frame)}
function go(){if(S.started)return;S.started=true;$('start').hidden=true;audioOn();last=performance.now();save()}

window.addEventListener('resize',resize);
if(window.ResizeObserver)new ResizeObserver(resize).observe(cv);
$('goBtn').addEventListener('click',go);
$('startPrivacy').addEventListener('click',openPrivacy);
$('menuPrivacy').addEventListener('click',openPrivacy);
$('privacyClose').addEventListener('click',closePrivacy);
$('upBtn').addEventListener('click',()=>{if(S.started)openSheet('panel')});
$('mapBtn').addEventListener('click',()=>{if(S.started)openSheet('maps')});
$('menuBtn').addEventListener('click',()=>{if(S.started)openSheet('menu')});
$('closeBtn').addEventListener('click',closeSheet);$('mClose').addEventListener('click',closeSheet);
$('resumeBtn').addEventListener('click',closeSheet);
function changeZoom(f){if(!S.started||sheet)return;S.zoom=Math.round(Math.max(.65,Math.min(1.45,S.zoom+f))*100)/100;resize();save();updHud()}
$('zoomIn').addEventListener('click',()=>changeZoom(.15));$('zoomOut').addEventListener('click',()=>changeZoom(-.15));
$('guideBtn').addEventListener('click',()=>{S.guide=!S.guide;renderMenu();save()});
$('replayBtn').addEventListener('click',()=>{S.tut=!S.tut;curAdvice=advice();renderMenu();save()});
$('miniBtn').addEventListener('click',()=>{S.map=!S.map;renderMenu();updHud();save()});
$('outfitSel').addEventListener('change',e=>{S.outfit=+e.target.value;save()});
$('decorSel').addEventListener('change',e=>{S.decor=+e.target.value;save()});
$('sndBtn').addEventListener('click',()=>{S.snd=!S.snd;audioOn();renderMenu();save()});
$('musBtn').addEventListener('click',()=>{S.mus=!S.mus;audioOn();renderMenu();save()});
$('langSel').addEventListener('change',e=>setLang(e.target.value));$('langSel2').addEventListener('change',e=>setLang(e.target.value));
$('resetBtn').addEventListener('click',()=>{if(!resetArmed){resetArmed=true;$('resetBtn').textContent=tr('restart2');return}
  S.pl[S.cur]=newPS();enterPlaza(S.cur);save();closeSheet();curAdvice=advice()});
window.addEventListener('keydown',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;
  if(sheet==='privacy'){if(k==='Escape')closePrivacy();return}
  if(!S.started){if(k==='Enter'&&e.target.tagName!=='A'&&e.target.tagName!=='SELECT')go();return}
  if(k==='Escape'){back();return}
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','a','d','w','s'].indexOf(k)>=0&&e.target.tagName!=='SELECT'){keys[k]=true;if(k.indexOf('Arrow')===0)e.preventDefault()}});
window.addEventListener('keyup',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;keys[k]=false});
window.addEventListener('blur',()=>{for(const k in keys)keys[k]=false;joy=null});
document.addEventListener('backbutton',e=>{e.preventDefault();back()});
/* Going away and coming back.
   The pause flag used to be cleared only by the 'visible' half of
   visibilitychange. Android does not always deliver that event when it brings a
   stopped WebView back, and a flag left set stops both the update and the draw
   for good: the game keeps running its frame loop but shows a frozen picture
   and answers nothing, which reads as "the app won't open". Waking is now
   idempotent, every signal a platform might send is listened for, and frame()
   checks document.hidden itself so a missed event repairs on the next frame. */
function sleepNow(){if(hiddenPause)return;hiddenPause=true;joy=null;for(const k in keys)keys[k]=false;
  if(S.started)save();if(ac)ac.suspend().catch(()=>{})}
function wakeNow(){if(!hiddenPause)return;hiddenPause=false;last=performance.now();sceneDirty=true;
  if(S.started){const earned=awardOffline();if(earned)toast(tr('offNote',fmt(earned)));save()}
  if(ac&&S.started)ac.resume().catch(()=>{})}
document.addEventListener('visibilitychange',()=>{if(document.hidden)sleepNow();else wakeNow()});
for(const ev of ['focus','pageshow'])window.addEventListener(ev,()=>{if(!document.hidden)wakeNow()});
/* Capacitor's own lifecycle events, for the case where the web ones go missing */
document.addEventListener('resume',()=>wakeNow());
document.addEventListener('pause',()=>sleepNow());
window.addEventListener('pagehide',()=>{if(S.started)save()});
/* The first finger down owns the stick until it lifts. A second touch used to
   take it over, and lifting that one dropped the stick entirely, so the finger
   still pressed was ignored until it was released and pressed again. */
cv.addEventListener('pointerdown',e=>{if(!S.started||sheet)return;audioOn();
  if(joy)return;const r=cv.getBoundingClientRect();
  joy={id:e.pointerId,ox:e.clientX-r.left,oy:e.clientY-r.top,x:e.clientX-r.left,y:e.clientY-r.top};
  try{cv.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault()});
cv.addEventListener('pointermove',e=>{if(joy&&e.pointerId===joy.id){const r=cv.getBoundingClientRect();joy.x=e.clientX-r.left;joy.y=e.clientY-r.top}});
/* A release can arrive without the id we are holding, or never arrive at all:
   a system gesture, a cancel that does not match, a capture that was refused.
   The stick used to stay held and the player kept running, so treat any release
   as ours once no pointer is left down on the canvas. */
const endJoy=e=>{if(!joy)return;
  if(e.pointerId===joy.id||!cvHasPointer(joy.id))joy=null};
function cvHasPointer(id){try{return cv.hasPointerCapture(id)}catch(_){return false}}
cv.addEventListener('pointerup',endJoy);cv.addEventListener('pointercancel',endJoy);
cv.addEventListener('lostpointercapture',e=>{if(joy&&e.pointerId===joy.id)joy=null});
cv.addEventListener('contextmenu',e=>e.preventDefault());

window.__paceSim=function(pi,gamma,maxH,m){SIM=true;S.pl[pi]=newPS();if(gamma)PLZ[pi].g=gamma;if(m)PLZ[pi].m=m;
  enterPlaza(pi);simLog=[];const max=(maxH||14)*3600;
  while(PS.time<max&&!PS.done)update(.1);
  const out={hours:PS.time/3600,done:PS.done,n:simLog.length,log:simLog,rate:PS.rate};SIM=false;simLog=null;return out};

const hot=window.claude&&window.claude.hot;
try{if(hot&&hot.snapshot)hot.snapshot(()=>saveData())}catch(e){}
if(hot&&hot.ready)hot.ready(start);else start((hot&&hot.data)||{});
})();
</script>
