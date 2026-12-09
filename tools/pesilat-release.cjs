// Campaign, renderer, guardian-run identity and gallery persistence in an
// isolated Chrome profile. Set BASE_URL to repeat the same checks after deploy.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:8931/';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
  const go=async q=>{await p.goto(new URL(q,base).href);await p.waitForFunction(async()=>!!(await import('./src/main.js')).app.scene)};
  await go('?scene=classSelect&class=pesilat&gender=female');
  const baseline=await p.evaluate(async()=>{
    const {app}=await import('./src/main.js'),{makeCharacter}=await import('./src/classes.js');
    const {SAVE_KEY}=await import('./src/config.js');
    if(app.character)throw Error('The public gallery created a character');
    const hero=makeCharacter('satria','Legacy');
    delete hero.gender;hero.gold=307;hero.floor=3;
    app.data.character=hero;app.data.encounters=['pocong'];app.persist();
    return localStorage.getItem(SAVE_KEY);
  });
  await go('?scene=classSelect&class=pesilat&gender=female');
  assert.deepEqual(await p.evaluate(async()=>{
    const {app}=await import('./src/main.js'),{SAVE_KEY}=await import('./src/config.js');
    const ch=app.character;return [ch.name,ch.gender,ch.floor,ch.gold,localStorage.getItem(SAVE_KEY)];
  }),['Legacy','male',3,307,baseline]);
  await go('?rush=1');
  const picker=p.locator('.run-actions select');await picker.waitFor();
  assert.equal(await picker.locator('option').count(),8);
  await picker.selectOption('pesilat-female');await p.locator('.run-play').tap();
  await p.locator('.exit-practice').waitFor({state:'visible'});
  const run=await p.evaluate(async()=>{
    const {app}=await import('./src/main.js'),{heroFrame}=await import('./src/hero-motion.js');
    const {finishRound,order}=await import('./src/guardian-run.js');
    const {SAVE_KEY}=await import('./src/config.js');const rows=[];
    for(let i=0;i<order.length;i++){
      const g=app.scene;
      if(!g.char || g.id!==order[i])throw Error('Unexpected scene '+JSON.stringify({i,scene:app.sceneName,id:g.id,seen:rows,fatal:app.fatal}));
      await g.heroReady;
      const f=heroFrame(g.char.cls,'attack',2,{x:1,y:0},g.player);
      rows.push([g.id,g.char.cls,g.char.gender,f?.key?.split(':')[0],g.char.equipped.weapon]);
      // Jump the results boundary. Combat outcomes are exercised separately.
      finishRound(app,g,'won');for(let n=0;n<16;n++)app.step();
    }
    return [rows,app.interface.runResult?.gender,localStorage.getItem(SAVE_KEY)];
  });
  assert.equal(run[0].length,6);assert.equal(new Set(run[0].map(r=>r[0])).size,6);
  for(const row of run[0])assert.deepEqual(row.slice(1),['pesilat','female','battle-pesilat-female',null]);
  assert.equal(run[1],'female');assert.equal(run[2],baseline);
  await go('?shot=1&scene=game&class=pesilat&gender=female&frames=5&seed=12345');
  await p.locator('#shot-report').waitFor({state:'attached'});
  const actors=await p.evaluate(async()=>{
    const {app}=await import('./src/main.js'),{heroFrame}=await import('./src/hero-motion.js');
    const {makeCharacter}=await import('./src/classes.js'),{SAVE_KEY}=await import('./src/config.js');
    const out=[];
    for(const cls of ['satria','pemburu','dukun','pesilat'])for(const gender of ['female','male']){
      app.character=makeCharacter(cls,'Studio',gender);
      app.goNow('hub');const hub=app.scene;await hub.heroReady;
      const a=heroFrame(cls,'idle',0,{x:1,y:0},hub);
      app.goNow('game',{depth:1,seed:12345});const g=app.scene;await g.heroReady;
      const b=heroFrame(cls,'walk',0,{x:1,y:0},g.player);
      app.draw();out.push([a?.key?.split(':')[0],b?.key?.split(':')[0]]);
    }
    return [out,app.fatal||null,localStorage.getItem(SAVE_KEY)];
  });
  const keys=['satria','pemburu','dukun','pesilat'].flatMap(id=>['-female',''].map(end=>'travel-'+id+end));
  assert.deepEqual(actors[0],keys.map(k=>[k,k]));assert.equal(actors[1],null);
  assert.equal(actors[2],baseline);assert.deepEqual(errors,[]);
  console.log('Eight hub and dungeon appearances, six guardian handovers, legacy migration, safe gallery and capture-mode save isolation passed.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
