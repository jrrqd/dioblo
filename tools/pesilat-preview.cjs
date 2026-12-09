// Capture two independent temporary practice duels with ordinary game inputs.
// Requires the local development server on 8931, Playwright, Chrome and ffmpeg.
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {execFileSync}=require('node:child_process');
const out=path.resolve(__dirname,'../docs/shots');
const encodeOnly=process.argv[2]==='--encode';
const work=encodeOnly ? path.resolve(process.argv[3]) : fs.mkdtempSync(path.join(os.tmpdir(),'dioblo-pesilat-'));
const takes=[
  {id:'buto_ijo',gender:'male',seed:9327,frames:270},
  {id:'rangda',gender:'female',seed:1337,frames:336}
];
const ff=(...args)=>execFileSync('ffmpeg',['-nostdin','-loglevel','error','-y',...args],{cwd:work});
async function prepare(take) {
  const {app}=await import('./src/main.js');
  const {mulberry32}=await import('./src/dungeon.js');
  const reel=await import('./tools/reel-audio.mjs');
  const {warmFloor}=await import('./src/monster-motion.js');
  await app.assetsLoaded;
  Math.random=mulberry32(take.seed);
  await reel.beginReelAudio(app.audio,{seed:take.seed});
  app.goNow('game',{id:take.id,cls:'pesilat',gender:take.gender,practice:true});
  const g=app.scene,p=g.player,b=g.opponent,input=app.input;
  if(g.char.gender!==take.gender||g.char.cls!=='pesilat')throw Error('Unexpected hero');
  app.draw();
  const gpu=(await import('./src/temple-renderer.js')).templeRenderer();
  const [hero]=await Promise.all([g.heroReady,warmFloor(g.enemies),gpu.ready,gpu.courtLight.ready,
    (await import('./src/sorcery.js')).loadSorcery(take.id).ready]);
  if(!hero?.every(Boolean))throw Error('Pending hero sheets');
  const tones={},casts={},moves={},velocity={x:0,y:0};
  const original=g.combatVfx.emit.bind(g.combatVfx);
  g.combatVfx.emit=(kind,x,y,options)=>{
    if(kind==='pesilat') {
      const key=options.move+':'+options.stage+(options.move==='strike'&&!options.hit?' miss':'');
      tones[key]=(tones[key]||0)+1;
    }
    return original(kind,x,y,options);
  };
  input.moveVector=()=>velocity;
  const second=take.gender==='female';
  const script=second ? {18:'skill1',87:'skill2',170:'skill4',326:'skill5',380:'skill1',416:'skill3',502:'skill2',604:'skill1'}
    : {18:'skill1',75:'skill3',145:'skill2',214:'skill4',299:'skill5',409:'skill1'};
  let tick=0,lastCast=null,evaded=-1000;
  window.recordTwo=()=>{
    for(let sub=0;sub<2;sub++,tick++) {
      const dx=b.x-p.x,dy=b.y-p.y,d=Math.max(.01,Math.hypot(dx,dy));
      // Approach on the near shoulder. This is ordinary directional input
      // and keeps the smaller hero legible beside a large boss silhouette.
      const side=tick<(second?100:145) ? -1 : 1;
      const ax=dx+side*.86+.24,ay=dy-side*.86+.24;
      const distance=Math.hypot(ax,ay);
      let vx=distance>.13?ax/distance:0,vy=distance>.13?ay/distance:0;
      if((tick>80 && tick<133) || (tick>270 && tick<302)){
        vx=dx/d*.26+dy/d*.85;
        vy=dy/d*.26-dx/d*.85;
      }
      if(b.cast && b.state==='wind') {
        if(b.cast!==lastCast) {
          lastCast=b.cast;
          casts[b.cast.kind]=(casts[b.cast.kind]||0)+1;
        }
        // Guard the first close warning, evade a later release.
        if(b.wind<.23 && tick>150 && tick-evaded>155 && !p.dashCd && !p.silatGuard) {
          vx=dy/d;vy=-dx/d;
          input.justPressed.add('dash');
          evaded=tick;
        }
      }
      velocity.x=(vx-vy)*Math.SQRT1_2;
      velocity.y=(vx+vy)*Math.SQRT1_2;
      if(tick>31)input.down.add('attack');
      else input.down.delete('attack');
      const key=script[tick];
      if(key) input.justPressed.add(key);
      app.step();
      reel.tickReelAudio();
      moves[p.anim]=(moves[p.anim]||0)+1;
    }
    if(app.fatal || g!==app.scene)throw Error('Scene ended at '+tick);
    app.draw();
    return {jpeg:app.canvas.toDataURL('image/jpeg',.95).split(',')[1],
      done:g.practiceResult==='won' && g.remaining<45};
  };
  window.finishTake=async()=>({wav:await reel.finishReelAudio(),audio:reel.reelAudioStats(),
    tones,casts,moves,hp:p.hp,bossHp:b.hp,hero,resolution:[app.canvas.width,app.canvas.height]});
}
function encode() {
 const reports=takes.map((_,i)=>JSON.parse(fs.readFileSync(path.join(work,'report'+i+'.json'))));
 const length=reports.reduce((sum,r)=>sum+r.audio.seconds,0);
 for(const [i,r] of reports.entries()) {
   ff('-framerate','30','-i','frames'+i+'/%04d.jpg','-frames:v',String(r.audio.ticks/2),
      '-vf','scale=1280:720:flags=lanczos:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p',
      '-c:v','libx264','-preset','medium','-crf','20','-maxrate','4700k','-bufsize','6800k',
      '-color_range','tv','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',i+'.mp4');
 }
 for(const ext of ['mp4','wav'])fs.writeFileSync(path.join(work,ext+'.txt'),takes.map((t,i)=>'file '+i+'.'+ext).join('\n'));
 ff('-f','concat','-safe','0','-i','mp4.txt','-f','concat','-safe','0','-i','wav.txt',
    '-c:v','copy','-af',`afade=t=in:st=0:d=0.065,afade=t=out:st=${(length-.35).toFixed(3)}:d=0.35`,
    '-c:a','aac','-b:a','192k','-movflags','+faststart',path.join(out,'pesilat-preview.mp4'));
 const left='[0:v]crop=456:513:514:145,scale=640:720:flags=lanczos[left]';
 const right='[1:v]crop=456:513:529:145,scale=640:720:flags=lanczos[right]';
 ff('-i','frames0/0077.jpg','-i','frames1/0012.jpg','-filter_complex',
    left+';'+right+';[left][right]hstack,drawbox=639:0:2:ih:color=0x28201d:t=fill',
    '-frames:v','1','-q:v','2',path.join(out,'pesilat-preview.jpg'));
}
(async()=>{
 console.log(work);
 if(encodeOnly)return encode();
 const {chromium}=require('playwright');
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try {
   const page=await browser.newPage({viewport:{width:1280,height:720}});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:8931/?shot=1&scene=game&class=pesilat&seed=93&frames=1');
   await page.waitForSelector('#shot-report',{state:'attached'});
   for(const [i,take] of takes.entries()) {
     await page.evaluate(prepare,take);
     const framesDir=path.join(work,'frames'+i);
     fs.mkdirSync(framesDir);
     for(let f=0;f<take.frames;f++) {
       const {jpeg:b64,done}=await page.evaluate(()=>window.recordTwo());
       fs.writeFileSync(path.join(framesDir,String(f).padStart(4,'0')+'.jpg'),Buffer.from(b64,'base64'));
       if(f%60===0)console.log(take.id,f);
       if(done)break;
     }
     const {wav,...metrics}=await page.evaluate(()=>window.finishTake());
     fs.writeFileSync(path.join(work,i+'.wav'),Buffer.from(wav,'base64'));
     fs.writeFileSync(path.join(work,'report'+i+'.json'),JSON.stringify(metrics,null,2));
     console.log(take.id,JSON.stringify(metrics));
     if(errors.length)throw Error(errors.join('\n'));
   }
   encode();
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
