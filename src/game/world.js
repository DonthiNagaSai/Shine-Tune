/* ---------- world data ---------- */
const K={dirtyBag:{c:'#9a8463'},cleanBag:{c:'#3fa9dc'},dirtyTowel:{c:'#c2ad84'},cleanTowel:{c:'#ffffff'},
  part:{c:'#f5a623'},fuel:{c:'#e05b3a'},fruit:{c:'#ff8a3d'},corn:{c:'#ffd84d'},med:{c:'#5fd0b0'},
  goods:{c:'#b9824f'}};
const CLEANED={dirtyBag:'cleanBag',dirtyTowel:'cleanTowel'};
/* k: customer kind, in: supply consumed, bin: dirty item produced, w: water, t: seconds, p: base price */
const SHOPS={
 L:{k:'walk',t:5,p:5,c:'#17a2b8',f:['#9fd8e0','#b9e6ea']},
 C:{k:'car',in:'cleanTowel',bin:'dirtyTowel',w:3,t:7,p:22,c:'#3d7fd9',f:['#9bd0ea','#b4ddf0']},
 F:{k:'car',in:'fuel',t:4.5,p:17,c:'#e05b3a',f:['#f0cfc4','#f7e0d8']},
 R:{k:'car',in:'part',t:10,p:62,c:'#6f7d8c',f:['#c8ced6','#dde2e8']},
 D:{k:'car',t:20,p:44,c:'#5b4b8a',f:['#cfc6e4','#ded8ee']},
 P:{k:'pet',in:'cleanTowel',bin:'dirtyTowel',w:2,t:5.5,p:30,c:'#e0558a',f:['#f6bfd0','#fad6e1']},
 H:{k:'pet',in:'med',t:9,p:76,c:'#2fa98b',f:['#bfe6da','#d6f0e8']},
 Y:{k:'pet',w:1,t:13,p:50,c:'#e08b2f',f:['#f6ddb4','#fbecd2']},
 K:{k:'walk',in:'part',t:6.5,p:40,c:'#d99a17',f:['#f7dc8a','#fbe9ae']},
 J:{k:'walk',in:'fruit',w:1,t:4,p:18,c:'#e8731f',f:['#ffd9a8','#ffe8c9']},
 S:{k:'walk',in:'corn',t:3.5,p:13,c:'#c0392b',f:['#f3c7c2','#f9dedb']},
 /* Fuel & Go. fu: [which store, litres a car takes]. A pump is an ordinary
    car bay; only where its supply comes from is new. */
 G:{k:'car',fu:['petrol',9],mx:6,t:5,p:19,c:'#e8a33d',f:['#f7dcae','#fbead0']},
 /* Diesel: vans and lorries, so a longer fill and a bigger bill. */
 I:{k:'car',fu:['diesel',16],mx:5,t:6.4,p:31,c:'#6f8ea6',f:['#ccdae6','#e4edf4']},
 /* The shop: stock on the shelves, a supplier to keep it coming, somebody on
    the till. The plaza already knows how to run all three. */
 Z:{k:'walk',in:'goods',mx:4,t:3.2,p:26,c:'#4f9d69',f:['#bfe3cc','#dbf0e3']},
 /* Charging: a long stay on the forecourt, paid by the minute, drawing on a
    supply that recovers on its own rather than arriving by lorry. */
 E:{k:'car',pw:34,mx:5,t:15,p:78,c:'#3fa7a0',f:['#bfe5e2','#dcf1ef']}
};
const CARX=[1.5,12,22.5,33],CARY=2.0,CSTEP=2.4;
const GSLOT=[[14.5,8.6],[25.5,8.6],[1.5,16.2],[12,16.2],[22.5,16.2],[33,16.2]],GSTEP=2.2;
const DEPOTXY=[[-2.9,11.6],[40,4.2],[40,11.6],[5,21.6],[16,21.6],[27,21.6]];
const LWX=i=>1.2+1.8*i,LCOUNT=[0.4,11.4],LSERVE=[1.8,11.4],LCREW=[4.8,11.5],LHAMP=[-1.3,9.0],LCASH=[2.4,12.6];
const TANK=[-3.0,4.2];
const PLAZAS=[
  {shops:['L','C','P','K'],pm:1,g:.9,m:13.16,pal:['#b7dba0','#efe6d2','#d9cdb2','#5fa35a','#7cc06f']},
  {shops:['F','C','R'],pm:5,g:.9,m:16.93,pal:['#c9cf9f','#eae4d2','#d4ccb4','#79934f','#9ab766']},
  {shops:['D','J','S'],pm:25,g:.9,m:15.32,pal:['#9fb9a8','#e7e3d6','#cfc9b8','#4f7f66','#6fa184']},
  {shops:['P','H','Y'],pm:120,g:.9,m:26.17,pal:['#a3d68f','#f3ecd9','#dcd2b6','#3f8f55','#62b46c']},
  {shops:['L','C','F','P','J'],pm:600,g:.9,m:13.21,pal:['#d6cf9c','#f5e2c4','#e2cba3','#8a9a45','#aebd5c']},
  {shops:['L','C','F','R','D','P','K','J','S','H','Y'],pm:3000,g:.9,m:17.06,pal:['#b9d6a4','#f3e6ee','#e0cfdb','#5a9a6a','#7fbf8a']}
];
let PB={x0:-4,y0:-2.6,x1:38,y1:22},TREES=[],SCENERY=[];
function calcBounds(){
  let x0=-3.2,x1=6,y1=6;
  const ex=(a,b,c)=>{x0=Math.min(x0,a);x1=Math.max(x1,b);y1=Math.max(y1,c)};
  if(lau)ex(-2.8,11.9,13.6);
  for(const sp of shops){if(sp.t==='L')continue;const w=sp.kind==='car'?CSTEP:GSTEP;
    if(sp.kind==='car')ex(sp.bx-2.9,sp.bx+w*3+1.7,5.4);else ex(sp.bx-3.0,sp.bx+w*3+1.7,sp.by+3.6)}
  for(const d of depots)ex(d.x-1.6,d.x+1.6,d.y+2.1);
  for(const p of SEQ)ex(p.x-1.4,p.x+1.4,p.y+1.6);
  ex(TANK[0]-1.4,TANK[0]+1.4,TANK[1]+1.4);
  PB={x0:Math.floor(x0)-1,y0:-2.6,x1:Math.ceil(x1)+1,y1:Math.ceil(y1)+1};
  let sd=PZ.pm*7+shops.length*131+17;const rr=()=>{sd=(sd*1103515245+12345)&0x7fffffff;return sd/0x7fffffff};
  TREES=[];
  for(let y=PB.y0+1;y<PB.y1;y+=5.5+rr()*2.5){TREES.push([PB.x0-1.6-rr()*2.6,y+rr()*2]);TREES.push([PB.x1+1.6+rr()*2.6,y+rr()*2])}
  for(let x=PB.x0;x<PB.x1;x+=7+rr()*4)TREES.push([x+rr()*3,PB.y1+1.7+rr()*2.4]);
  for(let x=PB.x0-6;x<PB.x1+6;x+=9+rr()*5)TREES.push([x+rr()*4,-7.5-rr()*1.6]);
  SCENERY=[];
  const item=(x,y,bench=false)=>{if(decorationSafe(x,y,.7))SCENERY.push({x,y,bench})};
  if(lau){for(const x of [-2.1,1.5,7.3,10.8])item(x,15.7);item(5,15.7,true);item(8.8,16.95)}
  else for(let x=PB.x0+1.8;x<PB.x1-1;x+=8.2)item(x,PB.y1-.6);
}
const SKIN=['#f2c9a0','#d9a273','#b97a4e','#8d5a3b','#f7d7b5'];
const SHIRT=['#e4572e','#7b6cf6','#17bebb','#ffc914','#76b041','#ef6f9b','#5b8def','#f08a4b'];
const CARCOL=['#e4572e','#5b8def','#ffc914','#76b041','#ef6f9b','#8e7dbe','#f4f1de'];
const DOGCOL=['#c68b59','#f1e3c8','#6b4a35','#d9d9d9','#e0a458'];
const STAFFCOL={lr:'#17bebb',tr:'#ef6f9b',sr:'#ffc914',fr:'#e8a33d',mech:'#8e9bb3'};

