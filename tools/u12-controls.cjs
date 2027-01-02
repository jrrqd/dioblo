const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 for(const [width,height] of [[1280,720],[844,390],[568,320]]){
   const touch=width<1000;
   const p=await b.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   const click=loc=>touch?loc.tap():loc.click();
   await p.goto(new URL('?primbon=kumbookarno',process.env.BASE_URL).href);
   await p.locator('.primbon-story').waitFor();
   await p.evaluate(async()=>{window.qa=(await import('./src/main.js')).app});
   const check=async()=>assert.deepEqual(await p.evaluate(()=>{
     const panel=qa.interface.panel;
     return [...panel.querySelectorAll('select,input,button')].filter(el=>el.getClientRects().length &&
       (!el.ariaLabel&&!el.innerText.trim()||el.offsetHeight<44||el.offsetWidth<44)).map(el=>[el.outerHTML.slice(0,80),el.offsetWidth,el.offsetHeight]);
   }),[]);
   await check();
   if(width===568){
     const story=p.locator('.primbon-story');
     await story.focus();
     await p.locator('.primbon-story + .pack-track.more').waitFor();
     await p.keyboard.press('ArrowDown');
     await p.locator('.primbon-story + .pack-track.above').waitFor();
     await story.evaluate(el=>el.scrollTop=0);
     const client=await p.context().newCDPSession(p);
     const box=await story.boundingBox();
     const swipe=(type,y)=>client.send('Input.dispatchTouchEvent',{type,
       touchPoints:y?[{x:Math.floor(box.x+box.width/2),y:Math.floor(box.y+y)}]:[]});
     await swipe('touchStart',box.height-10);
     for(let i=1;i<=8;i++)await swipe('touchMove',(box.height-10)*(1-i/9));
     await swipe('touchEnd');
     await p.waitForFunction(()=>document.querySelector('.primbon-story').scrollTop>0);
     await story.evaluate(el=>el.scrollTop=el.scrollHeight);
     await p.locator('.primbon-story + .pack-track.more').waitFor({state:'hidden'});
   }
   await click(p.locator('.primbon-pages button').first());
   assert.notEqual(await p.evaluate(()=>qa.interface.archive.id),'kumbookarno');
   await p.locator('.bestiary-layout aside select').first().selectOption('boss');
   if(touch)await p.locator('.primbon-quick').selectOption('buto_ijo');
   else await p.evaluate(()=>qa.interface.archive.select('buto_ijo'));
   await click(p.locator('.guide-switch button').last());
   await p.locator('.boss-moves').waitFor();
   await click(p.locator('.guide-switch button').first());
   await p.locator('.primbon-story').waitFor();
   await p.evaluate(()=>{qa.interface.settingsOpen=true;qa.draw()});
   await check();
   for(const name of ['music','effects']){
     const slider=p.locator('input[data-focus-key='+name+']');
     const box=await slider.boundingBox();
     if(touch)await p.touchscreen.tap(box.x+box.width*.4,box.y+22);
     else await slider.press('Home');
     const val=Number(await slider.inputValue());
     assert.ok(touch?Math.abs(val-40)<4:val===0);
     await slider.press('ArrowRight');
     assert.equal(await slider.getAttribute('aria-valuetext'),(val+1)+'%');
     assert.equal(await p.evaluate(n=>qa.audio.mix[n],name),(val+1)/100);
   }
   await p.locator('.language-select select').selectOption('en');
   await p.waitForFunction(()=>document.querySelector('.pack-header h2')?.textContent==='Settings');
   const muted=p.locator('[data-focus-key=muted]');
   await click(muted);
   await p.waitForFunction(()=>document.querySelector('[data-focus-key=muted]')?.ariaPressed==='true');
   if(touch)await click(p.locator('.pack-header button'));
   else {
     await p.locator('.pack-header button').focus();
     await p.keyboard.press('Shift+Tab');
     assert.equal(await p.evaluate(()=>document.activeElement.dataset.focusKey),'lowQuality');
     await p.keyboard.press('Escape');
   }
   await p.locator('.primbon-close').waitFor();
   await click(p.locator('.primbon-close'));
   await p.locator('.primbon-close').waitFor({state:'hidden'});
   assert.equal(await p.locator('#fatal:visible').count(),0);
   assert.deepEqual(errors,[]);console.log(width,'native controls, focus, guide, labels, navigation and close OK');
   await p.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
