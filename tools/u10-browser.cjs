const out=process.argv.includes('--u11')?'docs/u11/':'docs/u10/';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const stage=process.argv.includes('--before')?'before':'after';
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 for(const [width,height,mode] of [[1280,720,'desktop'],[900,450,'wide'],[844,390,'mobile'],[667,320,'compact'],[568,320,'small']]){
   const touch=mode!=='desktop';
   const page=await b.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(process.env.BASE_URL+'?shot=1&scene=game&class=satria&gender=female&frames=2&seed=10&depth=3');
   await page.locator('#shot-report').waitFor({state:'attached',timeout:90000});
   await page.evaluate(async()=>{
     const {app}=await import('./src/main.js');
     const {setLanguage}=await import('./src/i18n.js');
     const {setFontScale}=await import('./src/ui.js');
     const {makeCharacter}=await import('./src/classes.js');
     const {newTrial,draft}=await import('./src/trial.js');
     const {loadSkillArt}=await import('./src/painted.js');
     await loadSkillArt();
     window.drawCase=(cls,kind)=>{
       const legacy=kind.startsWith('legacy'),seed=kind==='trial-first'?16:10;
       setLanguage(kind.endsWith('en')?'en':'id');
       app.character=makeCharacter(cls,'Rimba','female');
       if(legacy)app.character.pendingUpgrade=true;
       app.goNow('game',legacy?{seed,depth:3}:{trial:newTrial({cls,name:'Rimba',gender:'female'},seed)});
       if(!legacy){
         const pair=cls==='pemburu'?['pierce','venom']:cls==='dukun'?['bounce','thrift']:['wide','finisher'];
         const r=app.scene.trial;
         for(r.seed=1;r.seed<5000;r.seed++)if(draft(r)[0]===pair[kind==='trial-first'?0:1])break;
       }
       app.scene.messageT=0;app.interface.signature='';app.draw();
       document.activeElement.blur();
     };
   });
   const classes=mode==='mobile'?['satria','pemburu','dukun','pesilat']:['satria'];
   for(const cls of classes){
     for(const kind of ['legacy','trial','trial-first','legacy-en','trial-en']){
       await page.evaluate(([cls,kind])=>drawCase(cls,kind),[cls,kind]);
       await page.waitForTimeout(200);
       const ids=await page.locator('.inheritance button').evaluateAll(els=>els.map(el=>el.dataset.legacy||el.dataset.pick));
       const pair=cls==='pemburu'?['pierce','venom']:cls==='dukun'?['bounce','thrift']:['wide','finisher'];
       assert.ok(ids.includes(pair[kind==='trial-first'?0:1]),JSON.stringify({cls,kind,ids}));
       await page.screenshot({path:out+mode+'-'+cls+'-'+kind+'-'+stage+'.png'});
     }
   }
   assert.deepEqual(errors,[]);console.log(mode,stage);
   await page.close();
 }
 }finally{await b.close()}
})()
