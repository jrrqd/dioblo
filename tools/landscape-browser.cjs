const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:8931/';
const portrait={width:390,height:844},landscape={width:844,height:390};
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage({viewport:portrait,hasTouch:true,isMobile:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
    window.lockCalls=[];
    Object.defineProperty(screen.orientation,'lock',{value:value=>{
      window.lockCalls.push(value);return Promise.reject(new Error('unsupported'));
    }});
  });
  const gate=p.locator('.rotate-hint');
  const turn=async size=>{
    await p.setViewportSize(size);
    await gate.waitFor({state:size===portrait?'visible':'hidden'});
  };
  const state=()=>p.evaluate(async()=>{
    const {app}=await import('./src/main.js'),g=app.scene;
    return {scene:app.sceneName,frame:app.frameCount,time:g.floorT,ticks:g.roundTicks,
      hp:g.player?.hp,wind:g.opponent?.wind,elapsed:g.elapsed,
      muted:!!app.audio.orientationPaused,held:app.input.pointerActions.size,
      visible:document.elementFromPoint(5,5)?.className,locked:window.lockCalls[0]};
  });
  const until=async check=>{
    for(let i=0;i<300;i++){
      const s=await state();
      if(check(s))return s;
      await p.waitForTimeout(60);
    }
    throw Error('State timeout '+JSON.stringify(await state()));
  };
  const frozen=async()=>{
    const a=await state();
    assert.equal(a.visible,'rotate-hint');assert.ok(a.muted);assert.equal(a.held,0);
    await p.keyboard.press('Escape');await p.touchscreen.tap(185,450);
    await p.waitForTimeout(1250);
    assert.deepEqual(await state(),a);
    return a;
  };
  await p.goto(new URL('?rush=1',base).href);
  await gate.waitFor();
  assert.equal((await frozen()).locked,'landscape');
  if(process.env.QA_OUT)await p.screenshot({path:process.env.QA_OUT+'/portrait.jpg'});
  await turn(landscape);
  await p.locator('.run-play').tap();
  await until(s=>s.ticks>0 && s.wind>.5);
  await p.mouse.move(786,330);await p.mouse.down();
  await turn(portrait);
  const paused=await frozen();
  await p.mouse.up();
  await turn(landscape);
  assert.ok(paused.ticks>0 && paused.wind>0);
  await until(s=>s.ticks>paused.ticks);
  const resumed=await state();
  assert.ok(!resumed.muted && resumed.held===0 && resumed.scene==='game');
  console.log('Boss paused and resumed',paused.ticks,resumed.ticks,paused.hp,paused.wind);
  await turn(portrait);await frozen();await turn(landscape);
  await p.locator('.exit-practice').tap();await p.locator('.run-play').waitFor();
  await p.goto(new URL('?scene=intro',base).href);
  await p.locator('.cinematic-gate > button:visible:enabled').first().tap();
  await until(s=>s.elapsed>.15);
  await turn(portrait);
  const intro=await frozen();
  await turn(landscape);
  await until(s=>s.elapsed>intro.elapsed);
  assert.ok((await state()).elapsed-intro.elapsed<1);
  await p.goto(new URL('?scene=game&class=satria&seed=824',base).href);
  const map=p.getByRole('button',{name:'Peta',exact:true});
  await map.waitFor();
  assert.equal(await map.count(),1);
  assert.equal(await p.locator('.touch-controls [data-action="map"]').count(),0);
  for(const open of [true,false]){
    await map.tap();
    let seen;
    for(let i=0;i<50;i++){
      seen=await p.evaluate(async()=>(await import('./src/main.js')).app.scene.showMap);
      if(seen===open)break;
      await p.waitForTimeout(40);
    }
    assert.equal(seen,open,'map tap must change the visible scene state');
    assert.equal(await map.count(),1);
  }
  console.log('One Peta button opens and closes the campaign map on touch');
  const tablet=await b.newPage({viewport:portrait,userAgent:'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1'});
  await tablet.goto(new URL('?rush=1',base).href);
  assert.ok(await tablet.evaluate(()=>matchMedia('(pointer:fine)').matches));
  await tablet.locator('.rotate-hint[open]').waitFor();
  await tablet.setViewportSize(landscape);
  await tablet.locator('.run-play').waitFor();
  assert.equal(await tablet.locator('.rotate-hint').isVisible(),false);
  await tablet.close();
  const desktop=await b.newPage({viewport:portrait});
  await desktop.goto(new URL('?rush=1',base).href);
  await desktop.locator('.run-play').waitFor();
  assert.equal(await desktop.locator('.rotate-hint').isVisible(),false);
  assert.deepEqual(errors,[]);
  console.log('Portrait launch, rejected native lock, escape, repeat rotation, intro and narrow desktop passed');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
