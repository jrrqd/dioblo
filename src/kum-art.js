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
// A header can expose naturalWidth long before WebGL can upload the image.
// Keep four small poses available even during a stalled first download.
const usable=img=>img?.complete && img.naturalWidth>0;
let main,walk,impact,preview;
export let sealArt;
function sheet(name,version=''){
  const img=new Image();
  img.decoding='async';
  img.src=new URL('../assets/painted/'+name+'.webp'+version,import.meta.url).href;
  return img;
}
export function warmGiant(){
  if(typeof Image==='undefined'||main)return;
  preview=new Image();
  preview.src=previewURL;
  main=sheet('kumbookarno');
  walk=sheet('kumbookarno-stride');
  impact=sheet('kumbookarno-impact', '?v=3');
  sealArt=sheet('kumbookarno-seal');
}
export function giantPose(e,time){
  warmGiant();
  const base=usable(main)?main:preview;
  if(!usable(base))return null;
  const steady=e.game?.app?.data?.settings?.reducedMotion;
  const rolling=!e.dead && e.state==='charge';
  const rising=e.state==='wind' && e.cast?.kind==='quake';
  const roaring=!e.dead && (rising || (e.showRoarUntil||0)>time && e.state!=='wind');
  const crouch=e.dead || e.state==='attack'||e.state==='wind';
  const moving=!steady && !rolling && !roaring && !crouch && e.anim==='walk' && usable(walk);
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
  if(!usable(impact))end=-1;
  const sheet=end>=0?impact:moving?walk:base;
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
  const rage=Math.min(3,e.healsUsed||0);
  const steady=e.game?.app?.data?.settings?.reducedMotion;
  const low=e.game?.app?.data?.settings?.lowQuality;
  // 3-Stage Kumbookarno Rage Escalation (keeps attack telegraphs 100% readable):
  // Stage 1: red skin undertones; Stage 2: stronger heat aura & ember rise;
  // Stage 3: molten fissures, volcanic ground halo & intensified crimson light.
  if(rage>=3 && !low){
    const pulse=steady?.7:.62+.38*Math.sin(time*9.5);
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    const halo=ctx.createRadialGradient(0,a.dh*.26,a.dw*.08,0,a.dh*.26,a.dw*.62);
    halo.addColorStop(0,`rgba(255,152,58,${(.28*pulse).toFixed(3)})`);
    halo.addColorStop(.55,`rgba(220,42,22,${(.18*pulse).toFixed(3)})`);
    halo.addColorStop(1,'rgba(120,10,8,0)');
    ctx.fillStyle=halo;
    ctx.beginPath();ctx.ellipse(0,a.dh*.28,a.dw*.6,a.dh*.22,0,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }
  if(rage===1)ctx.filter='saturate(155%) brightness(108%) sepia(24%) hue-rotate(-14deg)';
  else if(rage===2)ctx.filter='saturate(185%) brightness(116%) sepia(38%) hue-rotate(-20deg)';
  else if(rage>=3)ctx.filter='saturate(220%) brightness(124%) contrast(108%) sepia(48%) hue-rotate(-24deg)';
  ctx.drawImage(a.sheet,a.sourceX,a.sourceY,a.sw,a.sh,-a.dw/2,-a.dh/2,a.dw,a.dh);
  if(rage>=1 && !e.dead && !low){
    // Subtle glowing fissures & rising embers scaled by rage stage (bounded, zero allocations).
    ctx.filter='none';
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    const glow=steady?.55:.45+.45*Math.sin(time*(4+rage*2.2));
    ctx.strokeStyle=rage>=3?`rgba(255,214,112,${(.75*glow).toFixed(3)})`:`rgba(255,108,48,${(.45*glow).toFixed(3)})`;
    ctx.lineWidth=rage>=3?1.8:1.1;
    ctx.beginPath();
    ctx.moveTo(-a.dw*.14,-a.dh*.18);ctx.lineTo(-a.dw*.05,-a.dh*.04);ctx.lineTo(-a.dw*.11,a.dh*.1);
    if(rage>=2){ctx.moveTo(a.dw*.12,-a.dh*.16);ctx.lineTo(a.dw*.04,0);ctx.lineTo(a.dw*.13,a.dh*.14);}
    if(rage>=3){ctx.moveTo(-a.dw*.02,-a.dh*.26);ctx.lineTo(a.dw*.03,-a.dh*.09);ctx.lineTo(-a.dw*.04,a.dh*.08);}
    ctx.stroke();
    if(rage>=2 && !steady){
      const sparks=rage>=3?6:3;
      ctx.fillStyle=rage>=3?'#ffe28a':'#ff7d38';
      for(let i=0;i<sparks;i++){
        const u=(time*.9+i*1.37)%1;
        const sx=Math.sin(i*2.4+time*2.1)*a.dw*.32;
        const sy=a.dh*(.25-u*.72);
        ctx.globalAlpha=(1-u)*.85;
        ctx.fillRect(sx,sy,rage>=3?2.2:1.6,rage>=3?2.2:1.6);
      }
    }
    ctx.restore();
  }
  ctx.restore();
}

// cwebp -q 47 -alpha_q 60 -resize 256 256 assets/painted/kumbookarno.webp
const previewURL='data:image/webp;base64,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';
