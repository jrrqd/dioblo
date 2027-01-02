const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 for(const [width,height] of [[1280,720],[568,320]]){
   const touch=width===568;
   const page=await b.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(process.env.BASE_URL+'?scene=hub&class=pemburu&panel=kitab&seed=303');
   await page.evaluate(async()=>{
     window.appTest=(await import('./src/main.js')).app;
   });
   await page.waitForFunction(()=>appTest.scene?.panel==='kitab');
   await page.evaluate(async()=>{
     window.g=appTest.scene;
     const {rollItem}=await import('./src/items.js');
     g.char.inv=Array.from({length:9},()=>rollItem('keris',1));
     g.char.gold=401;g.char.skillPoints=2;g.layoutPanel();
   });
   const act=async key=>{
     const {x,y,w,h}=await page.evaluate(key=>{
       const l=g._lay,rect=appTest.canvas.getBoundingClientRect();
       const b=key==='done'?g.buttons[0]:key==='descend'?g.buttons.at(-1):key.split('.').reduce((o,k)=>o[k],l);
       return {x:rect.x+(b.x+b.w/2)*rect.width/480,y:rect.y+(b.y+b.h/2)*rect.height/270,
        w:b.w*rect.width/480,h:b.h*rect.height/270};
     },key);
     assert.ok(w>=44 && h>=44,key+' '+w+' '+h);
     if(touch)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
   };
   const wait=fn=>page.waitForFunction(fn,null,{timeout:9000});
   await act('rows.4.action');await wait(()=>g.char.skillPoints===1 && g._lay.rows[4].rank===1);
   await act('close');await wait(()=>!g.panel);
   await page.evaluate(()=>g.openPanel('kiai'));
   await act('shop.0.action');await wait(()=>g.char.gold===281);
   await act('offers.2.action');await wait(()=>g.char.blessings.length===1 && g._lay.offers.length===1);
   await act('close');await wait(()=>!g.panel);
   await page.evaluate(()=>g.openPanel('lumbung'));
   await act('cols.1.next');await wait(()=>g._lay.cols[1].page===1);
   await act('cols.1.next');await wait(()=>g._lay.cols[1].page===2);
   await act('cols.1.items.0.action');await wait(()=>g.char.inv.length===8 && g._lay.cols[1].page===1);
   await act('cols.0.items.0.action');await wait(()=>g.char.inv.length===9);
   await act('toggle');await wait(()=>!!g._lay.equipped);
   await act('close');await wait(()=>!g.panel);
   await page.evaluate(()=>{g.char.hp=1;g.char.mana=1;g.openPanel('meditasi')});
   await wait(()=>g.char.hp>1 && g.char.mana>1);
   await act('done');await wait(()=>!g.panel);
   await page.evaluate(()=>{g.char.deepest=5;g.openPanel('pintujelajah')});
   await act('floors.2.target');await wait(()=>g._lay.sel===3);
   await act('descend');await wait(()=>appTest.sceneName==='game'&&appTest.scene.depth===3);
   assert.deepEqual(errors,[]);
   console.log(width,'Kitab learn, Kiai purchase/third blessing, Lumbung page/transfer/toggle, meditation and descent to L3 passed');
   await page.close();
 }
 }finally{await b.close()}
})()
