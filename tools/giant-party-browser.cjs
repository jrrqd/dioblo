// Two real clients, both graphics paths and an isolated authoritative clock.
// Use only a private local service, even when BASE_URL points to a release.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:8931/';
(async()=>{
  const {createService}=await import('../server/main.mjs');
  const {roomWorld,installFloor}=await import('../server/world.mjs');
  const api=createService({autoTick:false});
  const r=roomWorld('nusantara',2);
  r.depth=4;installFloor(r,true);
  assert.ok(r.kumPlan);
  r.enemies=[];r.hazards=[];r.loot=[];
  api.rooms.set(r.id,r);
  await new Promise(done=>api.server.listen(0,'127.0.0.1',done));
  let browser;
  const pages=[],errors=[];
  const advance=n=>{for(let i=0;i<n;i++)api.advance();};
  const until=async(fn,label)=>{
    for(let i=0;i<180;i++){
      if(fn())return;
      await new Promise(resolve=>setTimeout(resolve,50));
    }
    throw new Error('Timed out awaiting '+label);
  };
  const sync=async label=>{
    for(const [i,page] of pages.entries()){
      await page.waitForFunction(t=>qa.scene.lastTick>=t,r.tick,{timeout:12000});
      if(process.env.QA_OUT)await page.screenshot({path:process.env.QA_OUT+'/party-giant-'+label+'-'+i+'.png'});
    }
  };
  try{
    browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
    for(const [i,cls] of ['pemburu','pesilat'].entries()){
      const page=await browser.newPage({viewport:i?{width:844,height:390}:{width:1080,height:600},hasTouch:!!i,isMobile:!!i});
      pages.push(page);
      page.on('pageerror',e=>errors.push(e.message));
      if(i)await page.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(k,...args){return k.startsWith('webgl')?null:get.call(this,k,...args);};
      });
      await page.route('**/api/multi/**',async route=>{
        const u=new URL(route.request().url());
        try{
          const response=await route.fetch({url:'http://127.0.0.1:'+api.server.address().port+u.pathname.slice(u.pathname.indexOf('/api/multi/'))+u.search});
          await route.fulfill({response});
        }catch{await route.abort().catch(()=>{});}
      });
      await page.goto(new URL('?scene=title',base).href);
      await page.evaluate(async({i,cls})=>{
        window.qa=(await import('./src/main.js')).app;
        const {joinOnline}=await import('./src/online/client.js');
        const {OnlineGame}=await import('./src/online/game.js');
        const session=await joinOnline({cls,gender:i?'female':'male',room:'nusantara',name:i?'Dewi':'Bayu'});
        qa.startOnline(session,OnlineGame);
      },{i,cls});
      await page.waitForFunction(()=>qa.sceneName==='online' && qa.scene.rendererName && qa.scene.own.warded);
    }
    const {cx,cy}=r.kumPlan;
    for(const [i,p] of r.players.entries()){
      p.x=cx+.5+i;p.y=cy+.5+i;p.warded=false;
      p.sheet.level=5;p.sheet.mastery=3;
    }
    advance(1);
    const giant=r.enemies.find(e=>e.type==='kumbookarno');
    assert.ok(giant);
    await sync('start');
    for(const p of pages)await p.waitForFunction(()=>qa.scene.giantStage && qa.scene.allies.length && qa.scene.cam.giantLift>0);
    advance(35);
    assert.equal(giant.state,'wind');
    await sync('tell');
    for(const [i,p] of pages.entries()){
      const result=await p.evaluate(()=>{
        const g=qa.scene,e=g.giantStage.actor;
        return [g.rendererName,e.type,e.cast.kind,e.phase,!!g.kumRoom,g.char.mastery];
      });
      assert.deepEqual(result,[i?'Canvas':'WebGL','kumbookarno','roll',1,true,3]);
    }
    while(giant.state==='wind' && r.tick<70)advance(1);
    assert.equal(giant.state,'charge');
    await sync('roll');
    advance(10);
    assert.equal(giant.state,'attack');
    assert.ok(r.players.some(p=>p.hp<p.maxHp));
    await sync('opening');
    // Reduce only the remaining life, then finish through an actual command
    // from the archer. Both sessions must receive the identical release.
    const archer=r.players[0];
    for(let i=1;i<=3;i++){
      giant.hp=1;archer.cd=0;
      const dx=giant.x-archer.x,dy=giant.y-archer.y,d=Math.hypot(dx,dy);
      archer.actions.attack={x:dx/d,y:dy/d};
      advance(1);
      assert.equal(giant.healsUsed,i);
      assert.ok(!giant.dead && r.kumRoom);
      await sync('heal-'+i);
      for(const page of pages)await page.waitForFunction(n=>qa.scene.giantStage?.actor.healsUsed===n,i);
    }
    giant.hp=1;
    await pages[0].evaluate(()=>{
      const g=qa.scene,e=g.giantStage.actor;
      const x=e.x-g.player.x,y=e.y-g.player.y,d=Math.hypot(x,y);
      g.connection.setMotion({depth:g.depth,dx:0,dy:0,aimX:x/d,aimY:y/d,attack:false});
      g.act({skill:0});
    });
    await until(()=>archer.actions.skill===0,'hunter cast');
    advance(1);
    assert.ok(giant.dead);
    assert.equal(r.kumRoom,null);
    await sync('clear');
    for(const page of pages)assert.ok(await page.evaluate(()=>qa.data.encounters.includes('kumbookarno') && qa.data.defeated.includes('kumbookarno')));
    for(const p of pages)await p.waitForFunction(()=>!qa.scene.kumRoom && qa.scene.bossCue?.kind==='victory');
    assert.deepEqual(errors,[]);
    console.log('WebGL and touch Canvas shared the ambush, warning, roll, hit, counter window and unseal.');
  }finally{
    await browser?.close();
    await api.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
