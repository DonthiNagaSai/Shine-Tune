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
  {id:'fuel',    plazas:()=>[], soon:true},
  {id:'trade',   plazas:()=>[], soon:true},
  {id:'restore', plazas:()=>[], soon:true},
  {id:'park',    plazas:()=>[], soon:true},
  {id:'build',   plazas:()=>[], soon:true},
  {id:'race',    plazas:()=>[], soon:true},
  {id:'rent',    plazas:()=>[], soon:true}
];
const CH0='shine';
const CHAP=Object.fromEntries(CHAPTERS.map(c=>[c.id,c]));
const isChapter=id=>typeof id==='string'&&Object.prototype.hasOwnProperty.call(CHAP,id);
const chapterPlazas=id=>isChapter(id)?CHAP[id].plazas():[];
/* A chapter nobody has played yet. Called at runtime, never while this file is
   being read, so newPS being defined in the next module is fine. */
const newChapterState=id=>({cur:0,maxP:0,pl:chapterPlazas(id).map(newPS)});
