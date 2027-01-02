// Coordinates relative to the foot pivot, in the same 80 units as held-gear.
// Five painted views. Mirror once, after compositing the entire outfit.
let atlas,loading;
export const pesilatReady=()=>!!atlas;
export function warmPesilat(){
  if(typeof document==='undefined'||typeof Image==='undefined')return Promise.resolve(false);
  return loading??=new Promise(resolve=>{
    const img=new Image();
    img.onload=()=>{if(img.width===627&&img.height===627)atlas=img;resolve(!!atlas)};
    img.onerror=()=>resolve(false);
    img.src=new URL('../assets/painted/pesilat-gear.webp',import.meta.url).href;
  });
}
// Per frame: head x/y, waist x/y, visible hand x/y. Coordinates are
// measured from the painted foot pivot. Cross-body guards are keyed
// separately from the torso so the cloth can pass under the forearm.
const travel=[
 [[-12,-36,-12,-39,-8,-42,-10,-44,-10,-42],[-9,-35,-13,-36,-1,-40,-1,-41,0,-40],[-1,-36,-7,-35,13,-40,15,-44,11,-41],[10,-36,13,-36,16,-40,21,-44,16,-40],[-14,-36,14,-39,-14,-38,-17,-39,-14,-39]],
 [[-12,-35,-8,-42,-11,-35,14,-42,-12,-35],[-9,-33,3,-40,-5,-34,16,-43,-7,-34],[1,-35,14,-43,11,-35,17,-43,10,-35],[9,-34,18,-44,12,-35,16,-44,10,-35],[12,-34,-14,-36,10,-34,-15,-36,12,-34]]
];
const battle=[
 [
 [[2,-52,1,-28,-15,-40],[3,-52,1,-29,-13,-44],[3,-53,1,-28,13,-36],[0,-46,0,-26,7,-13],[2,-54,1,-29,-13,-40]],
 [[4,-52,0,-28,-13,-42],[5,-52,2,-28,-13,-44],[6,-52,2,-27,23,-31],[5,-45,0,-27,14,-11],[7,-53,3,-28,-10,-41]],
 [[9,-54,3,-29,-8,-43],[10,-53,3,-29,-10,-46],[11,-53,2,-28,30,-47],[10,-46,3,-26,25,-12],[7,-53,3,-28,-4,-42]],
 [[10,-54,4,-29,19,-36],[11,-52,5,-28,22,-37],[8,-53,1,-28,22,-62],[10,-46,3,-28,26,-13],[8,-54,3,-30,23,-42]],
 [[5,-54,2,-28,-12,-40],[5,-54,1,-28,-13,-43],[4,-53,1,-28,-15,-39],[6,-47,2,-27,25,-15],[3,-53,1,-28,-12,-40]]
 ],[
 [[3,-53,0,-27,-9,-25],[4,-52,1,-27,13,-32],[3,-53,1,-28,10,-35],[7,-45,2,-26,11,-11],[4,-54,1,-29,-14,-29]],
 [[4,-54,1,-29,-3,-26],[4,-53,1,-28,14,-32],[4,-53,1,-28,21,-31],[12,-44,3,-26,19,-10],[3,-54,1,-29,-6,-32]],
 [[4,-54,2,-28,10,-26],[6,-52,2,-27,16,-35],[4,-53,1,-28,26,-46],[14,-45,5,-26,29,-12],[4,-54,1,-29,17,-38]],
 [[5,-54,2,-29,18,-25],[7,-53,3,-28,16,-36],[4,-53,2,-28,21,-62],[10,-45,3,-26,29,-15],[5,-54,2,-29,21,-33]],
 [[3,-53,1,-29,20,-27],[3,-53,1,-28,13,-49],[2,-54,0,-30,-1,-60],[6,-47,2,-27,26,-14],[3,-54,1,-28,19,-33]]
 ]];
const chant=[
 [[0,-48,-2,-53,-13,-50,-16,-44,-16,-45],[3,-46,3,-54,21,-55,14,-45,10,-45],[8,-48,10,-55,18,-57,15,-48,12,-46],[10,-49,12,-53,20,-56,17,-46,16,-46],[-12,-46,13,-48,17,-51,18,-43,15,-44]],
 [[1,-49,-1,-54,-11,-53,-14,-42,-9,-34],[4,-47,9,-57,19,-54,15,-42,-5,-33],[8,-48,13,-62,21,-57,16,-44,9,-54],[11,-48,13,-62,18,-57,16,-44,10,-56],[-11,-39,9,-58,16,-53,17,-40,13,-40]]
];
const evade=[
 [
 [[0,-52,0,-27,11,-23],[5,-47,2,-27,-13,-33],[6,-53,3,-28,-15,-31],[-4,-58,5,-37,-20,-41]],
 [[7,-48,0,-27,18,-25],[20,-45,5,-27,-11,-35],[11,-53,5,-28,-15,-31],[-6,-59,6,-37,-19,-42]],
 [[16,-45,3,-28,-15,-27],[27,-47,6,-28,-6,-43],[13,-53,5,-28,-13,-31],[-15,-60,4,-38,-17,-42]],
 [[16,-46,2,-28,-14,-28],[23,-47,4,-28,-8,-42],[11,-53,2,-28,28,-30],[-14,-60,4,-38,-19,-38]],
 [[8,-49,0,-28,-14,-23],[12,-48,1,-28,-10,-39],[6,-53,2,-28,28,-30],[-8,-60,0,-37,-19,-41]]
 ],[
 [[5,-41,2,-28,3,-5],[6,-46,2,-31,-3,-32],[5,-48,2,-27,25,-30],[-10,-62,2,-41,-16,-36]],
 [[16,-42,0,-30,10,-5],[14,-46,3,-32,-10,-37],[7,-48,1,-27,25,-31],[-9,-62,2,-41,-13,-35]],
 [[20,-41,1,-29,16,-4],[18,-46,3,-33,-10,-36],[8,-47,1,-26,21,-34],[-11,-62,4,-41,-4,-35]],
 [[17,-40,2,-28,18,-4],[16,-46,5,-32,-9,-36],[5,-47,1,-26,18,-33],[-14,-62,4,-42,7,-36]],
 [[9,-40,1,-28,17,-4],[10,-46,2,-32,-9,-36],[4,-47,1,-26,15,-30],[-13,-61,3,-41,15,-38]]
 ]];
export function pesilatPose(p,ch){
  const i=p.index??0,r=Math.floor(i/5),F=+(ch.gender==='female');
  const attack=p.key.startsWith('battle-'),cast=p.key.startsWith('cast-'),dash=p.key.startsWith('evade-');
  const f=Math.min(i%5,dash?3:4);
  const [hx,hy,x,y,u,v]=attack?battle[F][r][f]:dash?evade[F][r][f]:[
    (cast?[0,2,1,0,0]:[0,3,4,2,0])[r]+(f&&!cast?1:0),cast?-64:-72,
    [0,2,1,1,0][r],cast?-36:-42,...(cast?chant:travel)[F][r].slice(f*2,f*2+2)
  ];
  return {r,f,F,hx,hy,x,y,u,v,attack,cast,dash};
}
const crops=[
  [40,19,356,391],[444,17,362,398],[855,20,363,391],
  [47,463,340,349],[452,463,349,362],[849,464,375,362],
  [35,940,364,191],[464,852,310,366],[929,841,204,405]
];
function stamp(g,id,x,y,w,h){
  const [a,b,c,d]=crops[id];
  g.drawImage(atlas,a/2,b/2,c/2,d/2,x,y,w,h);
}
function dot(g,x,y,r,ink){
  g.fillStyle=ink;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
}
// Keep the leading arm in front of the jacket. Clip only the segment
// between elbow and palm, in local space before the pose is reflected.
function protect(g,u,v,ex,ey){
  g.beginPath();g.rect(-100,-120,200,160);
  g.ellipse((u+ex)/2,(v+ey)/2,Math.hypot(u-ex,v-ey)*.5+2.4,2.65,Math.atan2(v-ey,u-ex),0,Math.PI*2);
  g.clip('evenodd');
}
function guard(g,s){
  const {r,f,F,u,v,x,y,attack,dash,cast}=s;
  if(dash&&f===0&&F)return protect(g,u,v,u-3,y-5);
  if(dash&&f===1&&F&&r===0)return protect(g,u,v,-10,-35);
  if(attack&&r<3){
    if(f===3)return protect(g,u,v,x+3,y-6);
    if(f===2)return protect(g,u,v,x-4,v+(F?-3:0));
    if(f===1||f===4||!f)return protect(g,u,v,x+(u<x?-9:8),y-8);
  }
  if(cast&&r<=2){
    if(!f){protect(g,u,v,x-10,v+1);protect(g,u,v,x+10,v+1)}
    else if(f!==2)protect(g,u,v,x+(u<x?-10:9),y-7);
  }
  if(!attack&&!cast&&!dash&&r<3&&f)protect(g,u,v,x-(r===2?4:9),y-7);
}
// Ankles move away from the ground line in a stride or crouch.
const steps=[
 [[-10,-4,12,-4],[-1,-7,4,-4],[-3,-11,3,-4],[-2,-8,4,-4],[-2,-9,3,-4]],
 [[-8,-4,9,-6],[-8,-12,8,-4],[-9,-11,6,-4],[-8,-17,9,-4],[-6,-12,6,-4]],
 [[-3,-4,4,-5],[-13,-8,13,-5],[-8,-10,7,-4],[-12,-8,13,-5],[-5,-9,6,-4]],
 [[-3,-7,5,-4],[-12,-5,9,-9],[-3,-5,6,-12],[-12,-5,8,-8],[-4,-5,8,-11]],
 [[-10,-4,9,-4],[-3,-4,1,-10],[-4,-4,4,-9],[-3,-4,3,-10],[-3,-4,3,-10]]
];
const strikes=[
 [[-18,-4,18,-4],[-17,-4,19,-4],[-16,-4,18,-4],[-15,-4,20,-4],[-18,-4,19,-4]],
 [[-17,-4,17,-6],[-15,-5,18,-5],[-15,-4,17,-6],[-14,-4,22,-5],[-16,-4,18,-6]],
 [[-10,-4,12,-7],[-13,-4,12,-7],[-13,-4,13,-7],[-12,-5,13,-6],[-10,-4,11,-7]],
 [[-6,-6,6,-4],[-7,-6,8,-4],[-6,-6,7,-4],[-6,-7,10,-4],[-7,-7,8,-4]],
 [[-16,-6,17,-4],[-16,-6,17,-4],[-14,-6,16,-4],[-10,-6,12,-4],[-15,-6,16,-4]]
];
const femaleSteps=[
 [[-9,-5,11,-5],[-3,-10,4,-5],[0,-9,3,-5],[1,-4,3,-9],[2,-4,3,-8]],
 [[-7,-5,9,-7],[-7,-11,14,-6],[-3,-9,0,-5],[-6,-11,14,-6],[-6,-11,8,-5]],
 [[-3,-5,4,-7],[-14,-6,17,-6],[-8,-8,0,-5],[-16,-9,18,-6],[-7,-8,1,-5]],
 [[-8,-6,5,-5],[-12,-6,16,-9],[-2,-5,1,-10],[-14,-9,15,-7],[-5,-6,1,-10]],
 [[-9,-5,8,-5],[-2,-5,0,-10],[-3,-10,-2,-5],[-4,-5,1,-10],[-6,-10,0,-5]]
];
const femaleStrikes=[
 [[-22,-6,20,-7],[-20,-6,20,-7],[-17,-6,20,-7],[-16,-6,22,-6],[-23,-6,20,-6]],
 [[-21,-5,16,-7],[-15,-5,15,-7],[-11,-6,18,-7],[-12,-5,20,-7],[-21,-5,16,-7]],
 [[-15,-5,11,-7],[-9,-5,10,-7],[-4,-5,13,-7],[-8,-5,13,-7],[-15,-5,12,-7]],
 [[-13,-5,6,-8],[-5,-5,9,-8],[-1,-5,10,-8],[-3,-5,9,-8],[-9,-5,12,-8]],
 [[-9,-6,5,-5],[-8,-6,4,-5],[-10,-6,7,-6],[-5,-6,5,-6],[-12,-6,6,-6]]
];
const tumble=[
 [[-10,-5,12,-8],[2,-5,4,-13],[-8,-5,16,-13],[-13,-6,13,-8]],
 [[-10,-5,4,-10],[-9,-10,4,-5],[-10,-5,7,-10],[-10,-5,11,-7]],
 [[-14,-12,2,-6],[-17,-6,5,-13],[-3,-5,9,-10],[-6,-5,10,-7]],
 [[-13,-8,5,-6],[-14,-7,7,-15],[-1,-6,12,-8],[-10,-8,12,-5]],
 [[-9,-6,9,-7],[-3,-5,6,-14],[-6,-5,11,-6],[-14,-6,12,-5]]
];
const femaleTumble=[
 [[-7,-8,8,-7],[-2,-5,4,-10],[-6,-6,25,-5],[-15,-5,8,-6]],
 [[-11,-9,6,-8],[-6,-5,-4,-13],[-9,-6,27,-5],[-13,-5,6,-7]],
 [[-11,-8,7,-6],[-14,-5,1,-15],[-9,-6,23,-5],[-6,-6,0,-7]],
 [[-10,-6,4,-6],[-15,-5,3,-16],[-8,-6,20,-7],[-9,-6,0,-5]],
 [[-6,-6,0,-7],[-5,-6,7,-16],[-7,-6,17,-7],[-16,-6,2,-6]]
];
function footwear(g,s,id){
  const {r,f,F,dash,attack,cast}=s;
  let feet=(F?femaleSteps:steps)[r][f];
  if(attack)feet=(F?femaleStrikes:strikes)[r][f];
  if(cast)feet=(F?[[-11,-5,12,-5],[-11,-5,11,-6],[-9,-5,7,-6],[-12,-6,4,-5],[-14,-5,10,-5]]:
    [[-19,-5,17,-5],[-16,-5,15,-6],[-10,-5,9,-8],[-10,-7,8,-5],[-18,-5,17,-5]])[r];
  if(dash)feet=(F?femaleTumble:tumble)[r][f];
  const leather=id==='sandal_rimba'?'#1d5544':'#522e22';
  for(let k=0;k<4;k+=2){
    const x=feet[k],y=feet[k+1];
    g.save();g.translate(x,y);
    g.fillStyle=leather;g.fillRect(-3.7,-2.1,7.4,2.8);
    g.fillStyle='#dba952';g.fillRect(-3.7,-1.9,7.4,.62);
    if(id!=='celana'){
      g.rotate(k?-.45:.45);g.fillStyle=leather;g.fillRect(-2,-1,1.8,6);
      g.fillStyle='#c99852';g.fillRect(-2,-.6,.55,5);
    }
    g.restore();
  }
}
export function fitPesilat(g,s,e){
  if(!atlas)return;
  const {r,f,F,hx,hy,x,y,u,v,attack,cast,dash}=s;
  const width=(F?19:22)*[1,.92,.66,.86,1][r];
  const length=Math.max(10,Math.hypot(hx-x,hy-y)-8);
  const tilt=Math.atan2(hx-x,y-hy);
  const back=r>=3;
  g.save();g.globalCompositeOperation='source-atop';
  g.save();guard(g,s);
  if(F&&back)protect(g,hx-4,hy+3,hx-7,hy+12);
  g.save();g.translate(x,y);g.rotate(tilt);
  if(e.chest){
    const style=e.chest.base==='baju_rimba'?2:e.chest.base==='baju_gelap'?1:0;
    g.globalAlpha=back?.79:.92;
    if(back){
      // Solid back panel with a single embroidered motif, no second collar.
      g.save();
      g.beginPath();g.moveTo(-width*.47,-length*.92);g.lineTo(0,-length);
      g.lineTo(width*.47,-length*.92);g.lineTo(width*.34,0);g.lineTo(-width*.34,0);g.closePath();
      g.clip();
      g.fillStyle=['#1d2136','#581721','#113e34'][style];
      g.fillRect(-width/2,-length,width,length+1);
      const [a,b,c,d]=crops[style];
      g.drawImage(atlas,(a+c*.52)/2,(b+d*.33)/2,c*.155,d*.285,
        -width*.33,-length*.85,width*.66,length*.79);
      g.restore();
    }else stamp(g,style,-width/2,-length,width,length+2);
    g.globalAlpha=1;
  }
  if(e.amulet&&!e.amulet.base.startsWith('jimat')){
    const id=e.amulet.base;
    const ax=r===2?width*.28:r===1?2:0,ay=-length*.61;
    if(back){
      // Only the fastening shows at the nape.
      stamp(g,7,-2,-length,4,4);
    }else{
      stamp(g,id==='kalung_gelap'?8:7,ax-3,ay-4,6,8);
      dot(g,ax,ay,1.45,id==='kalung_ro'?'#58ffec':id==='kalung_gelap'?'#ff5140':'#ffcc77');
    }
  }
  g.restore();
  g.save();g.translate(x,y);g.rotate(tilt*.28);
  if(e.legs){
    const id=e.legs.base,style=id==='celana'?3:id==='sandal'?4:5;
    const drift=(r>0&&r<4?-.25:0)+(attack?-.23:dash?-.34:cast?.08:[0,.1,-.08,-.1,.08][f]);
    g.save();g.transform(1,0,drift,1,0,0);
    g.globalAlpha=.91;
    stamp(g,style,-width*.5,-2.7,width,attack||dash?12:17);
    g.restore();
  }
  if(e.amulet?.base.startsWith('jimat')){
    const ax=(back?1:-1)*width*.29;
    stamp(g,8,ax-2.8,-2,5.6,10);
    dot(g,ax,1,1.15,e.amulet.base==='jimat_ro'?'#59ffeb':'#ffbb4d');
  }
  g.restore();
  if(e.legs)footwear(g,s,e.legs.base);
  g.restore();
  if(e.helm){
    g.save();g.translate(hx,hy-2);g.rotate(tilt*.48);
    stamp(g,6,-5.4,-3,10.8,5.4);g.restore();
  }
  if(e.ring){
    dot(g,u,v,1.65,'#81401b');dot(g,u,v,1.24,'#efb955');dot(g,u-.25,v-.4,.7,'#fff2bb');
  }
  g.restore();
}
