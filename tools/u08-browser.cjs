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
   await page.goto(process.env.BASE_URL+'?shot=1&scene=game&class=pemburu&gender=female&frames=2&seed=303&depth=3');
   await page.locator('#shot-report').waitFor({state:'attached',timeout:90000});
   await page.evaluate(async()=>{
     const {app}=await import('./src/main.js');
     const {setLanguage}=await import('./src/i18n.js');
     const {setFontScale}=await import('./src/ui.js');
     const {plainItem}=await import('./src/plain-item.js');
     const {warmRewards}=await import('./src/reward-art.js');
     const {warmHeroTravel}=await import('./src/hero-motion.js');
     const g=app.scene,c=g.char,ui=app.interface;
     await Promise.all([warmRewards(),warmHeroTravel(c.cls,c.gender)]);
     const ring=plainItem('cincin');ring.rarity='biru';
     ring.affixes=[{name:'Embun',stat:'cdr',kind:'prefix',value:12},{name:'Bayu',stat:'moveSpeed',kind:'suffix',value:10}];
     const inv=[ring,...['panah','baju','jimat','tombak','kalung','keris','sandal','cakra','topi','celana','sumpit'].map(plainItem)];
     Object.assign(c,{level:10,gold:401,name:'Rimba'});
     for(const id of ['panah_rimba','baju_rimba','kalung','topi','celana']){
       const it=plainItem(id);c.equipped[it.slot]=it;
     }
     g.showInv=true;g.messageT=0;
     window.appTest=app;
     window.drawCase=kind=>{
       const en=kind.endsWith('-en');
       setLanguage(en?'en':'id');setFontScale(en?1.4:1);
       c.inv=kind==='empty-en'?[]:en?inv.concat(Array.from({length:8},()=>plainItem('baju'))):inv;
       ui.gearView=kind.startsWith('hero')?'equipped':'bag';ui.gearSlot=null;
       ui.signature='';app.draw();
       const list=ui.panel.querySelector('.inventory-list');
       list.scrollTop=kind==='end'?list.scrollHeight:0;
     };
     drawCase('bag');
   });
   await page.waitForTimeout(400);
   let close;
   for(const kind of ['bag','hero','end','hero-en','empty-en']){
     await page.evaluate(k=>drawCase(k),kind);
     await page.waitForTimeout(120);
     if(stage==='after'){
       const result=await page.evaluate(()=>{
         const panel=appTest.interface.panel,list=panel.querySelector('.inventory-list');
         const bounds=el=>el.getBoundingClientRect(),box=bounds(panel);
         const mirror=panel.querySelector('.hero-mirror');
         const title=bounds(panel.querySelector('h2'));
         const buttons=[...panel.querySelectorAll('button')].filter(el=>{
           const rect=bounds(el);return rect.width<43.9||rect.height<43.9;
         }).map(el=>el.dataset.focusKey);
         return {buttons,clip:list.scrollWidth-list.clientWidth,mirror:mirror?mirror.scrollHeight-mirror.clientHeight:0,
           title:title.width>0 && title.right<bounds(panel.querySelector('.pack-views')).left+1,
           inside:box.top>=0 && box.left>=0 && box.bottom<=innerHeight+1 && box.right<=innerWidth+1,
           close:bounds(panel.querySelector('[data-focus-key=close]')).toJSON()};
       });
       assert.ok(result.inside && result.title && result.clip<=1 && result.mirror<=1 && !result.buttons.length,mode+' '+kind+' '+JSON.stringify(result));
       close??=result.close;
       assert.deepEqual(result.close,close);
     }
     await page.screenshot({path:'docs/u08/'+mode+'-'+kind+'-'+stage+'.png'});
   }
   if(stage==='after'){
     await page.evaluate(()=>drawCase('end'));
     const tab=async key=>{
       const control=page.locator('.pack-views [data-focus-key='+key+']');
       if(touch)await control.tap();else await control.click();
       await page.evaluate(()=>appTest.interface.update());
       assert.deepEqual(await page.locator('.pack-header>button').evaluate(el=>el.getBoundingClientRect().toJSON()),close);
     };
     const scroll=()=>page.locator('.inventory-list').evaluate(el=>el.scrollTop);
     const end=await scroll();assert.ok(end>0);
     await tab('equipped');assert.equal(await scroll(),0);
     await tab('skills');await tab('bag');assert.equal(await scroll(),end);
     const target=page.locator('[data-focus-key^=drop-]').last();
     if(touch)await target.tap();else await target.click();
     await page.evaluate(()=>appTest.interface.update());
     assert.equal(await page.evaluate(()=>appTest.scene.char.inv.length),11);
     const gamepad=await page.evaluate(()=>{
       const ui=appTest.interface,pad=appTest.input.pad;
       const move=(step,taps=0)=>{
         pad.dialog(ui.panel,taps,step,'dialog:inventory');
         ui.update();
       };
       pad.selected=0;
       move('right');move('right',1);
       const equipped=ui.gearView;
       move('left',1);
       const bag=ui.gearView;
       const list=ui.panel.querySelector('.inventory-list');
       list.scrollTop=0;
       for(let i=0;i<12;i++)move('down');
       const scrolled=list.scrollTop>0;
       move(null,2);
       return {equipped,bag,scrolled,closed:!appTest.scene.showInv};
     });
     assert.deepEqual(gamepad,{equipped:'equipped',bag:'bag',scrolled:true,closed:true});
   }
   assert.deepEqual(errors,[]);console.log(mode,stage);
   await page.close();
 }
 }finally{await b.close()}
})()
