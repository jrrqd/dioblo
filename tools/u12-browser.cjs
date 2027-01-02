const {chromium}=require('playwright'),assert=require('node:assert/strict');
const stage=process.argv.includes('--before')?'before':'after';
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 for(const [width,height,mode] of [[1280,720,'desktop'],[844,390,'mobile'],[568,320,'small'],[667,320,'compact'],[900,450,'wide']]){
   const touch=mode!=='desktop';
   const p=await b.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(new URL('?primbon=kumbookarno',process.env.BASE_URL).href);
   await p.locator('.primbon-story').waitFor();
   await p.evaluate(async()=>{
     window.qa=(await import('./src/main.js')).app;
     window.lang=(await import('./src/i18n.js')).setLanguage;
   });
   for(const language of ['id','en']){
     for(const kind of ['book','settings']){
       await p.evaluate(([language,kind])=>{
         lang(language);qa.interface.settingsOpen=kind==='settings';
         qa.interface.bestiaryId='kumbookarno';qa.interface.signature='';qa.draw();
       },[language,kind]);
       if(kind==='book')await p.waitForFunction(()=>qa.interface.archive.lastSheet?.naturalWidth>256);
       await p.waitForTimeout(180);
       await p.screenshot({path:'docs/u12/'+mode+'-'+kind+'-'+language+'-'+stage+'.png'});
     }
   }
   assert.equal(await p.locator('#fatal:visible').count(),0);
   assert.deepEqual(errors,[]);console.log(mode,stage);
   await p.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
