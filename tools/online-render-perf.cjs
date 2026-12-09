// Count DOM mutations and text measurements independently of machine speed.
// Use PROFILE_BASELINE=1 on a pre-optimization build to print its counters.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage();
    await page.goto(new URL('?shot=1&scene=title&frames=1',process.env.BASE_URL||'http://127.0.0.1:19873/').href);
    await page.locator('#shot-report').waitFor({state:'attached'});
    const result=await page.evaluate(async()=>{
      const {OnlineControls}=await import('./src/online/controls.js');
      const {OnlineGame}=await import('./src/online/game.js');
      const {Camera}=await import('./src/iso.js');
      const {CLASSES}=await import('./src/classes.js');
      const game={char:{cls:'satria'},app:{data:{settings:{language:'en'}},input:{touch:{active:false}}},cam:new Camera()};
      const hud=new OnlineControls(game),canvas=document.createElement('canvas');
      const ctx=canvas.getContext('2d');canvas.width=480;canvas.height=270;
      const players=Array.from({length:8},(_,id)=>({id,name:'Pahlawan '+id,cls:'satria',level:12,online:true,x:id/3,y:id/4,hp:70,maxHp:100}));
      const hero=Object.assign(players[0],{mana:55,maxMana:80,xp:30,xpNext:80,gold:231,kills:17,potions:{obat:2,bai:1},equipped:{weapon:'Keris'},skills:CLASSES.satria.skills.map(()=>({mana:12,unlockAt:1,readyAt:0}))});
      const state={room:'nusantara',depth:3,tick:1000,players};
      Object.assign(game,{own:hero,player:hero,allies:players.slice(1)});
      hud.party.open=true;
      let measure=0,labels=0;
      const old=ctx.measureText.bind(ctx),paint=ctx.fillText.bind(ctx);
      ctx.measureText=v=>{measure++;return old(v);};ctx.fillText=(...a)=>{labels++;paint(...a);};
      const draw=()=>OnlineGame.prototype.drawCombatOverlay.call(game,ctx);
      for(let i=0;i<12;i++){hud.refresh(state,hero);draw();}
      measure=labels=0;
      const observer=new MutationObserver(()=>{});
      observer.observe(hud.root,{subtree:true,childList:true,attributes:true,characterData:true});
      const elapsed=[];
      for(let j=0;j<5;j++){
        const t=performance.now();
        for(let i=0;i<40;i++){state.tick++;hud.refresh(state,hero);draw();}
        elapsed.push(performance.now()-t);
      }
      elapsed.sort((a,b)=>a-b);
      const mutations=observer.takeRecords().length;
      const stable={mutations,measure,labels,median40ms:elapsed[2]};
      const roster=hud.roster.firstChild;
      hero.hp=45;hero.skills[0].readyAt=state.tick+26;hero.name='Nama Baru';
      hud.refresh(state,hero);draw();
      const changed={labels:measure,updatedRoster:hud.roster.textContent.includes('Nama Baru'),
        hp:hud.hp.value,cooldown:hud.skillTimes[0].textContent,disabled:hud.skillButtons[0].disabled,
        retainedRow:hud.roster.firstChild===roster};
      observer.disconnect();
      // Two snapshots can share a tick when a peer leaves or joins between
      // simulation steps. Keep the active actor buffers and update membership.
      Object.assign(game,{session:{id:0},snapshot:state,depth:3,seed:8,mobs:new Map(),peers:new Map(),drops:new Map(),
        char:{cls:'satria'},player:{stats:{}},allies:[],enemies:[],pickups:[],lastTick:-1,
        viewRevision:0,lastEvent:0,controls:hud,host:{orientationPaused:false}});
      const arrays=[game.allies,game.enemies,game.pickups];
      const accept=rows=>OnlineGame.prototype.accept.call(game,{...state,players:rows,seed:8,enemies:[],loot:[],events:[]});
      accept([hero,players[1],players[2]]);const peer=game.allies[0];
      accept([hero,players[1],{...players[2],away:true},players[3]]);
      const members=arrays.every((a,i)=>a===[game.allies,game.enemies,game.pickups][i])&&
        game.allies[0]===peer&&game.allies[1].id===3&&!game.peers.has(2);
      // Verify the shared camera still maps screen aim and movement correctly.
      let motion;
      Object.assign(game,{connection:{setMotion:m=>{motion=m;}},fx:{update(){}},combatVfx:{update(){}},floorT:0});
      const input={moveVector:()=>({x:0,y:1}),mouse:{inside:true,x:250,y:140},isDown:()=>false,pressed:()=>false};
      OnlineGame.prototype.update.call(game,input);
      const aim=Math.abs(motion.aimX-1)<1e-8&&Math.abs(motion.aimY)<1e-8;
      game.app.input.touch={active:true,originX:32,originY:200,mx:29,my:205};
      let circles=0;const arc=ctx.arc.bind(ctx);ctx.arc=(...args)=>{circles++;arc(...args);};
      draw();hud.dispose();
      return {stable,changed,members,aim,stickCircles:circles};
    });
    console.log(JSON.stringify(result));
    assert.equal(result.stable.labels,1600);
    assert.ok(result.members&&result.aim&&result.stickCircles===2);
    assert.ok(result.changed.updatedRoster && result.changed.hp===45 && result.changed.cooldown==='2s' && result.changed.disabled);
    if(!process.env.PROFILE_BASELINE){
      assert.equal(result.stable.mutations,0);assert.equal(result.stable.measure,0);
      assert.equal(result.changed.labels,1);assert.equal(result.changed.retainedRow,true);
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
