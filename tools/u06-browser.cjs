const {chromium}=require('playwright'),assert=require('node:assert/strict');
const stage=process.argv.includes('--before')?'before':'after';
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 for(const [width,height,mode] of [[1280,720,'desktop'],[844,390,'mobile'],[568,320,'small']]){
   const touch=mode!=='desktop';
   const page=await b.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(process.env.BASE_URL+'?shot=1&scene=hub&class=satria&frames=2&seed=303');
   await page.evaluate(async()=>{
     window.appTest=(await import('./src/main.js')).app;
   });
   await page.waitForFunction(()=>appTest.scene?.hub);
   await page.waitForTimeout(1100);
   await page.evaluate(async()=>{
     const {setLanguage}=await import('./src/i18n.js');
     const {setFontScale}=await import('./src/ui.js');
     const g=appTest.scene,x=g.px,y=g.py;
     window.drawCase=kind=>{
       const large=kind==='pintujelajah';
       setLanguage(large?'en':'id');setFontScale(large?1.4:1);
       Object.assign(g.char,{name:large?'Cakrawalanusantara':'Arjuna',level:60,gold:large?123456789:401});
       const s=g.hub.stations.find(s=>s.id===kind);
       g.px=g.cam.x=s?s.x+.95:x;g.py=g.cam.y=s?s.y+.15:y;
       g.t=1;g.messageT=0;appTest.draw();
       return g.nearestStation()?.id||'yard';
     };
     drawCase('yard');
   });
   await page.waitForTimeout(400);
   for(const kind of ['yard','kitab','pintujelajah']){
     assert.equal(await page.evaluate(k=>drawCase(k),kind),kind);
     if(stage==='after'){
       const action=page.locator('.recover-loot.hub-action');
       assert.equal(await action.isVisible(),touch && kind!=='yard');
       if(touch && kind!=='yard'){
         const r=await action.boundingBox();
         assert.ok(r.height>=44 && r.y+r.height<=height && r.x>width/4);
         assert.equal(await action.textContent(),kind==='kitab'?'Kitab':'Descent Gate');
       }
     }
     await page.screenshot({path:'docs/u06/'+mode+'-'+kind+'-'+stage+'.png'});
   }
   if(stage==='after'){
     await page.goto(process.env.BASE_URL+'?scene=hub&class=satria');
     await page.evaluate(async()=>{window.appTest=(await import('./src/main.js')).app});
     await page.waitForFunction(()=>appTest.input.hubWalk);
     const rect=await page.evaluate(()=>appTest.canvas.getBoundingClientRect().toJSON());
     const click=(x,y)=>(touch?page.touchscreen.tap.bind(page.touchscreen):page.mouse.click.bind(page.mouse))(
       rect.x+x*rect.width/480,rect.y+y*rect.height/270);
     await page.evaluate(()=>{
       const g=appTest.scene,s=g.hub.stations.find(s=>s.id==='kitab');
       g.px=g.cam.x=s.x+1;g.py=g.cam.y=s.y;
     });
     await page.waitForFunction(()=>appTest.scene.nearestStation()?.id==='kitab');
     if(touch)await page.locator('.hub-action').tap();
     else await click(240,252);
     await page.waitForFunction(()=>appTest.scene.panel==='kitab');
     assert.equal(await page.locator('.recover-loot').isVisible(),false);
     await page.keyboard.press('Escape');
     await page.waitForFunction(()=>appTest.input.hubWalk);
     await click(35,250);
     await page.waitForFunction(()=>appTest.sceneName==='title');
   }
   assert.deepEqual(errors,[]);console.log(mode,stage);
   await page.close();
 }
 }finally{await b.close()}
})()
