// Kumbookarno's feet are the origin in both renderers. The upper silhouette is
// also a pointer target, but it never expands the physical collision radius.
const poses=[
  [18,0,535,599,86], [631,66,623,517,69], [40,670,530,554,57], [632,602,587,646,94]
];
const steps=[
  [25,54,591,541,81], [678,13,532,589,86], [55,645,561,595,82], [673,640,535,605,86]
];
const finish=[
  [40,38,530,576,84], [648,15,594,610,78], [5,685,575,525,66], [588,805,666,416,51]
];
let main,walk,impact;
export let sealArt;
function sheet(name){
  const img=new Image();
  img.decoding='async';
  img.src=new URL('../assets/painted/'+name+'.webp',import.meta.url).href;
  return img;
}
export function warmGiant(){
  if(typeof Image==='undefined'||main)return;
  main=sheet('kumbookarno');
  walk=sheet('kumbookarno-stride');
  impact=sheet('kumbookarno-impact');
  sealArt=sheet('kumbookarno-seal');
}
export function giantPose(e,time){
  warmGiant();
  if(!main?.naturalWidth)return null;
  const steady=e.game?.app?.data?.settings?.reducedMotion;
  const rolling=!e.dead && e.state==='charge';
  const rising=e.state==='wind' && e.cast?.kind==='quake';
  const roaring=!e.dead && (rising || (e.showRoarUntil||0)>time && e.state!=='wind');
  const crouch=e.dead || e.state==='attack'||e.state==='wind';
  const moving=!steady && !rolling && !roaring && !crouch && e.anim==='walk' && walk?.naturalWidth;
  // Count steps by distance, including the backward retreat into a roll.
  const step=Math.floor(e.giantStride||0)%4;
  // Recovery is a unique kneeling pose. A fresh quake first shows the
  // knuckles hitting the ground. Both poses follow the server timer.
  let end=-1;
  if(e.dead)end=e.deadT<7 && !steady?2:3;
  else if(e.state==='attack'){
    const elapsed=(e.cast?.recovery||0)-e.recovery;
    end=e.cast?.kind==='quake' && elapsed<.26 && !steady?1:2;
  }else if(!steady && (rising && e.wind>e.cast.windup-.16 ||
       roaring && time<e.showRoarUntil-.72 || e.state==='wind' && e.wind>.88 && !rising))end=0;
  if(!impact?.naturalWidth)end=-1;
  const sheet=end>=0?impact:moving?walk:main;
  const frame=end>=0?finish[end]:moving?steps[step]:poses[rolling?2:roaring?3:crouch?1:0];
  const [x,y,w,height,h]=frame;
  const ratio=sheet.naturalWidth/1254;
  const breath=steady||moving||rolling||e.dead?0:Math.sin(time*3.7)*1.05;
  const dh=h+breath;
  const mirror=(e.faceX||0)>(e.faceY||0);
  const spin=rolling&&!steady ? (mirror?1:-1)*(e.cast?.at??time*12)*1.08 : 0;
  return {sheet,sourceX:x*ratio,sourceY:y*ratio,sw:w*ratio,sh:height*ratio,dw:h*w/height,dh,
    motion:end>=0,
    pivot:rolling?.94:.989,pivotX:.5,mirror,spin,bob:0};
}

export function kumAim(g,mx,my){
  if(!g.kumRoom)return null;
  const giant=g.enemies.find(e=>e.type==='kumbookarno'&&!e.dead);
  if(!giant)return null;
  const cam=g.cam,p=cam.project(giant.x,giant.y),s=cam.canvasScale||1;
  const pose=giantPose(giant,g.floorT);
  if(!pose)return null;
  const x=(mx-240)/s+240-p.x,y=(my-135)/s+135-p.y;
  const h=pose.dh*cam.zoom,w=pose.dw*cam.zoom;
  if((x/(w*.44))**2+((y+h*.44)/(h*.52))**2<=1)return {x:giant.x,y:giant.y};
  return null;
}

export function paintGiant(ctx,e,cam,time){
  const a=giantPose(e,time);
  if(!a)return e.draw(ctx,cam);
  const p=cam.project(e.x,e.y);
  const collapse=e.dead?Math.min(1,(e.deadT||0)/35):0;
  ctx.save();
  ctx.translate(p.x,p.y);
  ctx.globalAlpha=1-collapse;
  ctx.fillStyle='#100710ac';
  ctx.beginPath();ctx.ellipse(0,0,a.dw*.4,8,0,0,Math.PI*2);ctx.fill();
  if(!a.motion)ctx.scale(1,1-collapse*.82);
  ctx.translate(0,-a.dh*(a.pivot-.5));
  ctx.rotate(a.spin);
  if(a.mirror)ctx.scale(-1,1);
  ctx.drawImage(a.sheet,a.sourceX,a.sourceY,a.sw,a.sh,-a.dw/2,-a.dh/2,a.dw,a.dh);
  ctx.restore();
}
