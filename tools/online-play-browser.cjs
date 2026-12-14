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
    const pages=[],errors=[],swap=process.env.SWAP_GPU==='1';
    for(const [i,cls] of ['pemburu','pesilat'].entries()){
      const ctx=await browser.newContext({viewport:{width:900,height:450},hasTouch:!!i});
      await ctx.route('**/api/multi/**',async route=>{
        const req=route.request(),u=new URL(req.url());
        try{const response=await route.fetch({url:'http://127.0.0.1:'+api.server.address().port+u.pathname.slice(u.pathname.indexOf('/api/multi/'))+u.search});
          await route.fulfill({response});}catch{await route.abort().catch(()=>{});}
      });
      if(!!i!==swap)await ctx.addInitScript(()=>{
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
    assert.equal(await pages[0].evaluate(()=>onlineQA.scene.rendererName),swap?'Canvas':'WebGL');
    assert.equal(await pages[1].evaluate(()=>onlineQA.scene.rendererName),swap?'WebGL':'Canvas');
    assert.equal(await pages[0].evaluate(()=>onlineQA.scene.allies[0].name),'Ratih');
    const desktop=pages[0];
    const alignment=()=>desktop.evaluate(()=>{
      const r=onlineQA.canvas.getBoundingClientRect(),g=onlineQA.scene;
      return Array.from(document.querySelectorAll('.online-skill'),(button,i)=>{
        const b=button.getBoundingClientRect(),slot=g.skillSlotRect(i,{});
        return Math.abs(b.left-r.left-r.width*slot.x/480)+Math.abs(b.top-r.top-r.height*slot.y/270);
      });
    });
    for(const [width,height] of [[1366,768],[1024,768],[900,450]]){
      await desktop.setViewportSize({width,height});
      await desktop.waitForFunction(()=>Math.abs(parseFloat(onlineQA.canvas.style.width)-Math.min(innerWidth,innerHeight*480/270))<1);
      assert.ok((await alignment()).every(v=>v<1),'Online buttons must match painted slots');
      if(process.env.QA_OUT)await desktop.screenshot({path:join(process.env.QA_OUT,'party-'+width+'.png')});
    }
    await desktop.waitForFunction(()=>onlineQA.scene.partyPlates.length===2);
    assert.ok(await desktop.evaluate(()=>{
      const [a,b]=onlineQA.scene.partyPlates;
      return Math.abs(a.y-b.y)>=10 || Math.abs(a.x-b.x)>=(a.w+b.w)/2;
    }),'Both nameplates remain readable at the entrance');
    await desktop.keyboard.press('i');
    await desktop.waitForFunction(()=>document.activeElement.classList.contains('online-member'));
    await desktop.keyboard.press('Enter');
    await desktop.waitForFunction(()=>onlineQA.scene.routeStop?.target.name==='Ratih');
    await desktop.evaluate(()=>{
      window.testPad={index:0,mapping:'standard',connected:true,axes:[0,0,0,0],buttons:[]};
      Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[testPad]});
    });
    const pressPad=async button=>{
      await desktop.evaluate(id=>{testPad.buttons[id]={pressed:true};},button);
      await desktop.waitForFunction(()=>onlineQA.input.pad.mask);
      await desktop.evaluate(()=>{testPad.buttons=[];});
      await desktop.waitForFunction(()=>!onlineQA.input.pad.mask);
    };
    await pressPad(14);
    await desktop.waitForFunction(()=>onlineQA.scene.controls.party.open && document.activeElement.classList.contains('online-member'));
    await pressPad(0);
    await desktop.waitForFunction(()=>!onlineQA.scene.routeStop && !onlineQA.scene.controls.party.open);
    await pressPad(14);
    await pressPad(1);
    await desktop.waitForFunction(()=>!onlineQA.scene.controls.party.open);
    await desktop.evaluate(()=>{testPad.connected=false;});
    assert.ok(await desktop.evaluate(()=>onlineQA.scene.own.warded),'Party selection consumed the new-player ward');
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
    assert.equal(await touch.locator('.touch-controls [data-action=skill2] .control-caption').innerText(),'Lv 4');
    await touch.locator('.game-tools [data-label="Peta"]').tap();
    await touch.waitForFunction(()=>onlineQA.scene.showMap && document.querySelector('.touch-controls').hidden);
    await touch.locator('.game-tools [data-label="Peta"]').tap();
    await touch.locator('.game-tools [data-label="Tas"]').tap();
    await touch.locator('.online-party[open]').waitFor();
    const bayuRow=touch.locator('.online-member:enabled',{hasText:'Bayu'});
    await bayuRow.tap();
    await touch.waitForFunction(()=>onlineQA.scene.routeStop?.target.name==='Bayu' && !onlineQA.scene.controls.party.open);
    await touch.locator('.game-tools [data-label="Tas"]').tap();
    await touch.waitForFunction(()=>document.querySelector('.online-member[aria-pressed=true]'));
    if(process.env.QA_OUT)await touch.screenshot({path:join(process.env.QA_OUT,'party-route.png')});
    await bayuRow.tap();
    await touch.waitForFunction(()=>!onlineQA.scene.routeStop && !onlineQA.scene.controls.party.open);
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
    // Damage taken on floor 1 carries across descent. The entrance ward
    // must preserve the actual value through the other player's eruption.
    assert.ok(bayu.warded && bayu.hp>0);
    const protectedHealth=bayu.hp;
    // Both clients must regenerate the server's vents after party descent.
    for(const page of pages)assert.deepEqual(await page.evaluate(()=>
      onlineQA.scene.hazards.map(({x,y,type,offset})=>({x,y,type,offset}))),room.hazards);
    const vent=room.hazards[0],hp=ratih.hp;
    const {PERIOD,WARNING}=await import('../src/hazards.js');
    const hold=room.enemies;
    room.enemies=[];
    room.tick+=(PERIOD*2-WARNING-(room.tick+vent.offset)%PERIOD)%PERIOD;
    Object.assign(ratih,{x:vent.x,y:vent.y,warded:false,dashUntil:0});
    await touch.waitForFunction(()=>onlineQA.scene.visibleVents.includes(onlineQA.scene.hazards[0]));
    await touch.waitForFunction(hp=>onlineQA.scene.own.hp<hp,hp);
    for(const page of pages)await page.waitForFunction(({id,type})=>
      onlineQA.scene.snapshot.events.some(e=>e.kind==='hurt' && e.actor===type && e.target===id),
      {id:ratih.id,type:vent.type});
    assert.ok(bayu.warded);
    assert.equal(bayu.hp,protectedHealth);
    assert.ok(!room.events.some(e=>e.kind==='hurt' && e.actor===vent.type && e.target===bayu.id && e.tick>=room.tick-WARNING));
    // Release an attack against a partition between two open, empty tiles.
    const f=room.floor;
    const [id,wall]=[...f.breakables].find(([id,p])=>p.kind==='wall' &&
      [1,-1,f.w,-f.w].some(k=>f.tiles[id+k]===1 && !f.breakables.has(id+k)));
    const k=[1,-1,f.w,-f.w].find(k=>f.tiles[id+k]===1 && !f.breakables.has(id+k));
    const x=wall.x+k%f.w,y=wall.y+Math.trunc(k/f.w);
    Object.assign(ratih,{x,y,cd:0,faceX:wall.x-x,faceY:wall.y-y,actions:{attack:{x:wall.x-x,y:wall.y-y}}});
    for(const page of pages)await page.waitForFunction(id=>
      onlineQA.scene.snapshot.broken.includes(id) && onlineQA.scene.floor.tiles[id]===1 &&
      onlineQA.scene.fractures.some(part=>part.kind==='wall'),id);
    room.enemies=hold;
    // Resolve a real one-hit finish in the room, including the killer ID.
    const foe=room.enemies[0];
    ratih.hp=1;ratih.warded=false;ratih.dashUntil=0;
    Object.assign(foe,{x:ratih.x+.15,y:ratih.y,wind:room.tick+1,target:ratih.id});
    const ledger=await touch.evaluate(()=>JSON.stringify(onlineQA.data.cakra));
    await pages[1].waitForFunction(()=>onlineQA.scene.player.dead && document.querySelector('.online-actions').hidden);
    assert.equal(await pages[1].evaluate(async()=>(await import('./src/online/profile.js')).readOnlineProfile().token),'');
    const report=touch.locator('.game-panel[data-mode=death]');
    await report.waitFor();
    assert.match(await report.innerText(),/Gugur oleh/);
    assert.match(await report.innerText(),/HARDCORE/i);
    assert.equal(await touch.evaluate(()=>JSON.stringify(onlineQA.data.cakra)),ledger);
    assert.equal(await touch.evaluate(()=>onlineQA.character),null);
    if(process.env.QA_OUT)await touch.screenshot({path:join(process.env.QA_OUT,'online-fallen.png')});
    await report.getByText('Tonton grup').tap();
    await touch.waitForFunction(()=>onlineQA.scene.watching?.name==='Bayu' && !onlineQA.scene.deathSummary);
    await touch.locator('.online-spectator').waitFor();
    const seq=ratih.lastSeq;
    await touch.keyboard.press('j');await touch.keyboard.press('z');
    await touch.waitForFunction(()=>Math.hypot(onlineQA.scene.cam.x-onlineQA.scene.watching.x,onlineQA.scene.cam.y-onlineQA.scene.watching.y)<.15);
    assert.equal(ratih.lastSeq,seq);
    if(process.env.QA_OUT)await touch.screenshot({path:join(process.env.QA_OUT,'watch.png')});
    const {createPlayer}=await import('../server/world.mjs');
    const sekar=createPlayer(room,{cls:'dukun',name:'Sekar',gender:'female'});
    await touch.locator('.online-spectator button:enabled').nth(1).tap();
    await touch.waitForFunction(()=>onlineQA.scene.watching?.name==='Sekar');
    await touch.keyboard.press('ArrowLeft');
    await touch.waitForFunction(()=>onlineQA.scene.watching?.name==='Bayu');
    await touch.keyboard.press('ArrowRight');
    await touch.waitForFunction(()=>onlineQA.scene.watching?.name==='Sekar');
    sekar.left=true;
    await touch.waitForFunction(()=>onlineQA.scene.watching?.name==='Bayu');
    assert.equal(ratih.lastSeq,seq);
    await pages[0].locator('.online-exit').click();
    await report.waitFor();
    assert.equal(await report.getByText('Tonton grup').count(),0);
    await pages[0].waitForFunction(()=>onlineQA.sceneName==='title');
    assert.equal(await pages[0].locator('.online-expedition').count(),0);
    await pages[0].evaluate(async()=>{
      const profile=(await import('./src/online/profile.js')).readOnlineProfile();
      const session=await (await import('./src/online/client.js')).joinOnline(profile);
      onlineQA.startOnline(session,(await import('./src/online/game.js')).OnlineGame);
    });
    await pages[0].waitForFunction(()=>onlineQA.scene.depth===2&&onlineQA.scene.own.name==='Bayu');
    assert.equal(await pages[0].evaluate(()=>onlineQA.character),null);
    assert.ok(await pages[0].evaluate(id=>onlineQA.scene.floor.tiles[id]===1 &&
      onlineQA.scene.fractures.some(p=>p.age===Infinity),id));
    await report.getByText('Gerbang Nusantara').tap();
    await touch.waitForFunction(()=>onlineQA.sceneName==='onlineLobby');
    assert.equal(await touch.evaluate(()=>onlineQA.scene.profile.token),'');
    assert.equal(await touch.evaluate(()=>JSON.stringify(onlineQA.data.cakra)),ledger);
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
