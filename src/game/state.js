/* ---------- state ---------- */
const newPS=()=>({coins:0,b:{},u:{},pp:{},rate:0,time:0,done:false,cashBank:{},served:0,mood:100,tips:0,offlineRate:0,padCosts:{}});
/* cur, maxP and pl belong to the chapter being played; chapters holds the
   other seven as they were last saved, untouched while they are not open. */
let S={cur:0,maxP:0,lang:'en',snd:true,mus:true,pl:PLAZAS.map(newPS),last:0,offAt:0,offUsed:0,seen:{},started:false,zoom:1,guide:true,map:true,outfit:0,decor:0,tut:false,chap:CH0,chapters:{}};
/* The plaza table of the chapter being played. Chapter 1's until another is
   opened, so every line that reads it keeps working unchanged. */
let PLZ=PLAZAS;
let PS=S.pl[0],PZ=PLAZAS[0],SEQ=[];
let shops=[],lau=null,depots=[],piles={},PD={},washers=[],staff=[],fx=[],parts=[],traffic=[],outs=[],OBS=[],UPG=[];
let tankers=[];   /* Fuel & Go: deliveries on their round. Empty until that chapter lands. */
const tank={w:20,dryT:0};
const player={x:4,y:12.6,stack:[],wt:0,still:0,moving:false},cam={x:4,y:12.6};
let POP={},shock=[],payFx=0,xferT=0,cashT=0,hintT=0,saveT=0,toastT=0,earnAcc=0,earnT=0,curAdvice={k:'h_idle'},sheet=null,hiddenPause=false,gameT=0;
let stockWarn=null,fixWarn=null,devWarn=0,objT=0;
/* Why a shop is standing idle, so the hint line can say so instead of leaving
   the player to work it out: waiting on water, or its used-towel bin is full
   and nothing can be put down. Stock already had its own warning. */
let waterWarn=null,binWarn=null;
let viewSnap=true,sceneDirty=true,viewOX=0,viewOY=0,baseZ=1;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

const lvl=id=>PS.u[id]||0,has=id=>!!PS.b[id];
const carryCap=()=>4+2*lvl('carry'),pSpeed=()=>4.3+.5*lvl('speed');
const sCap=h=>3+lvl('scarry')+(h?lvl('crewCap-'+h.id):0),sSpeed=h=>2.7+.5*lvl('sspeed')+(h?.id?.startsWith('ghost')?0:.45*lvl('crewSpeed-'+(h?.id||'')));
const loadCap=()=>2+lvl('Lload'),washTime=()=>5*Math.pow(.8,lvl('Lwspeed'));
const tankCap=()=>20+15*lvl('tank'),pumpRate=()=>.8+.7*lvl('pump');
