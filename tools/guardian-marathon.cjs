// One uninterrupted Boss Rush. Only controller-equivalent actions are fed to
// the normal simulation. Run with Chrome, ffmpeg and tools/serve.py on 8931.
const fs=require('node:fs'),path=require('node:path'),{once}=require('node:events');
const {spawn,execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const work=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'dioblo-rush-'));
const dest=path.resolve(process.argv[2]||'../dioblo-1.5-boss-rush.mp4');
(async()=>{
 console.log(work);
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 let encoder;
 try{
  const page=await browser.newPage({viewport:{width:1440,height:810}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8931/?shot=1&scene=title&frames=3');
  await page.waitForSelector('#shot-report',{state:'attached'});
  await page.evaluate(async()=>{
    const {app}=await import('./src/main.js');
    const {dangerAt}=await import('./src/boss-patterns.js');
    const {templeRenderer}=await import('./src/temple-renderer.js');
    const {mulberry32}=await import('./src/dungeon.js');
    const audio=await import('./tools/reel-audio.mjs');
    const saved=JSON.stringify(app.data);
    Math.random=mulberry32(120926);
    app.interface.openRun=true;app.scene.panel='gema';app.draw();
    const input=app.input,v={x:0,y:0};
    input.moveVector=()=>v;
    await audio.beginReelAudio(app.audio,{seed:978});
    window.hold=n=>audio.tickReelAudio(n*2);
    let last=null,cast,spot,wait=0;
    function findGap(g,c,p){
      for(let r=0;r<=5.1;r+=.18)for(let j=0;j<32;j++){
        const a=j*Math.PI/16,x=p.x+r*Math.cos(a),y=p.y+r*Math.sin(a);
        if(g.canStand(x,y)&&[[0,0],[.15,0],[-.15,0],[0,.15],[0,-.15]].every(([u,w])=>!dangerAt(c,x+u,y+w)))return {x,y};
      }
      return null;
    }
    window.nextFrame=async()=>{
      let stage;
      for(let k=0;k<2;k++){
        const g=app.scene;
        if(g.run && !g.finished && !g.practiceResult){
          if(g!==last){
            last=g;spot=cast=null;wait=0;stage=g.id;
            app.draw();
            const r=templeRenderer();
            await Promise.all([g.roundReady,r.ready,r.courtLight.ready]);
          }
          const b=g.opponent,p=g.player;
          if(b.state==='wind' && b.cast!==cast){cast=b.cast;spot=null;}
          if(b.state==='wind' && cast.windup-b.wind>=.2 && !spot){
            spot=findGap(g,cast,p);wait=cast.shape==='fan'?33:0;
          }
          if(b.state!=='wind' && b.state!=='charge' && wait--<=0)spot=null;
          const x=(spot||b).x-p.x,y=(spot||b).y-p.y;
          const d=Math.hypot(x,y),len=d>(spot ? .06 : 1.02)?d*Math.SQRT2:Infinity;
          v.x=(x-y)/len;v.y=(x+y)/len;
          input.down.add('attack');
          if(p.hp<p.stats.maxHp*.4&&g.char.potions.obat)input.justPressed.add('potion');
          if(p.mana>=18 && b.state==='attack' && !p.skillCds.sabet_ganda && Math.hypot(b.x-p.x,b.y-p.y)<1.4)input.justPressed.add('skill1');
        }
        app.step();audio.tickReelAudio();
      }
      app.draw();
      if(app.fatal)throw Error(app.fatal);
      const done=app.interface.runResult && app.sceneName==='title';
      return {stage,done,jpeg:app.canvas.toDataURL('image/jpeg',.93).split(',')[1]};
    };
    window.finishMix=async()=>{
      if(JSON.stringify(app.data)!==saved)throw Error('Campaign data changed');
      return {result:app.interface.runResult,wav:await audio.finishReelAudio()};
    };
  });
  await page.waitForSelector('.run-portrait.illustrated');
  const still=()=>page.screenshot({type:'jpeg',quality:94});
  const first=await still();
  encoder=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-threads','3','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','run.mp4'],{cwd:work,stdio:['pipe','ignore','inherit']});
  const ended=once(encoder,'exit');
  const send=async bytes=>{if(!encoder.stdin.write(bytes))await once(encoder.stdin,'drain');};
  for(let i=0;i<54;i++)await send(first);
  await page.evaluate(()=>{window.hold(54);document.querySelector('.run-play').click()});
  let n=0;
  for(;n<7200;n++){
    const {stage,done,jpeg}=await page.evaluate(()=>window.nextFrame());
    if(stage)console.log(stage,n);
    await send(Buffer.from(jpeg,'base64'));
    if(done)break;
  }
  if(n>=7200)throw Error('No result after four minutes');
  await page.evaluate(()=>{window.hold(75)});
  await page.waitForSelector('.run-portrait.illustrated');
  const last=await still();
  fs.writeFileSync(path.join(work,'results.jpg'),last);
  for(let i=0;i<75;i++)await send(last);
  encoder.stdin.end();
  const [status]=await ended;
  if(status!==0)throw Error('ffmpeg '+status);
  const {result,wav}=await page.evaluate(()=>window.finishMix());
  console.log(result,errors);
  if(result.result!=='won'||errors.length)throw Error('Run incomplete');
  fs.writeFileSync(path.join(work,'live.wav'),Buffer.from(wav,'base64'));
  execFileSync('ffmpeg',['-v','error','-y','-i','run.mp4','-i','live.wav','-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',dest],{cwd:work});
 }finally{if(encoder && encoder.exitCode===null)encoder.stdin.end();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
