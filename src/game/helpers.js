/* ---------- helpers ---------- */
function toast(msg){if(SIM)return;const t=$('toast');t.textContent=msg;t.hidden=false;toastT=3.6}
function setMoney(pop){if(SIM)return;$('money').textContent=fmt(PS.coins);if(pop!==false){const c=$('cash');c.classList.remove('pop');void c.offsetWidth;c.classList.add('pop')}}
function fly(kind,ax,ay,az,bx,by,bz,hi){if(!SIM&&fx.length<110)fx.push({k:kind,a:[ax,ay,az],b:[bx,by,bz],t:0,hi:hi||.7})}
function popOn(k){if(!SIM)POP[k]=gameT}
function popS(k){const t=POP[k];if(t===undefined)return 0;const e=(gameT-t)/.5;if(e>=1||e<0){delete POP[k];return 0}
  return .28+.72*(1-Math.pow(1-e,3))+.24*Math.sin(e*3.1416)}
function shockAt(x,y){if(!SIM)shock.push({x:x,y:y,t:0})}
function burst(x,y,n,cols){if(SIM||REDUCED)return;for(let i=0;i<n;i++)parts.push({x,y,z:.4,vx:rnd(-2,2),vy:rnd(-2,2),vz:rnd(3,6),life:rnd(.6,1.1),c:pick(cols),g:9})}
const dayIndex=()=>Math.floor(PS.time/180);
