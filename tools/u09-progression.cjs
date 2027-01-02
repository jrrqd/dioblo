const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
   const page=await b.newPage({viewport:{width:568,height:320},isMobile:true,hasTouch:true});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(process.env.BASE_URL+'?shot=1&scene=game&class=pemburu&frames=1&seed=303&depth=3');
   await page.locator('#shot-report').waitFor({state:'attached',timeout:90000});
   await page.evaluate(async()=>{
     const {app}=await import('./src/main.js');
     const {setLanguage}=await import('./src/i18n.js');
     const {makeCharacter}=await import('./src/classes.js');
     window.qa=app;
     window.setup=(cls,lang)=>{
       setLanguage(lang);
       app.character=makeCharacter(cls,'Rimba','female');
       app.character.level=25;
       app.goNow('game',{depth:3,seed:303});
       const g=app.scene,ui=app.interface;
       ui.update();g.showInv=true;ui.update();
       ui.gearView='skills';ui.signature='';ui.update();
     };
   });
   for(const cls of ['satria','pemburu','dukun','pesilat'])for(const lang of ['id','en']){
     await page.evaluate(([cls,lang])=>setup(cls,lang),[cls,lang]);
     assert.equal(await page.locator('.has-spells .pack-sets').count(),2);
     await page.locator('.pack-track.more').waitFor({state:'attached',timeout:2500});
     for(const [index,key] of ['specialization','mutation'].entries()){
       const btn=page.locator('.has-spells .pack-sets').nth(index).locator('button').last();
       await btn.tap();
       assert.ok(await page.evaluate(key=>!qa.character.progression?.[key],key));
       await btn.tap();
       await page.evaluate(()=>qa.interface.update());
       assert.ok(await page.evaluate(key=>!!qa.character.progression?.[key],key));
     }
     await page.evaluate(()=>{
       const g=qa.scene;g.showInv=false;qa.interface.update();qa.interface.tree.open();
     });
     for(let id=0;id<9;id++){
       const fits=await page.evaluate(id=>{
         const ui=qa.interface;ui.tree.selected=id;ui.update();
         const detail=ui.panel.querySelector('.tree-detail');
         const lanes=ui.panel.querySelector('.tree-lanes');
         return [ui.panel,detail,lanes].every(el=>el.scrollHeight<=el.clientHeight+1 && el.scrollWidth<=el.clientWidth+1);
       },id);
       assert.ok(fits,cls+' '+lang+' '+id);
     }
     await page.evaluate(()=>{qa.interface.tree.close();qa.interface.update()});
   }
   assert.deepEqual(errors,[]);console.log('568 × 320: 4 classes × 2 languages, two-step choices and 72 tree details passed.');
 }finally{await b.close()}
})();
