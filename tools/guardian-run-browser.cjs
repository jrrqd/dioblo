const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const root=process.env.BASE_URL||'http://127.0.0.1:8931/';
const dir=process.env.QA_OUT;
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const page=await b.newPage({viewport:{width:1366,height:768},hasTouch:true});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
 await page.goto(new URL('?rush=1',root).href);
 await page.locator('.run-play').waitFor({timeout:30000});
 if(dir)fs.mkdirSync(dir,{recursive:true});
 await page.waitForFunction(()=>document.querySelectorAll('.run-portrait.illustrated').length===6);
 const portraits=await page.evaluate(()=>[...document.querySelectorAll('.run-figure')].every(c=>{
   const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
   let bright=0;
   for(let i=3;i<a.length;i+=4)if(a[i]>128)bright++;
   return bright>1400;
 }));
 assert.ok(portraits,'Blank guardian preview');
 assert.equal(await page.locator('.asset-notice:visible').count(),0);
 const baseline=await page.evaluate(()=>JSON.stringify(localStorage));
 for(const lang of ['id','en']){
   await page.setViewportSize({width:1366,height:768});
   if(lang==='en')await page.evaluate(async()=>{
      const {app}=await import('./src/main.js');
      const {setLanguage}=await import('./src/i18n.js');
      setLanguage('en');app.interface.openRun=true;app.interface.signature='';
      app.draw();
   });
   for(const [width,height] of [[1366,768],[1024,600],[844,390],[667,375],[568,320],[390,844],[360,640],[320,568]]){
    await page.setViewportSize({width,height});
    if(height>=width){
      await page.locator('.rotate-hint[open]').waitFor();
      assert.equal(await page.evaluate(()=>document.elementFromPoint(10,10).className),'rotate-hint');
      continue;
    }
    await page.locator('.rotate-hint').waitFor({state:'hidden'});
    const layout=await page.evaluate(async()=>{
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      const root=document.querySelector('.game-panel'),box=root.getBoundingClientRect();
      const errors=[];
      for(const el of root.querySelectorAll('.run-play,.run-back,.run-actions select,.run-portrait,.run-portrait strong,.run-rules,.run-entry,.primbon-close,.primbon-quick,.primbon-trial button,.primbon-trial select')){
        if(!el.getClientRects().length)continue;
        const r=el.getBoundingClientRect();
        if(r.left<box.left-1||r.right>box.right+1||r.bottom>box.bottom+1||r.top<box.top-1||r.height<1||el.scrollWidth>el.clientWidth+2)errors.push([el.className,el.tagName,Math.round(r.width),Math.round(r.height),el.scrollWidth]);
      }
      if(root.scrollWidth>root.clientWidth+2||root.scrollHeight>root.clientHeight+2)errors.push('overflow');
      return errors;
    });
    if(dir && lang==='id')await page.screenshot({path:dir+'/'+width+'.jpg'});
    await page.locator('.run-back').click();
    const book=await page.evaluate(()=>{
      const p=document.querySelector('.game-panel'),r=p.getBoundingClientRect();
      return Array.from(p.querySelectorAll('.primbon-masthead button,.primbon-trial button,select')).filter(b=>{
        const t=b.getBoundingClientRect();
        return t.width && (t.left<r.left||t.right>r.right||t.bottom>r.bottom||b.tagName==='BUTTON' && b.scrollWidth>b.clientWidth+1);
      }).map(el=>el.className);
    });
    if(book.length||layout.length)errors.push({lang,width,layout,book});
    await page.locator('.run-entry').click();
   }
 }
 await page.setViewportSize({width:844,height:390});
 await page.locator('.run-actions select').selectOption('pemburu');
 await page.locator('.run-play').click();
 await page.locator('.exit-practice').waitFor();
 const state=await page.evaluate(async()=>{const {app}=await import('./src/main.js');return [app.scene.id,app.scene.run.cls]});
 assert.deepEqual(state,['buto_ijo','pemburu']);
 const ready=await page.evaluate(async()=>{
   const {app}=await import('./src/main.js'),g=app.scene;
   await Promise.race([g.roundReady,new Promise(r=>setTimeout(r,8500))]);
   return !g.readyTicks && !app.fatal;
 });
 assert.equal(ready,true);
 await page.waitForFunction(()=>document.querySelectorAll('.painted-skill').length===5);
 if(dir)await page.screenshot({path:dir+'/first-duel.jpg'});
 const tap=action=>page.locator('[data-action="'+action+'"]').tap();
 await tap('skill3');
 await page.locator('[data-action=skill3].recovering').waitFor({timeout:4000});
 await tap('dash');
 await page.locator('[data-action=dash].recovering').waitFor({timeout:4000});
 await tap('attack');
 await page.waitForFunction(async()=>{
    const {app}=await import('./src/main.js');
    return app.scene.player.attackCd>0 && !app.input.pointerActions.size;
 },null,{timeout:4000});
 if(dir)await page.screenshot({path:dir+'/cooldowns.jpg'});
 const combat=await page.evaluate(async()=>{
   const {app}=await import('./src/main.js');
   const g=app.scene;
   return [g.player.mana<g.player.stats.maxMana,g.roundTicks>0,!app.fatal];
 });
 assert.deepEqual(combat,[true,true,true]);
 await page.locator('.exit-practice').click();
 await page.locator('.run-play').waitFor();
 assert.equal(await page.locator('.run-actions select').inputValue(),'pemburu');
 assert.equal(await page.evaluate(()=>JSON.stringify(localStorage)),baseline);
 console.log('Six Guardians 16 layouts, touch launch, exit and campaign storage',JSON.stringify(errors));
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
