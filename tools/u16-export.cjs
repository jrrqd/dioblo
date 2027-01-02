const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(new URL('?scene=intro',process.env.EXPORT_URL).href);
 await p.evaluate(async()=>{window.qaIntro=(await import('./src/main.js')).app.scene});
 await p.waitForFunction(()=>qaIntro.phase==='ready');
 await p.getByRole('button',{name:'Mulai kisah'}).tap();
 await p.waitForFunction(()=>qaIntro.leaving,null,{timeout:60000});
 assert.deepEqual(await p.evaluate(()=>[qaIntro.shot,qaIntro.hadAudioFailure]),[4,false]);
 await p.waitForFunction(async()=>(await import('./src/main.js')).app.sceneName==='title');
 console.log('Full intro and title passed');
 await p.goto(new URL('?shot=1&scene=game&class=pemburu&seed=303&depth=3&frames=2',process.env.EXPORT_URL).href);
 await p.locator('#shot-report').waitFor({state:'attached'});
 await p.evaluate(async()=>{
   const {app}=await import('./src/main.js'),{newTrial}=await import('./src/trial.js');
   const r=newTrial({cls:'satria',gender:'male',name:'Arjuna'},303);
   app.goNow('game',{trial:r,depth:5,seed:303});
   for(const won of [true,false]){
    Object.assign(app.scene.trial,{phase:'result',won});
    app.scene.player.dead=!won;app.interface.signature='';app.draw();
    const img=new Image();
    img.src=getComputedStyle(document.querySelector('.trial-result h2'),'::before').backgroundImage.slice(5,-2);
    await img.decode();
    await document.querySelector('.trial-hero img').decode();
   }
 });
 assert.deepEqual(errors,[]);
 console.log('Exported win/death crests and portraits decoded');
 }finally{await b.close()}
})();
