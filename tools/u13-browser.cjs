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
  const {roomWorld}=await import('../server/world.mjs');
  api.rooms.set('nusantara',roomWorld('nusantara',735));
  const stage=process.argv.includes('--before')?'before':'after';
  await new Promise(done=>api.server.listen(0,'127.0.0.1',done));
  let browser;
  try{
    browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
    const pages=[],errors=[],swap=process.env.SWAP_GPU==='1';
    for(const [i,cls] of ['pemburu','pesilat'].entries()){
      const ctx=await browser.newContext({viewport:{width:900,height:450},hasTouch:!!i});
      // Replay the two pre-U13 controls files over the same shared HUD.
      if(stage==='before'){
        const {execFileSync}=require('node:child_process');
        for(const ext of ['js','css']){
          const file='src/online/controls.'+ext;
          const body=execFileSync('git',['show','8e78651:'+file]);
          await ctx.route('**/'+file+'*',r=>r.fulfill({body,contentType:ext==='js'?'text/javascript':'text/css'}));
        }
      }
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

    for(const [mode,width,height,i] of [['desktop',1280,720,0],['mobile',844,390,1],['small',568,320,1],['compact',667,320,1],['wide',900,450,1],['tablet',1024,768,0]]){
      const p=pages[i];
      await p.setViewportSize({width,height});
      await p.waitForTimeout(500);
      const map=p.locator('.online-map:visible,.game-tools [data-label="Peta"]:visible');
      const origin=await map.boundingBox();
      for(const kind of ['hud','party']){
        if(kind==='party'){
          if(i)await p.locator('.game-tools [data-label="Tas"]').tap();
          else await p.locator('.online-party summary').click();
          await p.locator('.online-party[open]').waitFor();
        }
        await p.waitForTimeout(250);
        await p.mouse.move(width-3,height-3);
        if(stage==='after'){
          if(kind==='party'){
            assert.ok(await p.evaluate(()=>{
              const roster=onlineQA.scene.controls.roster;
              const sheet=roster.closest('.party-sheet').getBoundingClientRect();
              const first=roster.firstElementChild.getBoundingClientRect();
              return first.top>=sheet.top && first.bottom<=sheet.bottom;
            }),'First member should be fully visible on open');
          }
          assert.equal(await map.count(),1);
          assert.deepEqual(await map.boundingBox(),origin);
          assert.equal(await p.locator('.online-rule:visible').count(),1);
          assert.equal(await p.locator('#fatal:visible').count(),0);
          const issues=await p.evaluate(()=>{
            const canvas=onlineQA.canvas.getBoundingClientRect(),out=[];
            // The boss plaque occupies the middle 216 of 480 canvas units.
            const left=canvas.left+132*canvas.width/480;
            for(const n of document.querySelectorAll('.online-party summary,.party-sheet,.online-state,.online-map,.online-exit,.game-tools')){
              const r=n.getBoundingClientRect();
              if(!r.width)continue;
              if(r.right>=innerWidth*.40 || (r.top<canvas.top+canvas.height*.16 && r.right>left+1))out.push([n.className,r.right,left]);
            }
            return out;
          });
          assert.deepEqual(issues,[],mode+JSON.stringify(issues));
        }
        await p.screenshot({path:'docs/u13/'+mode+'-'+kind+'-'+stage+'.png'});
        if(kind==='party' && stage==='after'){
          const result=await p.evaluate(()=>{
            const g=onlineQA.scene,c=g.controls,own=g.own;
            const players=[own,...Array.from({length:7},(_,i)=>({...own,id:'peer'+i,name:'Long player name '+i+' of 8',online:true}))];
            const sheet=c.root.querySelector('.party-sheet');
            c.refresh({...g.snapshot,players},own);
            c.connection('retry');
            const retry=c.status.textContent;
            const last=c.roster.lastChild;
            last.scrollIntoView({block:'nearest'});
            const rect=sheet.getBoundingClientRect();
            const accessible=last.getBoundingClientRect().bottom<=rect.bottom+1;
            const overflow=sheet.scrollWidth>sheet.clientWidth+1;
            c.connection('connected');
            c.refresh(g.snapshot,own);
            return {retry,accessible,overflow};
          });
          assert.ok(result.accessible&&!result.overflow&&result.retry.includes('Menyambung'),JSON.stringify(result));
        }
        if(kind==='party')await p.evaluate(()=>onlineQA.scene.controls.party.open=false);
      }
      console.log(mode,stage);
    }
    if(stage==='after'){
      // Force an injured Buto Ijo within HUD range in this disposable room.
      const room=api.rooms.get('nusantara'),hero=room.players[0];
      room.enemies=[{...room.enemies[0],id:'u13-boss',type:'buto_ijo',boss:true,champion:false,
        hp:90,maxHp:100,x:hero.x+2,y:hero.y,dead:false}];
      for(const [i,p] of pages.entries()){
        const width=i?568:1280,height=i?320:720;
        await p.setViewportSize({width,height});
        await p.waitForFunction(()=>onlineQA.scene.hud.activeElite?.isBoss,null,{timeout:10000});
        await p.evaluate(()=>onlineQA.scene.controls.party.open=true);
        await p.locator('.party-sheet').waitFor();
        await p.waitForTimeout(300);
        await p.screenshot({path:'docs/u13/boss-'+width+'.png'});
        assert.equal(await p.locator('#fatal:visible').count(),0);
      }
    }
    assert.deepEqual(errors,[]);
  }finally{
    await browser?.close();await api.close();await rm(dir,{recursive:true,force:true});
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
