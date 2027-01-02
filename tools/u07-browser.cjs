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
   await page.goto(process.env.BASE_URL+'?shot=1&scene=hub&class=pemburu&panel=kitab&frames=2&seed=303');
   await page.evaluate(async()=>{
     window.appTest=(await import('./src/main.js')).app;
   });
   await page.waitForFunction(()=>appTest.scene?.hub);
   await page.waitForTimeout(1100);
   await page.evaluate(async()=>{
     const {setLanguage}=await import('./src/i18n.js');
     const {setFontScale}=await import('./src/ui.js');
     const {BASE_ITEMS,rollItem}=await import('./src/items.js');
     const {mulberry32}=await import('./src/dungeon.js');
     const g=appTest.scene;
     window.drawCase=kind=>{
       const large=kind.endsWith('-en'),panel=kind.split('-')[0];
       setLanguage(large?'en':'id');setFontScale(large?1.4:1);
       const rng=mulberry32(303);
       Object.assign(g.char,{level:10,skillPoints:large?0:4,gold:large?48:401,blessings:[]});
       const items=Object.keys(BASE_ITEMS).filter(id=>BASE_ITEMS[id].slot);
       const make=i=>rollItem(items[(i*7)%items.length],10,rng,['putih','biru','kuning'][i%3]);
       g.char.inv=large?[]:Array.from({length:9},(_,i)=>make(i));
       appTest.data.stash=large?[]:Array.from({length:6},(_,i)=>make(i+4));
       g.openPanel(panel,mulberry32(303));g.layoutPanel();g.hover=-1;
       g.t=1;g.messageT=0;appTest.draw();
     };
     drawCase('kitab');
   });
   await page.waitForTimeout(450);
   if(stage==='after')await page.evaluate(async()=>{
     const {warmRewards}=await import('./src/reward-art.js');
     drawCase('kiai');
     await Promise.all([appTest.interface.emblemImage.decode(),warmRewards()]);
   });
   for(const kind of ['kitab','kiai','lumbung','kitab-en','kiai-en','lumbung-en']){
     await page.evaluate(k=>drawCase(k),kind);
     await page.screenshot({path:'docs/u07/'+mode+'-'+kind+'-'+stage+'.png'});
   }
   assert.deepEqual(errors,[]);console.log(mode,stage);
   await page.close();
 }
 }finally{await b.close()}
})()
