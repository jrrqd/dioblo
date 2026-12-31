// Local, alternating fixed-step comparison. Draw timings include JS submission,
// not GPU completion or vsync. Both builds must support deterministic captures.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const events=[...new Set(['trial','trial-encounters','blessings-engine','legendaries','combat-feel']
  .flatMap(id=>[...fs.readFileSync(__dirname+'/../src/'+id+'.js','utf8')
    .matchAll(/emitGameplayEvent\(\w+,\s*'([^']+)'/g)].map(m=>m[1])))];
const url=process.env.BASE_URL||'http://127.0.0.1:19365/';
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  const errors=[];
  try {
    const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
    page.on('pageerror',e=>errors.push(e.message));
    const open=async host=>{
      await page.goto(new URL('?shot=1&scene=game&class=pemburu&gender=female&depth=4&skills=2&seed=17&frames=2',host).href);
      await page.locator('#shot-report').waitFor({state:'attached'});
      await page.evaluate(async()=>{window.game=(await import('./src/main.js')).app;});
    };
    if(process.env.PROD_URL){
      const records={previous:[],candidate:[]};
      for(const label of ['previous','candidate','candidate','previous','previous','candidate']){
        await open(label==='candidate'?url:process.env.PROD_URL);
        await page.keyboard.down('Space');
        const result=await page.evaluate(async()=>{
          const g=game.scene, samples=[];
          const {templeRenderer}=await import('./src/temple-renderer.js');
          for(let batch=0;batch<13;batch++){
            const start=performance.now();
            for(let i=0;i<5;i++){game.step();game.draw();}
            if(batch)samples.push((performance.now()-start)/5);
            await new Promise(r=>requestAnimationFrame(r));
          }
          return {samples,depth:g.depth,time:g.floorT,attack:g.char.tutorial.attack,webgl:!!templeRenderer(),dead:g.player.dead};
        });
        await page.keyboard.up('Space');
        console.log(label,JSON.stringify(result));
        assert.ok(result.attack && !result.dead && result.depth===4 && result.time>0);
        records[label].push(...result.samples);
      }
      for(const [label,values] of Object.entries(records)){
        values.sort((a,b)=>a-b);
        console.log(label,'ms per step + draw',values.length,'p50',values[17],'p95',values[34]);
      }
    }
    await open(url);
    const tested=await page.evaluate(async types=>{
      const {handleGameplayEvent}=await import('./src/visual-events.js');
      const {resetAudioThrottle}=await import('./src/audio-polish.js');
      const ctx=new AudioContext();
      await ctx.resume();
      const bus=ctx.createGain();
      let sound=0,visual=0;
      const connect=AudioNode.prototype.connect;
      AudioNode.prototype.connect=function(...args){
        if(args[0]===bus)sound++;
        if(args[0]===ctx.destination)throw Error('Bypassed mixer');
        return connect.apply(this,args);
      };
      try{
        const probe={audio:{ctx,sfxGain:bus},player:{x:2,y:2},combatVfx:{emit(){visual++}}};
        for(const type of types){
          sound=visual=0;resetAudioThrottle();
          if(!handleGameplayEvent(probe,{type,x:3,y:3,dx:0,dy:-1}) || !sound || !visual)
            throw Error('Missing audio graph or visual: '+type);
        }
        return types.length;
      }finally{AudioNode.prototype.connect=connect;await ctx.close();}
    },events);
    console.log(tested,'emitted event types connected to the SFX bus and VFX');
    assert.ok(tested>=25);
    await page.evaluate(()=>{
      const g=game.scene;
      g.char.level=25;g.showInv=true;game.draw();
      game.interface.gearView='skills';game.interface.signature='';game.draw();
    });
    for(const key of ['penembak_jitu','panah_guntur']){
      const b=page.locator('[data-focus-key="'+key+'"]');
      await b.tap();await b.tap();await page.evaluate(()=>game.draw());
    }
    const p=await page.evaluate(()=>game.character.progression);
    assert.equal(p.specialization,'penembak_jitu');assert.equal(p.mutation,'panah_guntur');
    assert.deepEqual(errors,[]);
    console.log('Mobile campaign specialization and mutation confirmed.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
