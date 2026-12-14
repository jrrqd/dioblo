// Exercise the actual encounter painter on desktop WebGL and a touch-only
// Canvas fallback. Step the simulation by hand to capture fast charge frames.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');

(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  for(const gpu of [true,false]){
    const name=gpu?'WebGL':'Canvas';
    const page=await browser.newPage({viewport:gpu?{width:1200,height:675}:{width:844,height:390},isMobile:!gpu,hasTouch:!gpu});
    const errors=[];
    const slow=process.env.SLOW_GIANT==='1';
    let release;
    if(slow){
      const gate=new Promise(resolve=>{release=resolve;});
      await page.route(/\/kumbookarno(?:-impact|-stride)?\.webp/,async route=>{
        await gate;await route.continue();
      });
    }
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400 && r.url().includes('/assets/'))errors.push(r.url());});
    if(!gpu)await page.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(k,...args){return k.startsWith('webgl')?null:get.call(this,k,...args);};
    });
    await page.goto(new URL('?scene=game&class=satria&seed=2&depth=4&skills=3',process.env.BASE_URL||'http://127.0.0.1:8931/').href);
    await page.evaluate(async()=>{
      window.qa=(await import('./src/main.js')).app;
      window.art=await import('./src/kum-art.js');
    });
    await page.waitForFunction(()=>qa.input.gameplay&&qa.scene.rendererName,{},{timeout:10000});
    const room=await page.evaluate(()=>{
      const g=window.game=qa.scene;
      if(!g.kumPlan)throw Error('seed did not produce ambush');
      g.update=()=>{};g.floorT=2;g.enemies=[];g.pickups=[];
      g.cam.x=g.player.x=g.kumPlan.cx+.5;g.cam.y=g.player.y=g.kumPlan.cy+.5;
      g.awakenGiant();
      window.giant=g.enemies.find(e=>e.type==='kumbookarno');
      if(!giant)throw Error('giant did not spawn');
      window.step=(n=1)=>{
        for(let i=0;i<n;i++){
          g.floorT+=1/60;giant.update(1/60);g.hud.update(g,1/60);
          g.combatVfx.update(1/60);g.fx.update();
        }
        qa.draw();
        return [giant.state,giant.cast?.kind,giant.phase,g.player.hp];
      };
      step();
      return g.kumRoom;
    });
    assert.ok(room);
    await page.waitForFunction(slow=>{
      const sheet=art.giantPose(giant,game.floorT)?.sheet;
      return sheet?.complete && (slow?sheet.naturalWidth===256:sheet.naturalWidth>256);
    },slow);
    assert.equal(await page.evaluate(()=>game.rendererName),name);
    const capture=async(label,n)=>{
      const result=await page.evaluate(n=>step(n),n);
      console.log(name,label,result);
      if(process.env.QA_OUT)await page.screenshot({path:process.env.QA_OUT+'/giant-'+name+'-'+label+'.png'});
      return result;
    };
    await capture('arrival',33);
    await capture('standing',25);
    assert.ok(await page.evaluate(()=>{
      const c=game.cam,p=c.project(giant.x,giant.y),s=c.canvasScale;
      const x=240+(p.x-240)*s,y=135+(p.y-135)*s;
      const hit=art.kumAim(game,x,y-55),feet=c.unproject(x,y);
      return hit?.x===giant.x && Math.abs(feet.ty-giant.y)<1e-5 && Math.abs(feet.tx-giant.x)<1e-5;
    }));
    const [wind,kind]=await capture('wind',59);
    assert.equal(wind,'wind');assert.equal(kind,'roll');
    const [charge]=await capture('rolling',46);
    assert.equal(charge,'charge');
    if(slow){
      assert.equal(await page.evaluate(()=>art.giantPose(giant,game.floorT).sheet.naturalWidth),256);
      release();
      await page.waitForFunction(()=>art.giantPose(giant,game.floorT)?.sheet.naturalWidth>256);
      console.log(name,'preview roll and full sheet handoff passed');
    }
    const [stagger]=await capture('stagger',24);
    assert.equal(stagger,'attack');
    await page.evaluate(()=>{giant.hp=giant.maxHp*.4;qa.data.settings.reducedMotion=true;qa.data.settings.lowQuality=true;});
    const [,,phase]=await capture('rage',76);
    assert.equal(phase,2);
    const [next,attack]=await capture('second',63);
    assert.equal(next,'wind');assert.equal(attack,'quake');
    await page.evaluate(()=>{qa.data.settings.reducedMotion=false;qa.data.settings.lowQuality=false;});
    const untilImpact=await page.evaluate(()=>Math.ceil(giant.wind*60));
    const [slam]=await capture('slam',untilImpact+3);
    assert.equal(slam,'attack');
    for(let i=1;i<=3;i++){
      const state=await page.evaluate(()=>{
        giant.damage(1e6);step(14);
        return [giant.healsUsed,giant.hp/giant.maxHp,!!game.kumRoom];
      });
      assert.deepEqual(state,[i,.75,true]);
      const msg=await page.evaluate(async()=>{
        const {bossMessage}=await import('./src/boss-presentation.js');
        return bossMessage(game,giant,true).title;
      });
      assert.ok(msg.includes('+'+i*25+'%'),msg);
      await capture('heal-'+i,4);
    }
    const clear=await page.evaluate(()=>{
      giant.damage(1e6);step(1);
      return !game.kumRoom&&!game.char.kumLock&&game.bossCue?.kind==='victory';
    });
    assert.ok(clear);
    await capture('victory',21);
    assert.equal(await page.evaluate(()=>game.cam.giantLift),0);
    assert.deepEqual(errors,[]);
    await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
