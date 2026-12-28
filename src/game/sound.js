/* ---------- sound ---------- */
let ac=null,musT=0,musI=0,noiseBuf=null;
function audioOn(){if(ac){if(ac.state==='suspended')ac.resume().catch(()=>{});return}
  try{ac=new (window.AudioContext||window.webkitAudioContext)();const n=ac.sampleRate*.4,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;noiseBuf=b;musT=ac.currentTime+.1}catch(e){ac=null}}
function note(f,t,d,v,type,f2){try{const o=ac.createOscillator(),g=ac.createGain();o.type=type||'triangle';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+d+.02)}catch(e){}}
function sfx(k){if(SIM||!S.snd||!ac)return;const t=ac.currentTime;
  if(k==='pick')note(520,t,.07,.035,'sine',820);
  else if(k==='drop')note(420,t,.08,.035,'sine',260);
  else if(k==='coin'){note(1320,t,.06,.025,'triangle');note(1760,t+.05,.09,.025,'triangle')}
  else if(k==='ding')note(990,t,.25,.03,'sine');
  else if(k==='buy'){[523,659,784,1047].forEach((f,i)=>note(f,t+i*.08,.18,.045,'triangle'))}
  else if(k==='bark'){note(330,t,.09,.05,'sawtooth',220);note(300,t+.12,.09,.05,'sawtooth',200)}
  else if(k==='whoosh'){try{const s=ac.createBufferSource(),g=ac.createGain(),f=ac.createBiquadFilter();s.buffer=noiseBuf;f.type='bandpass';f.frequency.setValueAtTime(500,t);f.frequency.exponentialRampToValueAtTime(2400,t+.35);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.05,t+.08);g.gain.exponentialRampToValueAtTime(.0001,t+.38);s.connect(f);f.connect(g);g.connect(ac.destination);s.start(t);s.stop(t+.4)}catch(e){}}}
const CH=[[261.63,329.63,392],[220,261.63,329.63],[174.61,220,261.63],[196,246.94,293.66]],PAT=[0,1,2,1,0,2,1,2];
function musicTick(){if(!ac||!S.mus||SIM)return;if(musT<ac.currentTime)musT=ac.currentTime+.05;
  while(musT<ac.currentTime+.3){const ch=CH[(musI>>3)&3],st=musI&7;note(ch[PAT[st]]*2,musT,.26,.014,'triangle');if(st===0||st===4)note(ch[0]/2,musT,.55,.028,'sine');if(st===6)note(ch[2]*4,musT,.2,.006,'sine');musT+=.3;musI++}}
function vib(ms){if(SIM)return;try{if(navigator.vibrate)navigator.vibrate(ms)}catch(e){}}

