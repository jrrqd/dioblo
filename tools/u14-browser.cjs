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
     window.chart=await import('./src/floor-chart.js');
     window.art=(await import('./src/scenes/menu-art.js')).painting;
   });
   await p.waitForFunction(()=>art('ui/floor-chart.webp'));
   for(const [kind,depth,seed] of [['dark',3,303],['light',8,735]]){
     await p.evaluate(async([depth,seed])=>{
       qa.goNow('game',{depth,seed});
       const g=qa.scene;
       g.showMap=true;g.messageT=0;
       if(depth===8)g.tirtaSpent=true;
       if(!chart.selectRoute(g,depth===8?'stairs':'treasure'))throw Error('Route missing');
       qa.draw();
     },[depth,seed]);
     await p.waitForTimeout(300);
     for(const language of ['id','en']){
       await p.evaluate(l=>{lang(l);qa.interface.signature='';qa.draw()},language);
       await p.waitForTimeout(100);
       await p.screenshot({path:'docs/u14/'+mode+'-'+kind+'-'+language+'-'+stage+'.png'});
     }
   }
   assert.equal(await p.locator('#fatal:visible').count(),0);
   assert.deepEqual(errors,[]);console.log(mode,stage);
   await p.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
