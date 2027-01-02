const {chromium}=require('playwright'),assert=require('node:assert/strict');
const stage=process.argv.includes('--before')?'before':'after';
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 for(const [width,height,mode] of [[568,320,'small'],[1280,720,'desktop'],[844,390,'mobile'],[667,320,'compact'],[900,450,'wide']]){
   const touch=mode!=='desktop';
   const p=await b.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(new URL('?shot=1&scene=game&class=pemburu&seed=303&depth=3&frames=2',process.env.BASE_URL).href);
   await p.locator('#shot-report').waitFor({state:'attached',timeout:90000});
   await p.evaluate(async()=>{
     window.qa=(await import('./src/main.js')).app;
     window.lang=(await import('./src/i18n.js')).setLanguage;
     const {newTrial}=await import('./src/trial.js');
     qa.data.settings.reducedMotion=true;
     window.result=(kind,cls,gender)=>{
       const won=kind==='win',r=newTrial({cls,gender,name:won?'Arjuna':'Rimba'},303);
       Object.assign(r.hero,{floor:5,runUpgrades:kind==='ended'?[]:cls==='pemburu'?['pierce','venom','ember']:['wide','finisher','ember'],kills:24,time:188.3,level:5});
       r.route='wild';r.bestChain=7;
       qa.goNow('game',{trial:r,depth:5,seed:303});
       const g=qa.scene;
       Object.assign(g.trial,{phase:'result',won,record:won,bestTime:won?189:0,pact:kind==='death'});
       g.player.dead=kind==='death';g.lastDamageSource='Buto Ijo';
       qa.interface.signature='';qa.draw();
     };
   });
   for(const kind of ['win','death']){
     await p.evaluate(k=>k==='win'?result(k,'satria','male'):result(k,'pemburu','female'),kind);
     for(const language of ['id','en']){
       await p.evaluate(l=>{lang(l);qa.interface.signature='';qa.draw()},language);
       await p.locator('.trial-actions').waitFor({timeout:5000});
       await p.waitForTimeout(300);
       await p.screenshot({path:'docs/u15/'+mode+'-'+kind+'-'+language+'-'+stage+'.png'});
       if(stage==='after'){
         const layout=await p.locator('.game-panel').evaluate(n=>({
           overflow:[n.scrollHeight-n.clientHeight,n.scrollWidth-n.clientWidth],
           buttons:Array.from(n.querySelectorAll('button'),b=>b.offsetHeight),
           outcome:n.querySelector('.trial-result').dataset.outcome,
           gifts:n.querySelectorAll('.trial-loot li').length
         }));
         assert.deepEqual(layout.overflow,[0,0],mode+' '+kind+' '+language);
         assert.equal(layout.buttons.length,3);
         assert.ok(layout.buttons.every(h=>h>=44));
         assert.equal(layout.outcome,kind);
         assert.equal(layout.gifts,kind==='win'?3:4);
       }
     }
   }
   if(stage==='after'&&mode==='small'){
     for(const cls of ['satria','pemburu','dukun','pesilat']){
       for(const gender of ['male','female']){
         await p.evaluate(([cls,gender])=>result('ended',cls,gender),[cls,gender]);
         const portrait=await p.locator('[data-outcome=ended] .trial-hero img').evaluate(async img=>{
           await img.decode();
           return [img.src.split('/').pop(),img.style.left];
         });
         assert.deepEqual(portrait,['epic-'+cls+'.webp',gender==='male'?'0%':'-100%']);
         assert.equal(await p.locator('.trial-loot').count(),0);
       }
     }
   }
   console.log(mode,stage,'passed');
   assert.deepEqual(errors,[]);
   await p.close();
 }
 }finally{await b.close()}
})();
