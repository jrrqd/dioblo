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
   await page.goto(process.env.BASE_URL+'?shot=1&scene=game&class=pemburu&gender=female&skills=2&frames=2&seed=303&depth=3');
   await page.locator('#shot-report').waitFor({state:'attached',timeout:90000});
   await page.evaluate(async()=>{
     const {app}=await import('./src/main.js');
     const {setLanguage}=await import('./src/i18n.js');
     const {setFontScale}=await import('./src/ui.js');
     const g=app.scene;
     await app.interface.emblemImage.decode();
     const {CLASSES}=await import('./src/classes.js');
     const ids=CLASSES[g.char.cls].skills;
     g.messageT=0;
     window.drawCase=(lang,kind)=>{
       setLanguage(lang);setFontScale(kind==='large'?1.4:1);
       const trial=kind==='trial'||kind==='start';
       g.trial=trial?{hero:g.char,phase:null}:null;
       g.depth=kind==='start'?1:trial?5:3;
       g.char.kills=trial?3:0;
       g.player.mana=kind==='ready'?50:5;
       Object.assign(g.char.potions,{obat:1,bai:12});
       ids.forEach((id,i)=>{
         g.char.skills[id]=kind==='ready'||i<(kind==='start'?1:3)?1:0;
         g.player.skillCds[id]=i===1&&kind!=='ready'&&kind!=='start'?3.3:0;
         g.player.skillDurations[id]=6;
       });
       app.draw();
     };
     drawCase('id','solo');
   });
   await page.waitForTimeout(350);
   async function verify(expected){
     const buttons=await page.locator('.touch-controls [data-action^=skill]').evaluateAll(els=>els.map(el=>{
       const rect=el.getBoundingClientRect(),tag=el.querySelector('.control-caption');
       const hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
       return {state:el.dataset.state,disabled:el.disabled,label:el.ariaLabel,badge:tag.textContent,
         opacity:getComputedStyle(el).opacity,width:rect.width,caption:tag.getBoundingClientRect().width,
         hit:el.contains(hit)};
     }));
     assert.deepEqual(buttons.map(b=>b.state),expected);
     buttons.forEach((b,i)=>{
       assert.equal(b.opacity,'1');
       assert.ok(b.width>=44 && b.caption<=b.width+1,JSON.stringify(b));
       assert.ok(b.label.startsWith('Slot '+(i+1)+' · '));
       assert.equal(b.disabled,b.state!=='ready');
       if(!b.disabled)assert.ok(b.hit);
     });
   }
   for(const [lang,kind] of [['id','solo'],['id','trial'],['en','start'],['en','large'],['id','ready']]){
     await page.evaluate(([l,k])=>drawCase(l,k),[lang,kind]);
     if(stage==='after'&&touch){
       const mixed=['ready','cooldown','spirit'];
       await verify(kind==='ready'?Array(5).fill('ready'):kind==='start'?['ready','stage','stage','kills','kills']:
         mixed.concat(kind==='trial'?['kills','kills']:['book','book']));
     }
     await page.screenshot({path:'docs/u05/'+mode+'-'+kind+'-'+stage+'.png'});
   }
   if(stage==='after'&&touch){
     await page.evaluate(async()=>{
       drawCase('en','ready');
       const {app}=await import('./src/main.js');
       app.scene.player.mana=0;
       app.draw();
     });
     await verify(Array(5).fill('spirit'));
   }
   assert.deepEqual(errors,[]);console.log(mode,stage);
   await page.close();
 }
 }finally{await b.close()}
})()
