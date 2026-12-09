// Bake a compact version of the six in-game portraits and matching courts.
// The challenge selector can load before any full-resolution actor atlas.
const {chromium}=require('playwright'),fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const page=await b.newPage();
  await page.goto('http://127.0.0.1:8931/?shot=1&scene=title&frames=3');
  await page.waitForSelector('#shot-report',{state:'attached'});
  const data=await page.evaluate(async()=>{
    const {order}=await import('./src/guardian-run.js');
    const {loadMotion}=await import('./src/monster-motion.js');
    const {drawPainted}=await import('./src/painted.js');
    const atlas=document.createElement('canvas'),w=390,h=240;
    atlas.width=w*3;atlas.height=h*4;
    const ctx=atlas.getContext('2d');ctx.imageSmoothingQuality='high';
    for(const [i,id] of order.entries()){
      const scene=new Image();scene.src='./assets/painted/courts/'+id+'.webp';
      const [ready]=await Promise.all([loadMotion(id).loaded,scene.decode()]);
      if(!ready)throw Error(id);
      const x=i%3*w,y=Math.floor(i/3)*h;
      ctx.save();ctx.translate(x,y);
      ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
      if(!drawPainted(ctx,id,'idle',0,w*.5,h*.984,false,{x:1,y:0},h*.947))throw Error(id);
      ctx.restore();
      ctx.drawImage(scene,x,y+2*h,w,h);
    }
    return atlas.toDataURL('image/webp',.85).split(',')[1];
  });
  fs.writeFileSync('assets/ui/six-guardians.webp',Buffer.from(data,'base64'));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
