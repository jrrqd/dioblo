// Compare the same seeded session on the reference and the working tree.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const out='docs/u16/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 for(const [mode,width,height] of [['small',568,320],['desktop',1280,720],['mobile',844,390],['compact',667,320],['wide',900,450]]){
  for(const stage of ['before','after']){
   const after=stage==='after',touch=mode!=='desktop';
   const base=after?process.env.BASE_URL:process.env.BASELINE_URL;
   const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   const shot=async kind=>p.screenshot({path:out+[mode,kind,stage].join('-')+'.png'});
   await p.goto(base+'?shot=1&scene=hub&class=pemburu&panel=kitab&frames=2&seed=303');
   await p.locator('#shot-report').waitFor({state:'attached',timeout:90000});
   await p.evaluate(async()=>{
    window.qa=(await import('./src/main.js')).app;
    window.lang=(await import('./src/i18n.js')).setLanguage;
    window.rng=(await import('./src/dungeon.js')).mulberry32;
    qa.data.settings.reducedMotion=true;
    Object.assign(qa.scene.char,{deepest:5,gold:401,level:10,name:'Rimba',blessings:[]});
   });
   await p.waitForTimeout(650);
   for(const l of ['id','en']){
    for(const id of ['pintujelajah','meditasi','kitab','kiai','lumbung','gema']){
     const dims=await p.evaluate(([l,id])=>{
      lang(l);
      const g=qa.scene;
      g.closePanel();g.openPanel(id,rng(303));g.layoutPanel();g.hover=-1;g.messageT=0;g.t=1;
      qa.interface.signature='';qa.draw();
      const rect=document.getElementById('screen').getBoundingClientRect();
      return g.buttons.map(b=>Math.min(b.w*rect.width/480,b.h*rect.height/270));
     },[l,id]);
     await p.waitForTimeout(id==='gema'?300:50);
     await p.evaluate(()=>qa.draw());
     if(id!=='gema'&&touch&&after)assert.ok(Math.min(...dims)>=44,mode+id+JSON.stringify(dims));
     if(l==='id'||id==='pintujelajah'||id==='meditasi')await shot(id+'-'+l);
    }
   }
   await p.evaluate(()=>{lang('id');qa.scene.closePanel();qa.goNow('game',{depth:3,seed:303});qa.scene.messageT=0;qa.draw()});
   await p.waitForTimeout(480);
   for(const kind of ['hud','bag','skills']){
    await p.evaluate(k=>{
     const g=qa.scene;
     g.showInv=k!=='hud';qa.interface.gearView=k;qa.interface.signature='';qa.draw();
    },kind);
    await p.waitForTimeout(240);
    await p.evaluate(()=>qa.draw());
    await shot(kind);
   }
   if(after){
    await p.goto(base+'?scene=intro');
    await p.evaluate(async()=>{window.qa=(await import('./src/main.js')).app});
    await p.waitForFunction(()=>qa.scene?.phase==='ready');
    const gate=await p.evaluate(()=>[...document.querySelectorAll('.cinematic-overlay button')].filter(b=>b.offsetWidth).map(b=>[b.textContent,b.offsetWidth,b.offsetHeight]));
    console.log(mode,'intro',gate);
    await p.evaluate(()=>qa.scene.beginButton.click());
    for(const l of ['id','en']){
     const checks=await p.evaluate(async l=>{
      const {INTRO_SHOTS,INTRO_SHOT_SECONDS}=await import('./src/intro-manifest.js');
      (await import('./src/i18n.js')).setLanguage(l);
      const s=qa.scene;
      return INTRO_SHOTS.map((shot,i)=>{
       s.elapsed=i*INTRO_SHOT_SECONDS+.1;s.syncShot();s.refreshDOM();qa.draw();
       const rect=s.captions.getBoundingClientRect();
       return !!s.images[i]?.naturalWidth&&s.captions.textContent===shot[l]&&rect.bottom<=innerHeight&&rect.top>0&&rect.left>=0&&rect.right<=innerWidth;
      });
     },l);
     assert.ok(checks.every(Boolean),mode+l+checks);
    }
   }
   assert.deepEqual(errors,[]);
   await p.close();console.log(mode,stage,'passed');
  }
 }
 }finally{await browser.close()}
})();
