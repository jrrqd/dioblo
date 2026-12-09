// Start the real room process on an ephemeral port and forward only /api/multi/
// there. The game page, modules, artwork and normal scene machine come from BASE_URL.
const assert=require('node:assert/strict');
const {mkdtemp,rm}=require('node:fs/promises');
const {join}=require('node:path');
const {tmpdir}=require('node:os');
const {chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:8931/';
(async()=>{
  const {createService}=await import('../server/main.mjs');
  const dir=await mkdtemp(join(tmpdir(),'dioblo-two-players-'));
  const api=createService({dataDir:dir});
  await new Promise(done=>api.server.listen(0,'127.0.0.1',done));
  let browser;
  try{
    browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
    const pages=[],errors=[];
    for(const [i,cls] of ['pemburu','pesilat'].entries()){
      const ctx=await browser.newContext({viewport:{width:900,height:450},hasTouch:!!i});
      await ctx.route('**/api/multi/**',async route=>{
        const req=route.request(),u=new URL(req.url());
        try{const response=await route.fetch({url:'http://127.0.0.1:'+api.server.address().port+u.pathname+u.search});
          await route.fulfill({response});}catch{await route.abort().catch(()=>{});}
      });
      if(i)await ctx.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(k,...args){return k.startsWith('webgl')?null:get.call(this,k,...args);};
      });
      const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));pages.push(p);
      await p.goto(new URL('?scene=title',base).href);
      await p.evaluate(async ({cls,i})=>{
        const {app}=await import('./src/main.js');
        const {joinOnline}=await import('./src/online/client.js');
        const {OnlineGame}=await import('./src/online/game.js');
        const profile={cls,gender:i?'female':'male',name:i?'Ratih':'Bayu',room:'nusantara',token:''};
        const session=await joinOnline(profile);
        (await import('./src/online/profile.js')).saveOnlineProfile({...profile,token:session.token});
        app.startOnline(session,OnlineGame);
        window.onlineQA=app;
      },{cls,i});
      await p.waitForFunction(()=>onlineQA.scene.rendererName);
    }
    for(const p of pages)await p.waitForFunction(()=>onlineQA.scene.allies.length===1);
    assert.equal(await pages[0].evaluate(()=>onlineQA.scene.rendererName),'WebGL');
    assert.equal(await pages[1].evaluate(()=>onlineQA.scene.rendererName),'Canvas');
    assert.equal(await pages[0].evaluate(()=>onlineQA.scene.allies[0].name),'Ratih');
    const initial=await pages[1].evaluate(()=>({...onlineQA.scene.snapshot.players.find(p=>p.name==='Bayu')}));
    await pages[0].locator('.online-map').click();
    await pages[0].waitForFunction(()=>onlineQA.scene.showMap && onlineQA.scene.chartPlan);
    await pages[0].keyboard.press('Escape');
    await pages[0].waitForFunction(()=>!onlineQA.scene.showMap);
    assert.match(await pages[0].locator('.online-party-vitals').innerText(),/XP \d+\/\d+/);
    const direction=await pages[0].evaluate(()=>{
      const g=onlineQA.scene,p=g.player;
      for(const [key,dx,dy] of [['ArrowRight',1,-1],['ArrowLeft',-1,1],['ArrowUp',-1,-1],['ArrowDown',1,1]]){
        const x=p.x+dx*.6,y=p.y+dy*.6;
        if(g.canStand(x,y) && [...g.allies,...g.enemies].every(a=>a.dead||Math.hypot(a.x-x,a.y-y)>.6))return key;
      }
      return 'ArrowRight';
    });
    await pages[0].keyboard.down(direction);
    await pages[1].waitForFunction(({x,y})=>{
      const peer=onlineQA.scene.allies[0];
      return Math.hypot(peer.x-x,peer.y-y)>.22;
    },initial,{timeout:7000});
    await pages[0].keyboard.up(direction);
    await pages[0].keyboard.press('z');
    await pages[1].waitForFunction(()=>onlineQA.scene.snapshot.events.some(e=>e.kind==='cast'&&e.skill==='biji_ular'));
    await pages[0].waitForFunction(()=>document.querySelector('.online-skill-time').textContent.endsWith('s'));
    const touch=pages[1];
    const positions=()=>touch.locator('.touch-controls button').evaluateAll(buttons=>buttons.map(b=>{
      const {x,y,width,height}=b.getBoundingClientRect();return [b.dataset.action,x,y,width,height];
    }));
    const onlineLayout=await positions();
    assert.equal(await touch.locator('.touch-controls button:visible').count(),9);
    assert.equal(await touch.locator('.online-actions button:visible,.online-party-vitals:visible,.online-map:visible').count(),0);
    assert.equal(await touch.locator('.touch-controls [data-action^="skill"]:disabled').count(),4);
    await touch.locator('.game-tools [data-label="Peta"]').tap();
    await touch.waitForFunction(()=>onlineQA.scene.showMap && document.querySelector('.touch-controls').hidden);
    await touch.locator('.game-tools [data-label="Peta"]').tap();
    await touch.locator('.game-tools [data-label="Tas"]').tap();
    await touch.locator('.online-party[open]').waitFor();
    await touch.locator('.game-tools [data-label="Tas"]').tap();
    await touch.locator('.touch-controls [data-action="attack"]').tap();
    await pages[0].waitForFunction(()=>onlineQA.scene.snapshot.events.some(e=>e.kind==='attack' && e.actor===onlineQA.scene.allies[0].id));
    // Place the two-player room near the stairs; F still travels through the
    // real controller, authenticated HTTP input and server simulation.
    const room=api.rooms.get('nusantara'),bayu=room.players.find(p=>p.name==='Bayu');
    bayu.x=room.floor.stairs.x+.5;bayu.y=room.floor.stairs.y+.5;
    await pages[0].keyboard.press('f');
    for(const p of pages)await p.waitForFunction(()=>onlineQA.scene.depth===2 && onlineQA.scene.own.warded);
    const ratih=room.players.find(p=>p.name==='Ratih');
    ratih.hp=0;ratih.dead=true;ratih.anim='dead';
    await pages[1].waitForFunction(()=>onlineQA.scene.player.dead && document.querySelector('.online-actions').hidden);
    assert.equal(await pages[1].evaluate(async()=>(await import('./src/online/profile.js')).readOnlineProfile().token),'');
    await pages[0].locator('.online-exit').click();
    await pages[0].waitForFunction(()=>onlineQA.sceneName==='title');
    assert.equal(await pages[0].locator('.online-expedition').count(),0);
    await pages[0].evaluate(async()=>{
      const profile=(await import('./src/online/profile.js')).readOnlineProfile();
      const session=await (await import('./src/online/client.js')).joinOnline(profile);
      onlineQA.startOnline(session,(await import('./src/online/game.js')).OnlineGame);
    });
    await pages[0].waitForFunction(()=>onlineQA.scene.depth===2&&onlineQA.scene.own.name==='Bayu');
    assert.equal(await pages[0].evaluate(()=>onlineQA.character),null);
    await touch.locator('.game-tools [data-label=Kraton]').tap();
    await touch.waitForFunction(()=>onlineQA.sceneName==='title');
    await touch.evaluate(async()=>{
      const {makeCharacter}=await import('./src/classes.js');
      onlineQA.character=makeCharacter('pesilat','Ratri','female');
      onlineQA.goNow('game',{depth:1,seed:119});
    });
    await touch.locator('.touch-controls').waitFor();
    assert.deepEqual(await positions(),onlineLayout,'Nine offline and online touch controls share exact bounds');
    assert.deepEqual(errors,[]);
    console.log('Two independent browsers shared player names, movement, spell and touch attack; both backends rendered and leaving removed controls; shared floor, death, saved-session resume and campaign isolation passed.');
  }finally{
    await browser?.close();await api.close();await rm(dir,{recursive:true,force:true});
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
