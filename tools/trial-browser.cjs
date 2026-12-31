const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    const p=await b.newPage({viewport:{width:667,height:320},isMobile:true,hasTouch:true,deviceScaleFactor:1});
    p.setDefaultTimeout(6000);
    const errors=[];
    p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
    await p.goto(new URL('?scene=title',process.env.BASE_URL||'http://127.0.0.1:19364/').href);
    await p.evaluate(async()=>{window.gameApp=(await import('./src/main.js')).app});
    const wait=phase=>p.waitForFunction(phase=>gameApp.sceneName==='game'&&!gameApp.pending&&!gameApp.fade&&gameApp.scene.trial?.phase===phase,phase);
    const tap=async(x,y)=>{
      const r=await p.locator('#screen').boundingBox();
      await p.touchscreen.tap(r.x+r.width*x/480,r.y+r.height*y/270);
    };
    const shot=async label=>{
      if(process.env.QA_OUT)await p.screenshot({path:process.env.QA_OUT+'/trial-'+label+'.png'});
      assert.ok(await p.evaluate(()=>{const el=document.querySelector('.game-panel');return el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1}),label);
    };
    await p.waitForTimeout(600);
    await tap(311,141);
    await p.waitForFunction(()=>gameApp.sceneName==='classSelect'&&!gameApp.fade);
    await tap(410,235);await wait('draft');
    await shot('draft');
    const cards=p.locator('[data-pick]');
    await cards.first().tap();await wait(null);
    await p.locator('[data-label="Kraton"]').tap();
    await wait('pause');
    await p.locator('.trial-actions button').first().tap();await wait(null);
    await p.reload();
    await p.evaluate(async()=>{window.gameApp=(await import('./src/main.js')).app});
    await p.waitForTimeout(500);await tap(311,141);await wait(null);
    await p.evaluate(()=>{gameApp.scene.hunt.target.damage(100000);gameApp.scene.nextFloor()});await wait('route');await shot('route');
    await p.locator('[data-pick=wild]').tap();await wait('draft');
    await cards.nth(1).tap();await wait(null);
    await p.evaluate(()=>{gameApp.scene.hunt.target.damage(100000);gameApp.scene.nextFloor()});await wait('event');
    await p.locator('[data-pick=rest]').tap();await wait('draft');
    await cards.last().tap();await wait(null);
    await p.evaluate(()=>gameApp.scene.enemies.find(e=>e.isBoss).damage(100000));
    await wait('result');await shot('win');
    await p.locator('.trial-actions button').first().tap();await wait('draft');
    await cards.first().tap();await wait(null);
    await p.evaluate(()=>gameApp.scene.player.hurt(99999,0,0,'Raksasa'));
    await wait('result');await shot('death');
    await p.locator('.trial-actions button').last().tap();
    await p.waitForFunction(()=>gameApp.sceneName==='title');
    assert.deepEqual(errors,[]);
    console.log('Mobile trial, reload, route, event, victory, replay and death passed.');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
