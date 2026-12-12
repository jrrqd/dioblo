const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(new URL('?scene=hub&class=satria',process.env.BASE_URL||'http://127.0.0.1:19273/').href);
    await page.evaluate(async()=>{window.appTest=(await import('./src/main.js')).app;});
    await page.waitForFunction(()=>appTest.input.hubWalk);
    const rect=await page.evaluate(()=>appTest.canvas.getBoundingClientRect().toJSON());
    const point=(x,y)=>({x:rect.x+x*rect.width/480,y:rect.y+y*rect.height/270});
    const cdp=await page.context().newCDPSession(page);
    const touch=(type,...points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
    const initial=await page.evaluate(()=>appTest.scene.py);
    await touch('touchStart',point(90,185));
    await touch('touchMove',point(120,155));
    await page.waitForFunction(y=>appTest.scene.py<y-.25 && appTest.scene.nearestStation()?.id==='gema',initial);
    await touch('touchEnd');
    await page.waitForFunction(()=>!appTest.input.touch.active && appTest.scene.anim==='idle');
    assert.equal(await page.evaluate(()=>appTest.scene.panel),null);
    await page.locator('.recover-loot').tap();
    await page.waitForFunction(()=>appTest.scene.panel==='gema');
    await page.locator('.primbon-close').tap();
    await page.waitForFunction(()=>!appTest.scene.panel && appTest.input.hubWalk);
    // Tapping the lit opening itself should work from across the yard.
    const arch=await page.evaluate(()=>{
      const g=appTest.scene,a=g.hub.arch;
      return g.cam.project(a.x,a.y);
    });
    const door=point(arch.x,arch.y-14);
    await page.touchscreen.tap(door.x,door.y);
    await page.waitForFunction(()=>appTest.scene.panel==='pintujelajah');
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>!appTest.scene.panel && appTest.input.hubWalk);
    const kitab=await page.evaluate(()=>{
      const g=appTest.scene;
      const station=g.hub.stations.find(s=>s.id==='kitab');
      const p=g.cam.project(station.x,station.y);
      const point={x:p.x,y:p.y-station.drawHeight*.43,inside:true};
      if(point.x<180 && g.stationAt(point)?.id==='kitab')return point;
    });
    assert.ok(kitab,'Kitab should be in the left movement area');
    const npc=point(kitab.x,kitab.y);
    await touch('touchStart',npc);
    await touch('touchCancel');
    assert.equal(await page.evaluate(()=>appTest.scene.panel),null);
    await page.touchscreen.tap(npc.x,npc.y);
    await page.waitForFunction(()=>appTest.scene.panel==='kitab');
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>!appTest.scene.panel && appTest.input.hubWalk);
    await page.evaluate(()=>{
      const g=appTest.scene,a=g.hub.arch;
      g.px=g.cam.x=a.x-.5;g.py=g.cam.y=a.y-.5;
    });
    await page.waitForFunction(()=>appTest.scene.nearestStation()===appTest.scene.hub.arch);
    await page.locator('.recover-loot').tap();
    await page.waitForFunction(()=>appTest.scene.panel==='pintujelajah');
    assert.deepEqual(errors,[]);
    console.log('Kraton touch passed: walk, release, nearby interaction, cancelled gesture, direct left-side NPC tap and both descent arch interactions.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
