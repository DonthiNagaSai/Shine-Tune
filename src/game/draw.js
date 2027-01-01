/* ---------- drawing ---------- */
const P=(x,y,z)=>[ox+(x-y)*TW/2,oy+(x+y)*TH/2-(z||0)*HZ];
/* Camera is presentation-only: the player and every interaction keep world coordinates.
   On the first lot, fit the complete waiting line and current work area, rather than
   centering on the player's feet. Fade back to normal tracking as the player explores. */
function cameraTarget(){
  const portrait=H>W,top=portrait?Math.min(136,H*.19):Math.min(104,H*.22),
    bottom=H-(portrait?Math.min(156,H*.20):Math.min(103,H*.20));
  const u=cam.x-cam.y,v=cam.x+cam.y,px=player.x-player.y,py=player.x+player.y;
  const points=[[px,py]],add=(x,y,z=0)=>points.push([x-y,x+y-z*31/15]);
  let focus=0;
  if(lau){
    focus=clamp(1-(D(player.x,player.y,2,10.5)-3.8)/4,0,1);
    if(focus>0){
      for(let i=0;i<5;i++){const q=lqSlot(i);add(q[0],q[1],1.7)}
      add(LCOUNT[0],LCOUNT[1],.8);add(LSERVE[0],LSERVE[1]);add(LHAMP[0],LHAMP[1],.9);
      add(LWX(Math.min(lau.n-1,1)),7.6,1.35);add(LCASH[0],LCASH[1]);add(LCREW[0],LCREW[1]);
    }
  }
  if(!focus){
    // Nearby occupied stations or queued walk-in customers guide framing on other plazas.
    const near=shops.filter(sp=>sp.n&&D(player.x,player.y,sp.bx,sp.by)<5).sort((a,b)=>D(player.x,player.y,a.bx,a.by)-D(player.x,player.y,b.bx,b.by))[0];
    if(near&&near.t!=='L'){
      add(near.bx,near.by,1.5);
      for(const c of near.q)if(c.arr&&D(player.x,player.y,c.x,c.y)<6)add(c.x,c.y,c.car?.9:1.65);
      for(const st of near.st)if(st.c?.arr&&D(player.x,player.y,st.c.x,st.c.y)<6)add(st.c.x,st.c.y,st.c.car?.9:1.65);
      focus=.65;
    }
  }
  const us=points.map(p=>p[0]),vs=points.map(p=>p[1]),minU=Math.min(...us),maxU=Math.max(...us),minV=Math.min(...vs),maxV=Math.max(...vs);
  const pad=portrait?25:34,fit=Math.min((W-2*pad)/Math.max(1,(maxU-minU)*30),(bottom-top-32)/Math.max(1,(maxV-minV)*15));
  // Zoom controls still set the player's preferred scale; default framing avoids
  // sacrificing customer visibility on narrow devices.
  const autoScale=clamp(Math.min(baseZ,fit*Math.max(1,S.zoom)),.58,2.45),scale=baseZ+(autoScale-baseZ)*focus;
  const cx=u+((minU+maxU)*.5-u)*focus,cy=v+((minV+maxV)*.5-v)*focus;
  const anchorY=portrait?clamp(H*.61,top+35,bottom-20):clamp(H*.56,top+25,bottom-18);
  const groupY=(top+bottom)*.5+Math.min(45,H*.055);
  let x=W*.5-cx*30*scale,y=anchorY*(1-focus)+groupY*focus-cy*15*scale;
  // Keep the controlled character clear of HUD edges even during partial focus.
  x=clamp(x,25-px*30*scale,W-25-px*30*scale);
  y=clamp(y,top+35-py*15*scale,bottom-18-py*15*scale);
  return {scale,x,y,top,bottom};
}
function updateCamera(dt){
  const t=cameraTarget(),a=viewSnap||REDUCED?1:1-Math.exp(-9*Math.max(.016,dt||.033));
  // Ease scale and the screen offset relative to the player, not the camera's world position.
  const u=cam.x-cam.y,v=cam.x+cam.y,dx=t.x+u*30*t.scale,dy=t.y+v*15*t.scale;
  Z+=(t.scale-Z)*a;viewOX+=(dx-viewOX)*a;viewOY+=(dy-viewOY)*a;viewSnap=false;
  TW=60*Z;TH=30*Z;HZ=31*Z;ox=viewOX-u*TW/2;oy=viewOY-v*TH/2;
  return t;
}
function inView(x,y,z=0,r=65*Z){const p=P(x,y,z);return p[0]>-r&&p[0]<W+r&&p[1]>-r&&p[1]<H+r}
function poly(pts,fill,stroke,lw){ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.closePath();
  if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw||1;ctx.stroke()}}
function rect(x0,y0,x1,y1,fill,stroke,lw){
  const xMin=ox+(x0-y1)*TW/2,xMax=ox+(x1-y0)*TW/2,yMin=oy+(x0+y0)*TH/2,yMax=oy+(x1+y1)*TH/2;
  if(xMax< -3||xMin>W+3||yMax< -3||yMin>H+3)return;
  poly([P(x0,y0),P(x1,y0),P(x1,y1),P(x0,y1)],fill,stroke,lw)}
let BSC=1,BPX=0,BPY=0;
function popSet(k,x,y){const e=popS(k);if(e){BSC=e;BPX=x;BPY=y;return true}return false}
function popEnd(){BSC=1}
function box(cx,cy,w,d,h,z,col){if(BSC!==1){cx=BPX+(cx-BPX)*BSC;cy=BPY+(cy-BPY)*BSC;w*=BSC;d*=BSC;h*=BSC;z*=BSC}
  const x0=cx-w/2,x1=cx+w/2,y0=cy-d/2,y1=cy+d/2,z1=z+h;
  if(ox+(x1-y0)*TW/2< -4||ox+(x0-y1)*TW/2>W+4||oy+(x1+y1)*TH/2-z*HZ< -4||oy+(x0+y0)*TH/2-z1*HZ>H+4)return;
  const l=sh(col,.7),r=sh(col,.85);
  poly([P(x0,y1,z1),P(x1,y1,z1),P(x1,y1,z),P(x0,y1,z)],l,l,.6);
  poly([P(x1,y0,z1),P(x1,y1,z1),P(x1,y1,z),P(x1,y0,z)],r,r,.6);
  poly([P(x0,y0,z1),P(x1,y0,z1),P(x1,y1,z1),P(x0,y1,z1)],col,col,.6)}
function ell(x,y,z,r,fill,stroke,lw){const p=P(x,y,z);ctx.beginPath();ctx.ellipse(p[0],p[1],r*TW*.707,r*TH*.707,0,0,6.2832);
  if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw||2;ctx.stroke()}}
function checker(x0,y0,x1,y1,c1,c2){rect(x0,y0,x1,y1,c1);for(let x=Math.floor(x0);x<x1;x++)for(let y=Math.floor(y0);y<y1;y++)
  if((x+y)&1)rect(Math.max(x,x0),Math.max(y,y0),Math.min(x+1,x1),Math.min(y+1,y1),c2)}
let lblRects=[],worldLabels=[],workLabels=[];
function lblBox(txt,px,coin){ctx.font='800 '+px+'px '+FONT;const cw=coin?px*1.05:0;
  return{w:ctx.measureText(txt).width+px*1.1+cw,h:px*1.55,cw:cw,px:px}}
function reserveLabel(sx,sy,m){
  const mx=Math.min(m.w/2+5,W/2),my=m.h/2+5,x=clamp(sx,mx,W-mx);
  const top=H>W?Math.min(136,H*.19):Math.min(104,H*.22),bottom=H-(H>W?Math.min(156,H*.2):Math.min(103,H*.2));
  const lo=Math.min(top+my,H/2),hi=Math.max(bottom-my,H/2),y0=clamp(sy,lo,hi);
  const hits=(x,y)=>lblRects.some(r=>Math.abs(r.x-x)<(r.w+m.w)/2+3&&Math.abs(r.y-y)<(r.h+m.h)/2+3);
  for(let i=0;i<18;i++){
    const d=i===0?0:Math.ceil(i/2)*(m.h+5)*(i%2?-1:1),y=clamp(y0+d,lo,hi);
    if(!hits(x,y)){lblRects.push({x,y,w:m.w,h:m.h});return [x,y]}
  }
  return null; // avoid overlapping labels if the view is genuinely crowded.
}
function leader(a,b,col='rgba(38,62,60,.72)'){
  if(Math.hypot(a[0]-b[0],a[1]-b[1])<17)return;
  ctx.strokeStyle=col;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
}
function drawLbl(sx,sy,txt,bg,fg,m){ctx.font='800 '+m.px+'px '+FONT;ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle=bg;ctx.beginPath();
  if(ctx.roundRect)ctx.roundRect(sx-m.w/2,sy-m.h/2,m.w,m.h,m.h/2.6);else ctx.rect(sx-m.w/2,sy-m.h/2,m.w,m.h);ctx.fill();
  ctx.fillStyle=fg;ctx.fillText(txt,sx-m.cw/2,sy+m.px*.08);
  if(m.cw){ctx.beginPath();ctx.arc(sx+m.w/2-m.px*.95,sy,m.px*.42,0,6.2832);ctx.fillStyle='#ffc93c';ctx.fill();ctx.strokeStyle='#d99a17';ctx.lineWidth=m.px*.1;ctx.stroke()}}
function label(x,y,z,txt,bg,fg,size,coin){
  if(!inView(x,y,z,16*Z))return;
  worldLabels.push({p:P(x,y,z),txt,bg,fg,size,coin});
}
function drawWorldLabels(){
  for(const l of worldLabels){const m=lblBox(l.txt,Math.max(10,(l.size||13)*Z),l.coin),p=reserveLabel(l.p[0],l.p[1],m);
    if(p){leader(l.p,p);drawLbl(p[0],p[1],l.txt,l.bg,l.fg,m)}}
}
function drawWorkLabels(){
  for(const l of workLabels.sort((a,b)=>Number(b.on)-Number(a.on)||D(player.x,player.y,a.x,a.y)-D(player.x,player.y,b.x,b.y))){
    const a=P(l.x,l.y,.05);if(!inView(l.x,l.y,0,16*Z))continue;
    const m=lblBox(l.txt,Math.max(11,12*Z)),p=reserveLabel(a[0],a[1]+m.h*.85,m);
    if(p){leader(a,p);drawLbl(p[0],p[1],l.txt,l.on?'#ffcf66':'#244d49',l.on?'#23383e':'#ffffff',m)}
  }
}
function wrap2(txt,px,maxW){ctx.font='800 '+px+'px '+FONT;
  if(ctx.measureText(txt).width<=maxW)return[txt];
  const w=txt.split(' ');if(w.length<2)return[txt];
  let best=1,bd=1e9;
  for(let i=1;i<w.length;i++){const a=w.slice(0,i).join(' '),b=w.slice(i).join(' '),
    d=Math.abs(ctx.measureText(a).width-ctx.measureText(b).width);if(d<bd){bd=d;best=i}}
  return[w.slice(0,best).join(' '),w.slice(best).join(' ')]}
function padFloor(p){if(!inView(p.x,p.y,0,25*Z))return;const pt=P(p.x,p.y,.06),txt=padLabel(p),cost=fmt(Math.max(0,p.cost-(PS.pp[p.id]||0)));
  const px=Math.max(9,10.2*Z),maxW=1.84*TW/2*.98;
  const lines=wrap2(txt,px,maxW);
  let w=0;ctx.font='800 '+px+'px '+FONT;
  for(const ln of lines)w=Math.max(w,ctx.measureText(ln).width);
  const cpx=px*1.08;ctx.font='800 '+cpx+'px '+FONT;
  const cw=ctx.measureText(cost).width,r=cpx*.44,tot=cw+cpx*.3+r*2;
  const lh=px*1.2,bw=Math.max(w,tot)+px*1.0,bh=lines.length*lh+cpx*1.35;
  const origin=pt.slice();
  if(D(player.x,player.y,p.x,p.y)<1.15)pt[1]+=bh*.75;
  const py=P(player.x,player.y,.75);if(Math.abs(pt[0]-py[0])<bw/2+12*Z&&Math.abs(pt[1]-py[1])<bh/2+22*Z)pt[1]=py[1]+bh/2+24*Z;
  const pos=reserveLabel(pt[0],pt[1],{w:bw,h:bh});if(!pos)return;
  leader(origin,pos);pt[0]=pos[0];pt[1]=pos[1];
  ctx.fillStyle=PS.coins>=p.cost-(PS.pp[p.id]||0)?'rgba(246,255,239,.98)':'rgba(249,252,249,.88)';ctx.beginPath();
  if(ctx.roundRect)ctx.roundRect(pt[0]-bw/2,pt[1]-bh/2,bw,bh,px*.62);else ctx.rect(pt[0]-bw/2,pt[1]-bh/2,bw,bh);
  ctx.fill();ctx.strokeStyle='#2f9f6f';ctx.lineWidth=1.8*Z;ctx.stroke();
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#17412f';ctx.font='800 '+px+'px '+FONT;
  lines.forEach((ln,i)=>ctx.fillText(ln,pt[0],pt[1]-bh/2+lh*(i+.55)));
  ctx.font='800 '+cpx+'px '+FONT;const cy=pt[1]+bh/2-cpx*.72;
  ctx.fillText(cost,pt[0]-tot/2+cw/2,cy);
  ctx.beginPath();ctx.arc(pt[0]+tot/2-r,cy,r,0,6.2832);ctx.fillStyle='#ffc93c';ctx.fill();
  ctx.strokeStyle='#b9801a';ctx.lineWidth=r*.32;ctx.stroke()}
function ring(x,y,z,f,col){const p=P(x,y,z),r=13*Z;ctx.beginPath();ctx.arc(p[0],p[1],r,0,6.2832);ctx.fillStyle='rgba(42,39,64,.85)';ctx.fill();
  ctx.beginPath();ctx.arc(p[0],p[1],r*.68,-1.5708,-1.5708+6.2832*Math.max(0,Math.min(1,f)));ctx.strokeStyle=col;ctx.lineWidth=5*Z;ctx.lineCap='round';ctx.stroke();ctx.lineCap='butt'}
function drawPile(arr,x,y,z){const n=Math.min(arr.length,48);for(let i=0;i<n;i++){const c=i%4;box(x+(c%2?.25:-.25),y+(c<2?-.25:.25),.46,.46,.16,z+((i/4)|0)*.18,K[arr[i]].c)}}
function drawStack(arr,x,y,z){for(let i=0;i<arr.length;i++)box(x,y,.48,.48,.16,z+i*.18,K[arr[i]].c)}
function person(x,y,o){
  if(!inView(x,y,.8,65*Z+(o.stack?.length||0)*6*Z))return;
  const phase=o.moving&&!REDUCED?Math.sin(o.wt*12):0,b=Math.abs(phase)*.055;
  ell(x+.08,y+.08,0,.38,'rgba(28,36,48,.13)');ell(x,y,0,.28,'rgba(28,36,48,.13)');
  const step=phase*.11;
  box(x-.108,y+step,.17,.24,.22,.015,'#35445b');box(x+.108,y-step,.17,.24,.22,.015,'#35445b');
  box(x-.108,y+step+.05,.19,.27,.07,.01,'#283345');box(x+.108,y-step+.05,.19,.27,.07,.01,'#283345');
  box(x,y,.43,.37,.46,.20+b,o.body);
  box(x,y,.43,.37,.055,.25+b,sh(o.body,.78));
  const arm=o.stack?.length ? .10 : phase*.08;
  for(const side of [-1,1]){
    box(x+side*.255,y+side*arm,.115,.15,.22,.35+b,sh(o.body,1.05));
    box(x+side*.255,y+side*arm+.04,.115,.14,.12,.25+b,o.skin);
  }
  const h=P(x,y,.87+b),r=.23*TW*.5+3*Z;
  const skin=ctx.createRadialGradient(h[0]-r*.32,h[1]-r*.4,r*.12,h[0],h[1],r*1.16);
  skin.addColorStop(0,sh(o.skin,1.22));skin.addColorStop(1,sh(o.skin,.87));
  ctx.beginPath();ctx.ellipse(h[0],h[1],r,r*1.04,0,0,6.2832);ctx.fillStyle=skin;ctx.fill();
  const hair=['#3f302a','#6d4935','#322f39','#ae7542','#302724'][o.hair||0];
  ctx.beginPath();ctx.arc(h[0],h[1]-r*.15,r*1.02,3.1,6.22);ctx.fillStyle=o.hat||hair;ctx.fill();
  if(o.hat){ctx.beginPath();ctx.ellipse(h[0]+r*.4,h[1]-r*.09,r*.72,r*.24,0,0,6.2832);ctx.fill()}
  else{ctx.beginPath();ctx.ellipse(h[0]-r*.75,h[1]-r*.02,r*.23,r*.5,-.25,0,6.2832);ctx.fill()}
  ctx.fillStyle='#352e33';for(const dx of [-.33,.33]){ctx.beginPath();ctx.arc(h[0]+r*dx,h[1]+r*.14,Math.max(1,r*.085),0,6.2832);ctx.fill()}
  ctx.strokeStyle='#875641';ctx.lineWidth=Math.max(.7,Z*.65);ctx.beginPath();ctx.arc(h[0]+r*.05,h[1]+r*.28,r*.20,.1,Math.PI-.1);ctx.stroke();
  if(o.hat){const p=P(x,y+.195,.53+b);ctx.fillStyle='#fff6dc';ctx.fillRect(p[0]-2*Z,p[1],4*Z,3*Z)}
  if(o.star||o.vip){const q=P(x,y,1.43);drawStar(q[0],q[1],7*Z,'#ffc93c')}
  if(o.stack&&o.stack.length)drawStack(o.stack,x,y,1.18+b);
}
function drawStar(x,y,r,col){
  ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=r*(i&1?.4:1);const X=x+Math.cos(a)*rr,Y=y+Math.sin(a)*rr;i?ctx.lineTo(X,Y):ctx.moveTo(X,Y)}ctx.closePath();ctx.fillStyle=col;ctx.fill();
}
function dog(p,z){const hop=p.st==='run'?Math.abs(Math.sin(gameT*14))*.12:0;if(!z)ell(p.x,p.y,0,.26,'rgba(30,25,50,.2)');
  box(p.x-.3,p.y,.12,.12,.23,z+.25+hop,sh(p.col,.8));box(p.x,p.y,.6,.32,.25,z+.11+hop,p.col);box(p.x+.34,p.y,.3,.34,.3,z+.23+hop,sh(p.col,1.15));
  const e=P(p.x+.48,p.y+.07,z+.43+hop);ctx.fillStyle='#2a2740';ctx.beginPath();ctx.arc(e[0],e[1],1.6*Z,0,6.2832);ctx.fill()}
function car(x,y,ax,col,clean,seed){
  if(!inView(x,y,.5,125*Z))return;
  const type=Math.floor(seed||0)%4,L=[2.18,2.34,2.34,2.54][type],Wd=[1.13,1.25,1.10,1.23][type],ch=[.40,.56,.32,.43][type],w=ax==='x'?L:Wd,d=ax==='x'?Wd:L;
  const p=(a,b)=>ax==='x'?[x+a,y+b]:[x+b,y+a];
  ell(x+.12,y+.15,0,1.02,'rgba(28,35,45,.16)');
  for(const a of [-L*.32,L*.32])for(const b of [-Wd*.50,Wd*.50]){const u=p(a,b);box(u[0],u[1],ax==='x'?.40:.22,ax==='x'?.22:.40,.27,.02,'#303740');box(u[0],u[1],ax==='x'?.19:.23,ax==='x'?.23:.19,.12,.1,'#909aa2')}
  box(x,y,w*.98,d*.98,.12,.07,'#313d43');box(x,y,w,d,ch,.19,col);
  const cab=p(-.15,0),cl=type===1?1.25:type===2?.85:1.07;
  box(cab[0],cab[1],ax==='x'?cl:Wd*.86,ax==='x'?Wd*.86:cl,type===1?.38:.30,.19+ch,'#abcfdc');
  box(cab[0],cab[1],ax==='x'?cl*.84:Wd*.83,ax==='x'?Wd*.83:cl*.84,.06,.49+ch+(type===1?.08:0),sh(col,1.15));
  for(const b of [-Wd*.32,Wd*.32]){
    let u=p(L*.49,b);box(u[0],u[1],ax==='x'?.07:.24,ax==='x'?.24:.07,.10,.24+ch*.35,'#fff2ba');
    u=p(-L*.49,b);box(u[0],u[1],ax==='x'?.07:.19,ax==='x'?.19:.07,.10,.24+ch*.35,'#e34457');
  }
  const u=p(L*.5,0);box(u[0],u[1],ax==='x'?.045:.32,ax==='x'?.32:.045,.09,.24,'#c2c8c8');
  if(!clean){ctx.fillStyle='rgba(106,78,44,.7)';for(let i=0;i<6;i++){const a=seed+i*2.1,q=P(x+Math.cos(a)*w*.38,y+Math.sin(a*1.7)*d*.36,.22+ch);ctx.beginPath();ctx.ellipse(q[0],q[1],5*Z,2.8*Z,0,0,6.2832);ctx.fill()}}
  else if(!REDUCED){const q=P(x+w*.23,y-d*.22,ch+.45),pulse=.5+.5*Math.sin(gameT*4+(seed||0));if(pulse>.68)drawStar(q[0],q[1],(3+2*pulse)*Z,'#fff6cd')}
}
function tree(x,y){
  if(!inView(x,y,.8,75*Z))return;
  ell(x+.12,y+.17,0,.75,'rgba(30,25,50,.12)');ell(x,y,0,.58,'rgba(30,25,50,.13)');
  if(S.decor===2){box(x,y,.23,.23,1.46,0,'#997653');const c=P(x,y,1.65);for(let i=0;i<7;i++){const a=i*.9,ex=c[0]+Math.cos(a)*29*Z,ey=c[1]+Math.sin(a)*12*Z;ctx.strokeStyle=i%2?PZ.pal[3]:PZ.pal[4];ctx.lineWidth=5*Z;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(c[0],c[1]);ctx.quadraticCurveTo((c[0]+ex)/2,c[1]-15*Z,ex,ey);ctx.stroke()}ctx.lineCap='butt';return}
  box(x,y,.3,.3,.8,0,'#8a5a3c');const c=P(x,y,1.5),r=.9*TW*.5;
  ctx.beginPath();ctx.arc(c[0],c[1],r,0,6.2832);ctx.fillStyle=PZ.pal[3];ctx.fill();
  ctx.beginPath();ctx.arc(c[0]-r*.22,c[1]-r*.25,r*.62,0,6.2832);ctx.fillStyle=PZ.pal[4];ctx.fill();if(S.decor===1)for(let i=0;i<5;i++){const p=P(x+Math.cos(i*1.3)*.65,y+Math.sin(i*1.3)*.65,.05);drawStar(p[0],p[1],3*Z,['#f7b6c8','#fff2af','#ed8b91'][i%3])}}
function sign(x,y,txt,col){box(x,y,.14,.14,1.5,0,'#6a6480');label(x,y,1.75,txt,col,'#ffffff',13)}
function spad(x,y,txt){const on=D(player.x,player.y,x,y)<.85,pulse=.5+.5*Math.sin(gameT*5);
  ell(x,y,0,.62,on?'rgba(255,201,60,.75)':'rgba(255,255,255,'+(.25+.2*pulse)+')','#2a2740',2.5*Z);
  workLabels.push({x,y,txt,on})}
function coinPile(x,y,v){const n=Math.min(36,Math.ceil(v/(5*PZ.pm)));
  for(let i=0;i<n;i++){const c=i%6;box(x+((c%3)-1)*.4,y+(c<3?-.2:.2),.3,.3,.07,((i/6)|0)*.08,'#ffc93c')}}
function badge(wx,wy,col,sym){const p=P(wx,wy,.6),m=30,top=H>W?Math.min(136,H*.19):Math.min(104,H*.22),bot=H-(H>W?Math.min(156,H*.2):Math.min(103,H*.2));if(p[0]>m&&p[0]<W-m&&p[1]>top&&p[1]<bot)return;
  const cx=W/2,cy=(top+bot)/2,dx=p[0]-cx,dy=p[1]-cy,s=Math.min((W/2-m)/Math.abs(dx||1e-6),((bot-top)/2)/Math.abs(dy||1e-6)),
    bx=cx+dx*s,by=cy+dy*s,a=Math.atan2(dy,dx);
  ctx.save();ctx.translate(bx,by);ctx.fillStyle=col;ctx.beginPath();ctx.arc(0,0,15,0,6.2832);ctx.fill();
  ctx.beginPath();ctx.moveTo(Math.cos(a)*25,Math.sin(a)*25);ctx.lineTo(Math.cos(a+.55)*15,Math.sin(a+.55)*15);ctx.lineTo(Math.cos(a-.55)*15,Math.sin(a-.55)*15);ctx.fill();
  if(sym==='coin'){ctx.beginPath();ctx.arc(0,0,7,0,6.2832);ctx.fillStyle='#ffc93c';ctx.fill();ctx.strokeStyle='#d99a17';ctx.lineWidth=2;ctx.stroke()}
  else{ctx.fillStyle='#ffffff';ctx.font='800 19px '+FONT;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(sym,0,1)}
  ctx.restore()}
function station(sp,k,add){const x=stX(sp,k),y=sp.by,st=sp.st[k],t=sp.t,pk='st'+t+k;
  if(t==='C'){
    if(st.busy&&st.c){add(x+y+.8,()=>{
      const q=P(x,y,.72),n=REDUCED?3:12;
      if(!inView(x,y,.7,115*Z))return;
      for(let j=0;j<n;j++){const a=(gameT*2+j*.51)%1,dx=Math.sin(j*2.3)*.78,dy=Math.cos(j*2.1)*.63;
        const b=P(x+dx,y+dy,.38+(1-a)*.9);ctx.beginPath();ctx.arc(b[0],b[1],(2.0+2.0*Math.sin(a*Math.PI))*Z,0,6.283);
        ctx.fillStyle=st.prog<.55?'rgba(240,250,255,.83)':'rgba(122,205,255,.65)';ctx.fill();
      }
      if(st.prog>.7)drawStar(q[0]+15*Z,q[1]-14*Z,5*Z,'#fff7cb');
      ring(x,y,1.75,st.prog,'#63d8e6');
    })}
    for(let a=0;a<3;a++){const ay=y-1.9+a*.95,col=['#ef6f9b','#5b8def','#ffc93c'][a];
    add(x-.85+ay,()=>box(x-.85,ay,.18,.18,1.6,0,col));
    add(x+ay+.06,()=>{box(x,ay,1.9,.22,.2,1.6,col);const q=P(x,ay,1.5);ctx.fillStyle=sh(col,.7);
      for(let j=-2;j<=2;j++)ctx.fillRect(q[0]+j*8*Z-1.5*Z,q[1]+j*4*Z,3*Z,11*Z)});
    add(x+.85+ay,()=>box(x+.85,ay,.18,.18,1.6,0,col))}return}
  if(t==='F'){add(x-1+y,()=>{popSet(pk,x-1,y);box(x-1,y,.5,.7,1.1,0,'#e05b3a');box(x-1,y,.32,.4,.1,1.1,'#2a2740');popEnd();
    if(st.busy)ring(x-1,y,1.6,st.prog,'#ffc93c')});return}
  if(t==='R'){add(x+y-.02,()=>{popSet(pk,x,y);box(x,y,1.9,1.5,.12,0,'#8d98a6');box(x-1.0,y+.5,.4,.4,.5,0,'#c0392b');popEnd();
    if(st.busy)ring(x,y,1.5,st.prog,'#ffc93c')});return}
  if(t==='D'){add(x+y-.03,()=>{rect(x-.95,y-.75,x+.95,y+.75,'rgba(255,255,255,.22)');
    if(st.busy)ring(x,y,1.5,st.prog,'#ffd166')});return}
  add(x+y,()=>{
    popSet(pk,x,y);
    if(t==='P'||t==='H'||t==='Y'){
      if(t==='Y'){box(x,y,1.55,1.2,.12,0,'#e9c285');for(const o of [[-.7,0],[.7,0],[0,-.52],[0,.52]])box(x+o[0],y+o[1],.16,.16,.46,.12,'#b07a4a');
        box(x+.4,y-.3,.26,.26,.26,.12,'#ef6f9b')}
      else{box(x,y,1.42,1.0,.56,0,t==='H'?'#8fd6c4':'#ef8fb0');box(x,y,1.54,1.12,.07,.56,'#ffffff');
        if(t==='H'){box(x-.72,y,.1,.1,1.1,0,'#9aa6b5');box(x-.72,y,.34,.1,.34,1.1,'#ffffff');box(x-.72,y,.12,.1,.12,1.21,'#2fa98b')}}
      popEnd();const c=st.c;if(c&&c.pet&&c.pet.st==='table')dog(c.pet,t==='Y'?.14:.63);
      if(st.busy&&c&&c.pet&&c.pet.st==='table')ring(x,y,t==='Y'?1.3:1.7,st.prog,SHOPS[t].c);return}
    /* counter shops: K, J, S */
    box(x,y,1.5,1.05,.62,0,t==='K'?'#f2b84b':t==='J'?'#f0a24a':'#d9775f');
    box(x-.78,y-.5,.12,.12,1.4,0,'#6a6480');box(x+.78,y-.5,.12,.12,1.4,0,'#6a6480');box(x,y-.4,1.82,.56,.12,1.4,SHOPS[t].c);
    if(t==='J')box(x+.25,y+.1,.22,.22,.3,.55,'#ff8a3d');
    if(t==='S')box(x+.25,y+.1,.3,.3,.34,.55,'#fff3d0');
    if(t==='K'&&st.busy)box(x+.2,y+.1,.3,.18,.05,.55,'#2a2740');
    popEnd();if(st.busy)ring(x,y,1.9,st.prog,SHOPS[t].c)})}

function plazaPath(){
  // Low-profile painted paths, greenery and seating remain cosmetic; no new collision geometry.
  const y=14.25;if(PB.y1>y+1){rect(PB.x0+.4,y,PB.x1-.4,y+1,'#ddd9ca');
    for(let x=Math.ceil(PB.x0);x<PB.x1;x+=2.2)rect(x,y+.06,Math.min(x+1.1,PB.x1-.3),y+.12,'#f8f2df')}
  if(lau){rect(-2.4,13.25,11.6,13.75,'#c5d8b3');rect(-2.4,13.75,11.6,14.02,'#f6edda')}
}
function decorationSafe(x,y,r){
  if(SEQ.some(p=>D(x,y,p.x,p.y)<1.05+r))return false;
  if(Object.values(PD).some(p=>D(x,y,p.x,p.y)<1.2+r))return false;
  for(const sp of shops){
    if(sp.t==='L'){if(x>-2.4-r&&x<11.6+r&&y>6.2-r&&y<13.2+r)return false;continue}
    const w=sp.kind==='car'?CSTEP:GSTEP,x0=sp.bx-2.6,x1=sp.bx+w*3+1.5,y0=sp.kind==='car'?-1.9:sp.by-2.6,y1=sp.kind==='car'?5:sp.by+2.6;
    if(x>x0-r&&x<x1+r&&y>y0-r&&y<y1+r)return false;
  }
  return true;
}
function planter(x,y){
  if(!inView(x,y,.3,55*Z))return;
  box(x,y,1.4,.65,.15,0,'#b7a788');box(x,y,1.25,.52,.07,.15,'#526e46');
  for(let k=0;k<4;k++){const xx=x-.43+k*.29;box(xx,y,.15,.15,.22,.17,'#568b57');drawStar(...P(xx,y,.41),2.7*Z,['#e694a4','#ffda76','#f0f0dc','#d3a9dc'][k])}
}
function bench(x,y){
  if(!inView(x,y,.4,60*Z))return;
  for(const k of [-.45,.45])box(x+k,y,.12,.4,.32,0,'#59666a');
  box(x,y,1.18,.42,.12,.32,'#b78b60');box(x,y-.16,1.18,.10,.35,.4,'#b78b60');
}
function draw(dt=.033){
  ctx.setTransform(DPR,0,0,DPR,0,0);
  const pal=PZ.pal;
  const bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,sh(pal[0],1.1));bg.addColorStop(1,pal[0]);ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  updateCamera(dt);lblRects=[];worldLabels=[];workLabels=[];
  const RX0=PB.x0-13,RX1=PB.x1+13;
  rect(RX0,-5.4,RX1,-2.6,'#5d5a70');for(let x=RX0+1;x<RX1-1;x+=2.4)rect(x,-4.08,x+1.2,-3.98,'#f3ecd8');
  rect(PB.x0-.6,-2.6,PB.x1+.6,PB.y1+.6,pal[1],pal[2],2);
  ctx.strokeStyle=pal[2];ctx.globalAlpha=.45;ctx.lineWidth=1;ctx.beginPath();
  for(let x=PB.x0;x<PB.x1+.6;x+=2){const a=P(x,-2.6),b=P(x,PB.y1+.6);ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1])}
  for(let y=-2;y<PB.y1+.6;y+=2){const a=P(PB.x0-.6,y),b=P(PB.x1+.6,y);ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1])}ctx.stroke();ctx.globalAlpha=1;
  plazaPath();
  /* floors */
  for(const sp of shops){const S0=SHOPS[sp.t];
    if(sp.t==='L'){checker(-2.4,6.2,11.6,13.2,S0.f[0],S0.f[1]);continue}
    const n=sp.n||1,w=sp.kind==='car'?CSTEP:GSTEP;
    const x0=sp.bx-2.6,x1=sp.bx+w*(n-1)+1.5,y0=sp.kind==='car'?-1.9:sp.by-2.6,y1=sp.kind==='car'?5.0:sp.by+2.6;
    if(sp.n)checker(x0,y0,x1,y1,S0.f[0],S0.f[1]);
    else{ctx.setLineDash([8,6]);rect(x0,y0,x1,y1,'rgba(255,255,255,.18)',sh(S0.c,1.25),2);ctx.setLineDash([])}
    if(sp.n&&sp.kind==='car'){rect(sp.bx-2.2,3.1,sp.bx+w*(n-1)+1.1,4.3,'#6b687f');
      for(let k=0;k<n;k++)rect(stX(sp,k)-.95,-1.9,stX(sp,k)+.95,3.6,'#6b687f')}}
  /* mats, pads */
  if(lau){for(let i=0;i<lau.n;i++)rect(LWX(i)-.6,8.6,LWX(i)+.6,9.8,'#7fc3cd');
    rect(LCASH[0]-.8,LCASH[1]-.6,LCASH[0]+.8,LCASH[1]+.6,'rgba(255,201,60,.3)');
    if(!has('cash'))spad(LSERVE[0],LSERVE[1],tr('serve'))}
  for(const sp of shops){if(sp.t==='L'||!sp.n)continue;const c=cashAt(sp);
    rect(c[0]-.8,c[1]-.6,c[0]+.8,c[1]+.6,'rgba(255,201,60,.3)');
    for(let k=0;k<sp.n;k++)if(!has('h'+sp.t+k)){const p=padAt(sp,k);spad(p[0],p[1],tr('work'))}}
  const vp=visPads();
  for(const p of vp){const f=(PS.pp[p.id]||0)/p.cost,r=.92;
    rect(p.x-r,p.y-r,p.x+r,p.y+r,'rgba(238,255,246,.62)');
    if(f>0)rect(p.x-r,p.y+r-2*r*f,p.x+r,p.y+r,'rgba(79,211,154,.62)');
    ctx.setLineDash([7,5]);rect(p.x-r,p.y-r,p.x+r,p.y+r,null,'#2f9f6f',2.8*Z);ctx.setLineDash([])}

  const L=[],add=(d,f)=>L.push([d,f]);
  for(const t of TREES)if(inView(t[0],t[1],.7,75*Z))add(t[0]+t[1],()=>tree(t[0],t[1]));
  for(const d of SCENERY)if(inView(d.x,d.y,.4,65*Z))add(d.x+d.y,()=>d.bench?bench(d.x,d.y):planter(d.x,d.y));
  if(plazaUsesWater())add(TANK[0]+TANK[1]-.6,()=>{const f=tank.w/tankCap();
    for(const o of [[-.45,-.45],[.45,-.45],[-.45,.45],[.45,.45]])box(TANK[0]+o[0],TANK[1]+o[1],.14,.14,.7,0,'#6a6480');
    box(TANK[0],TANK[1],1.25,1.25,.12,.7,'#7d7996');if(f>.02)box(TANK[0],TANK[1],1.15,1.15,1.1*f,.82,'#5fb8ee');
    ctx.globalAlpha=.3;box(TANK[0],TANK[1],1.2,1.2,1.15,.82,'#dfe9f5');ctx.globalAlpha=1;
    if(tank.dryT>0)label(TANK[0],TANK[1],2.5,tr('noWater'),'#ff6f59','#ffffff',12)});
  /* ---- Fuel & Go ----
     The tanks are under the forecourt, so what there is to see is the filler
     hatch and its gauge; the lorry is drawn where it stands. Built from the
     same box() the rest of the plaza uses, so it sits in the same light. */
  if(isFuelPlaza()){
    const hx=TANKER_BAY[0]-.2,hy=TANKER_BAY[1]+2.4;
    add(hx+hy,()=>{
      const kinds=Object.keys(stores);
      box(hx,hy,1.5,1.1,.08,0,'#8e8a7c');                 /* the hatch */
      box(hx,hy,1.25,.86,.05,.08,'#b4af9d');
      kinds.forEach((k,i)=>{
        const st=stores[k],f=st.cap?st.w/st.cap:0,gx=hx-.4+i*.8;
        box(gx,hy-1.0,.26,.26,.9,0,'#6f6a5e');            /* the gauge post */
        box(gx,hy-1.0,.34,.34,.1,.9,'#56524a');
        if(f>.02)box(gx,hy-1.0,.3,.3,.74*f,1.0,f<.25?'#e2574c':'#f0b64a');
        ctx.globalAlpha=.28;box(gx,hy-1.0,.32,.32,.78,1.0,'#f6efdc');ctx.globalAlpha=1;
      });
      if(kinds.length&&kinds.every(k=>stores[k].w<=0))
        label(hx,hy,2.6,tr('f_dry'),'#ff6f59','#ffffff',12);
    });
    for(const tk of tankers)add(tk.x+tk.y+.9,()=>{
      const wob=tk.st==='wait'&&!REDUCED?Math.sin(gameT*9)*.012:0;
      box(tk.x+1.15,tk.y+wob,1.5,1.25,1.0,0,'#d8dde4');   /* cab */
      box(tk.x+1.15,tk.y+wob,1.3,1.05,.22,1.0,'#aab2bd');
      box(tk.x-.55,tk.y+wob,2.3,1.3,1.15,.1,'#e8a33d');   /* the barrel */
      box(tk.x-.55,tk.y+wob,2.1,1.1,.14,1.25,'#c9872c');
      box(tk.x-.55,tk.y-.72+wob,2.0,.1,.5,.45,'#b98a2e');   /* the side stripe */
      for(const o of [-.95,.0,.95])box(tk.x+o,tk.y+.68+wob,.4,.26,.34,0,'#3d4350');
      if(tk.st==='wait'&&tk.load>0){
        const f=tk.load/Math.max(1,tankerLoad(tk.to));
        box(tk.x-.55,tk.y+1.0+wob,1.9*Math.max(.05,f),.16,.1,1.45,'#f5d98a');
      }
    });
  }
  if(lau){for(let i=0;i<lau.n;i++){const w=washers[i],x=LWX(i);
      add(x+7.6,()=>{const on=w.run,sk=on&&!REDUCED?Math.sin(gameT*40)*.02:0;popSet('w'+i,x,7.6);
        box(x+sk,7.6,1.3,1.15,1.1,0,lvl('Lwspeed')?'#e2eff1':'#f4f4fb');box(x+sk,7.3,1.3,.34,.13,1.1,'#bacbd4');
        box(x+sk-.31,7.32,.42,.28,.05,1.23,'#294957');box(x+sk+.35,7.32,.18,.2,.06,1.23,on?'#58dfaf':'#8c9ca3');
        const dial=P(x+sk-.30,7.33,1.28);ctx.beginPath();ctx.arc(dial[0],dial[1],2.4*Z,0,6.283);ctx.fillStyle=on?'#9affd0':'#eef3f5';ctx.fill();
        const c=P(x+sk,8.15,.55);ctx.beginPath();ctx.ellipse(c[0],c[1],.34*TW*.5,.38*HZ,-.46,0,6.2832);
        ctx.fillStyle=on?'#3fa9dc':w.q.length?'#8a7a66':'#5b5676';ctx.fill();ctx.strokeStyle='#8f8aa6';ctx.lineWidth=2.5*Z;ctx.stroke();
        if(on){ctx.save();ctx.beginPath();ctx.ellipse(c[0],c[1],.30*TW*.5,.32*HZ,-.46,0,6.283);ctx.clip();
          for(let j=0;j<5;j++){const a=gameT*4+j*1.26;ctx.beginPath();ctx.arc(c[0]+Math.cos(a)*6*Z,c[1]+Math.sin(a)*5*Z,2.5*Z,0,6.283);ctx.fillStyle=j%2?'#a4e2f6':'#eef9ff';ctx.fill()}ctx.restore()}
        ctx.beginPath();ctx.ellipse(c[0]-5*Z,c[1]-5*Z,3.5*Z,1.6*Z,-.5,0,6.283);ctx.fillStyle='rgba(255,255,255,.6)';ctx.fill();
        popEnd();if(on)ring(x,7.6,1.75,w.t/washTime(),'#4fd39a');else if(w.q.length)label(x,7.6,1.7,w.q.length+'/'+loadCap(),'#2a2740','#fff5e1',11)});
      add(x+7.2,()=>{box(x-.8,8.0,.54,.54,.25,0,'#d8b27a');drawStack(w.inq,x-.8,8.0,.22)});
      add(x+9.1,()=>drawPile(piles['wout'+i],x,9.1,.04))}
    add(LHAMP[0]+LHAMP[1],()=>{box(LHAMP[0],LHAMP[1],1.1,1.1,.34,0,'#b28b57');box(LHAMP[0],LHAMP[1],1.12,1.12,.08,.34,'#e7cc9b');drawPile(piles.hamper,LHAMP[0],LHAMP[1],.38)});
    if(S.guide&&curAdvice.k==='h_hamper')add(LHAMP[0]+LHAMP[1]+.1,()=>label(LHAMP[0],LHAMP[1],.97,tr('hamperLabel'),'#375445','#fff',9));
    add(LCOUNT[0]+LCOUNT[1],()=>{box(LCOUNT[0],LCOUNT[1],2.1,1.05,.59,0,'#a77d55');box(LCOUNT[0],LCOUNT[1],2.18,1.12,.10,.59,'#e8cf9c');box(LCOUNT[0]-.64,LCOUNT[1]-.24,.39,.30,.18,.69,'#334b55');drawPile(piles.counter,LCOUNT[0],LCOUNT[1],.6)});
    add(-1.3+6.3,()=>sign(-1.3,6.3,tr('L'),SHOPS.L.c))}
  for(const sp of shops){const S0=SHOPS[sp.t];if(sp.t==='L')continue;
    const sx=sp.bx-(sp.kind==='car'?1.6:1.7),sy=sp.kind==='car'?-.4:sp.by-2.1;
    add(sx+sy,()=>sign(sx,sy,tr(sp.t),sp.n?S0.c:'#8f8aa6'));
    if(!sp.n)continue;
    if(sp.t==='D')add(sp.bx-2.9+sp.by,()=>{box(sp.bx-2.9,sp.by,.3,3.2,.5,0,'#6a6480');box(sp.bx-2.9,sp.by,.22,3.0,2.3,.5,'#ece9f5');
      box(sp.bx-2.85,sp.by,.1,2.7,2.0,.65,'#cfc6e4')});
    for(let k=0;k<sp.n;k++)station(sp,k,add);
    if(S0.in){const r=rackAt(sp);add(r[0]+r[1],()=>{popSet('rk'+sp.o,r[0],r[1]);box(r[0],r[1],1.05,1.05,.56,0,'#a9a6c2');popEnd();drawPile(piles['rack'+sp.o],r[0],r[1],.5);
      if(!piles['rack'+sp.o].length)label(r[0],r[1],1.4,tr('outOf'),'#ff6f59','#ffffff',12)})}
    if(S0.bin&&lau){const b=PD['bin'+sp.o];if(b)add(b.x+b.y,()=>drawPile(piles['bin'+sp.o],b.x,b.y,.02))}}
  for(const d of depots){add(d.x+d.y,()=>{box(d.x,d.y,1.3,1.3,.52,0,'#b07a4a');drawPile(piles['dep'+d.s],d.x,d.y,.45)});
    add(d.x+d.y-1.6,()=>sign(d.x,d.y-1.5,tr('d_'+d.s),'#b07a4a'))}
  if(PS.done){const t=SEQ[SEQ.length-1];add(t.x+t.y,()=>{box(t.x,t.y,.7,.7,.25,0,'#b07a4a');box(t.x,t.y,.22,.22,.4,.25,'#ffc93c');box(t.x,t.y,.6,.6,.5,.65,'#ffc93c')})}
  for(const sp of shops)if(sp.cash>0){const c=cashAt(sp);add(c[0]+c[1],()=>coinPile(c[0],c[1],sp.cash))}
  /* hired staff */
  if(lau&&has('cash'))add(LSERVE[0]+LSERVE[1],()=>{popSet('hpL0',LSERVE[0],LSERVE[1]);person(LSERVE[0],LSERVE[1],{body:'#17bebb',skin:SKIN[1],hat:'#2a2740',moving:false,wt:0});popEnd()});
  for(const sp of shops){if(sp.t==='L')continue;
    for(let k=0;k<sp.n;k++)if(has('h'+sp.t+k)){const p=padAt(sp,k);
      add(p[0]+p[1],()=>{popSet('hp'+sp.t+k,p[0],p[1]);person(p[0],p[1],{body:sh(SHOPS[sp.t].c,1.15),skin:SKIN[(sp.o+k)%5],hat:'#2a2740',moving:false,wt:0});popEnd()})}}
  for(const h of staff)add(h.x+h.y,()=>person(h.x,h.y,{body:h.col,skin:h.skin,hat:'#2a2740',
    moving:h.st!=='idle'||D(h.x,h.y,h.hx,h.hy)>.25,wt:h.wt,stack:h.stack}));
  for(const c of allCust()){
    if(c.car){add(c.x+c.y,()=>{car(c.x,c.y,c.ax,c.col,c.clean,c.seed);if(c.vip)label(c.x,c.y,1.15,tr('vip'),'#efbd45','#40321c',10)});continue}
    add(c.x+c.y,()=>{person(c.x,c.y,{body:c.body,skin:c.skin,moving:!c.arr,wt:c.wt,star:c.combo,vip:c.vip,hair:c.hair});
      if(c.sp&&c.sp.t==='L'&&c.arr&&c.sp.q.indexOf(c)>=0)label(c.x,c.y,1.5+(c.combo?.35:0),'x'+(c.need-c.got),'#ffffff','#1f7fb3',12)});
    if(c.pet&&c.pet.st!=='table')add(c.pet.x+c.pet.y,()=>{dog(c.pet,0);
      if(c.pet.st==='run')label(c.pet.x,c.pet.y,.95,tr('catch'),'#ff6f59','#ffffff',11)})}
  for(const t of traffic)add(t.x-4.7,()=>car(t.x,-4.7,'x',t.col,true,0));
  add(player.x+player.y+.01,()=>{person(player.x,player.y,{body:['#ed674e','#3488bd','#458b61','#a45caa'][S.outfit],skin:'#d9a273',hat:['#ffc93c','#e4f5ff','#d7e4a1','#fac6a8'][S.outfit],moving:player.moving,wt:player.wt,stack:player.stack});
    if(player.stack.length>=carryCap())label(player.x,player.y,1.35+player.stack.length*.16,tr('full'),'#2a2740','#ffc93c',11)});
  L.sort((a,b)=>a[0]-b[0]);for(const o of L)o[1]();


  for(const f of fx){const t=f.t,x=f.a[0]+(f.b[0]-f.a[0])*t,y=f.a[1]+(f.b[1]-f.a[1])*t,z=f.a[2]+(f.b[2]-f.a[2])*t+Math.sin(t*3.1416)*f.hi;
    if(f.k==='cash')box(x,y,.3,.3,.07,z,'#ffc93c');else box(x,y,.36,.36,.13,z,K[f.k].c)}
  for(const sk of shock){const e=sk.t/.65;ctx.globalAlpha=(1-e)*.8;
    ell(sk.x,sk.y,.06,.35+2.3*e,null,'#ffc93c',(4.5-3.4*e)*Z);ctx.globalAlpha=1}
  for(const p of parts){const q=P(p.x,p.y,p.z);ctx.globalAlpha=Math.min(1,p.life*2);ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(q[0],q[1],3.2*Z,0,6.2832);ctx.fill()}
  ctx.globalAlpha=1;
  const hour=(PS.time%180)/180*24+8,night=Math.max(0,Math.cos(((hour%24)-.5)/24*Math.PI*2));
  if(night>.12){ctx.fillStyle='rgba(29,48,94,'+((night-.12)*.26)+')';ctx.fillRect(0,0,W,H)}
  // Render informational labels after scenery, characters, particles and lighting.
  // Reserve the player silhouette, then service labels get priority over purchase cards.
  const pl=P(player.x,player.y,.53);
  lblRects.push({x:pl[0],y:pl[1],w:23*Z,h:(32+player.stack.length*5)*Z});
  drawWorkLabels();
  for(const p of vp)padFloor(p);
  drawWorldLabels();
  const tut=!!curAdvice.step,a=curAdvice;
  if(S.started&&a&&a.x!==undefined){
    if(S.guide||tut||a.k==='h_dog'){const q=P(a.x,a.y,1.16+(REDUCED?0:Math.abs(Math.sin(gameT*4))*.22)),s=8*Z;
      ctx.fillStyle='#ffc93c';ctx.strokeStyle='#2a2740';ctx.lineWidth=2.5*Z;ctx.lineJoin='round';
      ctx.beginPath();ctx.moveTo(q[0]-s,q[1]-s*1.5);ctx.lineTo(q[0]+s,q[1]-s*1.5);ctx.lineTo(q[0],q[1]);ctx.closePath();ctx.fill();ctx.stroke()}
    if(S.guide||tut||a.k==='h_dog'||a.k==='h_stock'||a.k==='h_station')badge(a.x,a.y,a.k==='h_dog'||a.k==='h_stock'?'#ff6f59':'#2a2740','!')}
  if(S.started){for(const sp of shops)if(sp.cash>=price(sp)*6){const c=cashAt(sp);badge(c[0],c[1],'#2a2740','coin')}
    for(const p of vp)if(PS.coins>=p.cost-(PS.pp[p.id]||0))badge(p.x,p.y,'#2f9f6f','+')}
  if(joy){ctx.beginPath();ctx.arc(joy.ox,joy.oy,JOY_FULL,0,6.2832);ctx.fillStyle='rgba(42,39,64,.18)';ctx.fill();
    ctx.strokeStyle='rgba(255,245,225,.7)';ctx.lineWidth=2;ctx.stroke();
    const dx=joy.x-joy.ox,dy=joy.y-joy.oy,m=Math.hypot(dx,dy)||1,k=Math.min(m,JOY_FULL)/m;
    /* knob brightens as the throttle opens, so the ring reads as a speed dial */
    ctx.beginPath();ctx.arc(joy.ox+dx*k,joy.oy+dy*k,16,0,6.2832);
    ctx.fillStyle='rgba(255,245,225,'+(.5+.35*joyThrottle(m)).toFixed(3)+')';ctx.fill()}
}

