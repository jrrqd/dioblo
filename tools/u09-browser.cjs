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
     const {CLASSES}=await import('./src/classes.js');
     const {loadSkillArt}=await import('./src/painted.js');
     await loadSkillArt();
     const g=app.scene,c=g.char,ui=app.interface,tree=ui.tree;
     Object.assign(c,{level:10,gold:401,name:'Rimba',mastery:6});
     const ids=CLASSES[c.cls].skills;
     ids.forEach((id,i)=>c.skills[id]=[2,1,0,0,3][i]);
     g.player.refreshStats();g.messageT=0;
     window.appTest=app;
     window.drawCase=kind=>{
       const en=kind.endsWith('-en'),book=kind.startsWith('book');
       setLanguage(en?'en':'id');setFontScale(en?1.4:1);
       tree.close();g.showInv=false;ui.update();
       if(book){
         g.showInv=true;ui.update();
         ui.gearView='skills';ui.inspectedSkill=ids[en?2:4];ui.signature='';
       }else{
         tree.open();tree.selected=kind==='tree'?4:kind==='known'?0:8;
       }
       app.draw();
       ui.panel.querySelector(book?'[data-focus-key="'+ids[1]+'"]':'[data-focus-key="tree-'+tree.selected+'"]').focus();
     };
     drawCase('tree');
   });
   await page.waitForTimeout(450);
   for(const kind of ['book','tree','known','book-en','locked-en']){
     await page.evaluate(k=>drawCase(k),kind);
     await page.waitForTimeout(120);
     await page.screenshot({path:'docs/u09/'+mode+'-'+kind+'-'+stage+'.png'});
     if(stage==='after' && mode==='small' && (kind==='book'||kind==='tree')){
       const gray=await page.addStyleTag({content:'html {filter:grayscale(1)}'});
       await page.screenshot({path:'docs/u09/gray-'+kind+'.png'});
       await gray.evaluate(el=>el.remove());
     }
     if(stage==='after'){
       const book=kind.startsWith('book');
       const result=await page.evaluate(book=>{
         const p=appTest.interface.panel;
         const els=[...p.querySelectorAll(book?'.spell-slots button':'.tree-node')];
         const body=p.querySelector(book?'.inventory-list':'.tree-detail');
         const selected=els.filter(el=>el.ariaPressed==='true');
         const buttons=[...p.querySelectorAll('button')];
         return {
           states:els.map(el=>el.dataset.state),
           marks:els.filter(el=>el.querySelector('.jurus-mark')).length,
           selected:selected.length, focused:getComputedStyle(document.activeElement).outlineStyle,
           tooSmall:buttons.filter(b=>b.offsetWidth<44||b.offsetHeight<44).length,
           overflow:Math.max(p.scrollHeight-p.clientHeight,p.scrollWidth-p.clientWidth,body.scrollWidth-body.clientWidth,body.scrollHeight-body.clientHeight),
           disabled:p.querySelector('.tree-buy')?.disabled
         };
       },book);
       assert.equal(result.tooSmall,0);assert.equal(result.selected,1);
       assert.equal(result.focused,'dashed');
       assert.ok(result.overflow<=1,mode+' '+kind+' '+JSON.stringify(result));
       assert.equal(result.marks,book?5:9);
       assert.deepEqual(result.states,book?['known','known','locked','locked','known']:
         ['known','known','ready','known','ready','locked','ready','locked','locked']);
       if(!book)assert.equal(result.disabled,kind!=='tree');
     }
   }
   assert.deepEqual(errors,[]);console.log(mode,stage);
   await page.close();
 }
 }finally{await b.close()}
})()
