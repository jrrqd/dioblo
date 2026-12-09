// Capture the real 60 Hz practice simulation with the native offline audio mix.
// Run with tools/serve.py on 8931, Chrome, Playwright and ffmpeg installed.
const { chromium }=require('playwright');
const fs=require('node:fs'), path=require('node:path'), {execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'dioblo-takes-'));
const dest=path.resolve(process.argv[2]||'../dioblo-guardians.mp4');
const shots=[
 ['buto_ijo','fault','satria'],['sundel_bolong','blossom','pemburu'],
 ['bujang_ganong','firewheel','dukun'],['rangda','wrath','satria'],
 ['nyai_roro_kidul','breakers','pemburu'],['batara_kala','eclipse','dukun']
];
const ff=(...args)=>execFileSync('ffmpeg',['-v','error','-y',...args],{cwd:dir});
(async()=>{
 console.log(dir);
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:810}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8931/?shot=1&scene=game&frames=4&seed=111');
 await page.waitForSelector('#shot-report',{state:'attached'});
 for(const [index,[id,drill,cls]] of shots.entries()){
  await page.evaluate(async({id,drill,cls,index})=>{
   const {app}=await import('./src/main.js'),audio=await import('./tools/reel-audio.mjs');
   const {dangerAt}=await import('./src/boss-patterns.js');
   await app.assetsLoaded;
   Math.random=(await import('./src/dungeon.js')).mulberry32(1209+index);
   await audio.beginReelAudio(app.audio,{seed:710+index});
   app.goNow('game',{id,drill,cls,practice:true});
   const g=app.scene,b=g.opponent,p=g.player,i=app.input;
   if(!g.drill)throw Error('Unknown move '+drill);
   app.draw();
   const r=(await import('./src/temple-renderer.js')).templeRenderer();
   await Promise.all([g.heroReady,r.ready,r.courtLight.ready,(await import('./src/sorcery.js')).loadSorcery(id).ready,(await import('./src/monster-motion.js')).warmFloor(g.enemies)]);
   let tick=0,spot,cast,active=0;
   const v={x:0,y:0};
   i.moveVector=()=>v;
   window.captureFrame=()=>{
    for(let sub=0;sub<2;sub++,tick++){
     if(b.cast&&b.state==='wind'&&b.cast!==cast){cast=b.cast;spot=null;active++}
     if(b.state==='wind'&&cast.windup-b.wind>.26&&!spot){
      outer:for(let k=0;k<=30;k++)for(let j=0;j<32;j++){
       const a=j*Math.PI/16,x=p.x+.18*k*Math.cos(a),y=p.y+.18*k*Math.sin(a);
       if(g.canStand(x,y)&&[[0,0],[.18,0],[-.18,0],[0,.18],[0,-.18]].every(([u,w])=>!dangerAt(cast,x+u,y+w))){spot={x,y};break outer}
      }
     }
     if(b.state!=='wind')spot=null;
     const dx=(spot||b).x-p.x,dy=(spot||b).y-p.y,d=Math.hypot(dx,dy);
     const len=d>(spot ? .06 :cls==='satria'?1:2.8)?d*Math.SQRT2:Infinity;
     v.x=(dx-dy)/len;v.y=(dx+dy)/len;
     if(tick>45)i.down.add('attack');
     if(b.state==='attack'&&Math.floor(b.animT)===16)i.justPressed.add(active===1?'skill1':'skill2');
     if(tick===210)i.justPressed.add('skill2');
     app.step();audio.tickReelAudio();
    }
    app.draw();
    if(app.fatal||app.scene!==g)throw Error('capture interrupted');
    return app.canvas.toDataURL('image/jpeg',.95).split(',')[1];
   };
   window.mix=async()=>({wav:await audio.finishReelAudio(),casts:active,hp:p.hp,boss:b.hp});
  },{id,cls,drill,index});
  for(let frame=0;frame<210;frame++){
   const data=await page.evaluate(()=>window.captureFrame());
   fs.writeFileSync(path.join(dir,String(frame).padStart(4,'0')+'.jpg'),Buffer.from(data,'base64'));
  }
  const {wav,...stats}=await page.evaluate(()=>window.mix());
  fs.writeFileSync(path.join(dir,index+'.wav'),Buffer.from(wav,'base64'));
  ff('-framerate','30','-i','%04d.jpg','-frames:v','210','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p',index+'.mp4');
  console.log(id,stats);
  if(errors.length)throw Error(errors.join(', '));
 }
 for(const ext of ['mp4','wav'])fs.writeFileSync(path.join(dir,ext+'.txt'),shots.map((s,i)=>'file '+i+'.'+ext).join('\n'));
 ff('-f','concat','-safe','0','-i','mp4.txt','-f','concat','-safe','0','-i','wav.txt','-c:v','copy','-af','afade=t=in:st=0:d=0.08,afade=t=out:st=41.5:d=0.5','-c:a','aac','-b:a','192k','-movflags','+faststart',dest);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
