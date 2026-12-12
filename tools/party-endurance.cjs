// Local only. One real mobile client and seven moving synthetic peers.
// Use SOAK_MINUTES=40 for the long run. Limit draw rate to conserve battery
// during extended lifecycle testing. Use online-session-perf for FPS.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=new URL(process.env.BASE_URL||'http://127.0.0.1:8931/');
if(!['127.0.0.1','localhost'].includes(base.hostname))throw Error('Local server required');
(async()=>{
  const {createService}=await import('../server/main.mjs');
  const {roomWorld,createPlayer,applyInput}=await import('../server/world.mjs');
  const realm=createService();
  const room=roomWorld('nusantara',735);
  realm.rooms.set(room.id,room);
  const peers=Array.from({length:7},(_,i)=>createPlayer(room,{
    cls:['satria','dukun','pesilat','pemburu'][i%4],gender:i>=4?'female':'male',name:'Peer '+i}));
  let cycle=0;
  const heartbeat=setInterval(()=>{
    const now=Date.now();
    cycle++;
    for(const p of room.players)p.hp=p.maxHp;
    for(const [i,p] of peers.entries()){
      p.lastSeen=now;
      const direction=(Math.floor(cycle/10)+i)%4*Math.PI/2;
      applyInput(p,{seq:cycle,dx:Math.cos(direction),dy:Math.sin(direction),
        aimX:Math.cos(direction+.8),aimY:Math.sin(direction+.8),attack:cycle%3===0},now);
    }
  },150);
  await new Promise(done=>realm.server.listen(0,'127.0.0.1',done));
  let browser;
  try{
    browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
    const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/api/multi/**',async route=>{
      const u=new URL(route.request().url());
      try{
        const response=await route.fetch({url:'http://127.0.0.1:'+realm.server.address().port+u.pathname+u.search});
        await route.fulfill({response});
        await response.dispose();
      }catch{await route.abort().catch(()=>{});}
    });
    await page.addInitScript(()=>{
      window.requestAnimationFrame=fn=>setTimeout(()=>fn(performance.now()),95);
      window.cancelAnimationFrame=clearTimeout;
      localStorage.setItem('dioblo.online.hero.v1',JSON.stringify({cls:'pemburu',gender:'female',name:'Sari',room:'nusantara'}));
    });
    await page.goto(new URL('?mode=online',base).href);
    await page.locator('.online-primary').click();
    await page.locator('.touch-controls').waitFor();
    await page.evaluate(async()=>{window.qa=(await import('./src/main.js')).app;});
    await page.waitForFunction(()=>qa.scene.snapshot?.players.length===8 && qa.scene.rendererName);
    await page.waitForFunction(()=>qa.scene.partyPlates?.length===8);
    const plates=await page.evaluate(()=>qa.scene.partyPlates.map(({x,y,w})=>({x,y,w})));
    for(const [i,a] of plates.entries())for(const b of plates.slice(i+1))
      assert.ok(Math.abs(a.y-b.y)>=10 || Math.abs(a.x-b.x)>=(a.w+b.w)/2,'Packed labels overlap');
    if(process.env.QA_OUT)await page.screenshot({path:process.env.QA_OUT+'/party-eight.png'});
    const cdp=await page.context().newCDPSession(page);
    const started=Date.now(),end=started+Number(process.env.SOAK_MINUTES||1)*60000;
    let last=0,run=0;
    while(Date.now()<end){
      if(run%3===1){
        const button=page.locator('.game-tools [data-label=Peta]');
        await button.tap();
        await page.waitForFunction(()=>qa.scene.showMap);
        const tracking=await page.evaluate(()=>qa.scene.routeStop?.kind==='party');
        await page.keyboard.press(tracking?'ArrowRight':'ArrowLeft');
        await page.waitForFunction(wasTracking=>wasTracking?!qa.scene.routeStop:qa.scene.routeStop?.kind==='party',tracking);
        if(run===1 && process.env.QA_OUT)await page.screenshot({path:process.env.QA_OUT+'/party-eight-map.png'});
        await button.tap();
        await page.waitForFunction(()=>!qa.scene.showMap);
      }
      await page.locator('.touch-controls [data-action=attack]').tap();
      await page.waitForTimeout(10000);
      const state=await page.evaluate(()=>{
        const g=qa.scene;
        return {ticks:g.lastTick,players:g.snapshot.players.length,peers:g.peers.size,renderer:g.rendererName,
          nodes:document.getElementsByTagName('*').length,voices:qa.audio.voices.size,events:g.snapshot.events.length};
      });
      assert.equal(state.players,8);assert.equal(state.peers,7);assert.ok(state.ticks>last+80);
      last=state.ticks;
      assert.deepEqual(errors,[]);
      if(run++%6===0){
        await cdp.send('HeapProfiler.collectGarbage');
        const heap=await cdp.send('Runtime.getHeapUsage');
        console.log(JSON.stringify({seconds:Math.round((Date.now()-started)/1000),heapMiB:+(heap.usedSize/1048576).toFixed(2),...state}));
      }
    }
    console.log('Party endurance passed',last,'ticks in',Math.round((Date.now()-started)/1000),'seconds');
  }finally{await browser?.close();clearInterval(heartbeat);await realm.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
