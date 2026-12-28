/* ---------- chapters ----------
   Motor City Empire is planned as eight businesses, each with its own plazas,
   its own money and its own progress. Only the first is built. The other seven
   are declared here anyway, so the save format carries them from the start: a
   player who has progress in one chapter keeps it untouched while another is
   added, and a save written today still reads once chapter six exists.

   A chapter's state lives under its own id and is never mixed with another's.
   The chapter being played is held in the ordinary globals the game already
   uses - S.cur, S.maxP, S.pl - so none of the gameplay code needs to know that
   chapters exist. Saving folds those globals back under the active id; loading
   lifts them out again. Inactive chapters ride along as untouched blobs. */
const CHAPTERS=[
  {id:'shine',   plazas:()=>PLAZAS},
  {id:'fuel',    plazas:()=>FUEL_PLAZAS},
  {id:'trade',   plazas:()=>[], soon:true},
  {id:'restore', plazas:()=>[], soon:true},
  {id:'park',    plazas:()=>[], soon:true},
  {id:'build',   plazas:()=>[], soon:true},
  {id:'race',    plazas:()=>[], soon:true},
  {id:'rent',    plazas:()=>[], soon:true}
];
/* Testing only. The source says false and build.py only writes true when it is
   asked for one, so the flag cannot reach a release build by being forgotten:
   it has to be switched on deliberately, and a test fails if the committed
   page ever carries it. */
const DEV_UNLOCK=false;/*DEVFLAG*/
const CH0='shine';
const CHAP=Object.fromEntries(CHAPTERS.map(c=>[c.id,c]));
const isChapter=id=>typeof id==='string'&&Object.prototype.hasOwnProperty.call(CHAP,id);
const chapterPlazas=id=>isChapter(id)?CHAP[id].plazas():[];
/* A chapter nobody has played yet. Called at runtime, never while this file is
   being read, so newPS being defined in the next module is fine. */
const newChapterState=id=>({cur:0,maxP:0,pl:chapterPlazas(id).map(newPS)});

/* ---- moving between chapters ----
   A chapter is left exactly as it stood: its plazas, its money and the plaza
   that was open are folded back under its own id, and lifted out again on the
   way back. Nothing is shared between them, so no amount of Shine & Tune money
   can buy a pump, which is the point of keeping the books apart. */
function chapterDone(id){
  const st=(id===S.chap)?{pl:S.pl}:S.chapters[id];
  const pl=(st&&Array.isArray(st.pl))?st.pl:[];
  const want=chapterPlazas(id).length;
  return want>0&&pl.length>=want&&pl.slice(0,want).every(p=>p&&p.done);
}
/* Fuel & Go opens once Shine & Tune is finished. A chapter with no plazas
   built yet stays shut whatever anyone has done. */
function chapterOpen(id){
  if(!isChapter(id))return false;
  if(!chapterPlazas(id).length)return false;
  if(id===CH0)return true;
  if(DEV_UNLOCK)return true;   /* a tester opens any built chapter at once */
  return chapterDone(CH0);
}
function stashChapter(){
  if(!SIM&&shops.length){
    PS.cashBank=Object.fromEntries(shops.map(sp=>[sp.t,sp.cash]));
    PS.offlineRate=autonomousRate();PS.live=liveState();
  }
  S.chapters[S.chap]={cur:S.cur,maxP:S.maxP,pl:S.pl};
}
function enterChapter(id){
  if(!isChapter(id)||!chapterOpen(id))return false;
  if(id===S.chap)return true;
  stashChapter();
  const was=S.chapters[id];
  const st=(was&&Array.isArray(was.pl)&&was.pl.length)?was:newChapterState(id);
  delete S.chapters[id];
  S.chap=id;PLZ=chapterPlazas(id);
  const n=PLZ.length;
  S.pl=PLZ.map((_,i)=>Object.assign(newPS(),(st.pl&&st.pl[i])||{}));
  S.maxP=Math.max(0,Math.min(n-1,+st.maxP||0));
  S.cur=Math.max(0,Math.min(n-1,+st.cur||0));
  enterPlaza(S.cur);
  if(!SIM){save();updHud()}
  return true;
}
