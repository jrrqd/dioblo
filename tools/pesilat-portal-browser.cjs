const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
  await p.goto('https://radr.nxtdev.xyz/gameradr/');
  const card=p.locator('#tile-dioblo');await card.scrollIntoViewIfNeeded();
  assert.ok((await card.evaluate(e=>getComputedStyle(e).backgroundImage)).includes('dioblo-15-pesilat-share.jpg'));
  await card.tap();
  if(!(await p.locator('body.is-playing').count()))await card.tap();
  const f=p.frameLocator('#frame');
  await f.locator('#screen').waitFor();
  await p.setViewportSize({width:390,height:844});
  await f.locator('.rotate-hint[open]').waitFor();
  await p.setViewportSize({width:844,height:390});
  await f.locator('.rotate-hint').waitFor({state:'hidden'});
  const child=p.frames().find(x=>x.url().includes('/dioblo/'));
  await child.evaluate(async()=>{
   const {app}=await import('./src/main.js'),{makeCharacter}=await import('./src/classes.js');
   app.character=makeCharacter('pesilat','Portal Check','female');app.goNow('game',{depth:1,seed:114});app.draw();
  });
  const map=f.getByRole('button',{name:'Peta',exact:true});await map.waitFor();assert.equal(await map.count(),1);
  await map.tap();await f.locator('.touch-controls').waitFor({state:'hidden'});
  await map.tap();await f.locator('.touch-controls').waitFor({state:'visible'});
  console.log('Public GameRADR card and embedded player passed. Portrait blocks gameplay, landscape resumes and the single Peta opens and closes.');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
