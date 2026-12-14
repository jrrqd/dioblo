// Use an isolated local realm even if BASE_URL serves a published client.
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:8931/';
(async()=>{
  const {createService}=await import('../server/main.mjs');
  const api=createService();
  await new Promise(done=>api.server.listen(0,'127.0.0.1',done));
  let browser;
  const errors=[];
  try{
    browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
    for(const touch of [false,true]){
      const viewport=touch?{width:844,height:390}:{width:1280,height:720};
      const context=await browser.newContext({viewport,isMobile:touch,hasTouch:touch});
      if(touch)await context.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(k,...args){return k.startsWith('webgl')?null:get.call(this,k,...args);};
      });
      await context.route('**/api/multi/**',async route=>{
        const u=new URL(route.request().url());
        try{
          const response=await route.fetch({url:'http://127.0.0.1:'+api.server.address().port+u.pathname.slice(u.pathname.indexOf('/api/multi/'))+u.search});
          await route.fulfill({response});
        }catch{await route.abort().catch(()=>{});}
      });
      const page=await context.newPage();
      page.on('pageerror',e=>errors.push(e.message));
      const shot=async name=>{
        if(!process.env.QA_OUT)return;
        await page.waitForTimeout(210);
        await page.screenshot({path:join(process.env.QA_OUT,'tree-'+(touch?'touch-':'desktop-')+name+'.png')});
      };
      const click=async selector=>page.locator(selector)[touch?'tap':'click']();
      const node=id=>'[data-focus-key=tree-'+id+']';
      const open=async()=>{
        if(touch)await click('.tree-trigger');
        else await page.keyboard.press('t');
        await page.locator('.tree-close').waitFor();
      };
      const close=async()=>{
        if(touch)await click('.tree-close');
        else await page.keyboard.press('Escape');
        await page.locator('.tree-close').waitFor({state:'detached'});
      };
      // Scenario query parameters deliberately disable saving. Use the real
      // title flow and a fresh browser context to exercise campaign writes.
      await page.goto(new URL('?scene=title',base).href);
      await page.evaluate(async()=>{
        window.qa=(await import('./src/main.js')).app;
        const {makeCharacter}=await import('./src/classes.js');
        qa.character=makeCharacter('pemburu','Wijaya');
        qa.goNow('game',{depth:4,seed:303});
      });
      await page.waitForFunction(()=>qa.input.gameplay && qa.scene.rendererName);
      await page.evaluate(async touch=>{
        qa.scene.enemies=[];qa.scene.hazards=[];
        qa.data.settings.language=touch?'id':'en';
        (await import('./src/i18n.js')).setLanguage(qa.data.settings.language);
      },touch);
      await open();assert.ok(await page.locator('.tree-buy').isDisabled());
      const frozen=await page.evaluate(()=>qa.scene.floorT);
      await page.waitForTimeout(105);
      assert.equal(await page.evaluate(()=>qa.scene.floorT),frozen);
      await close();
      await page.evaluate(()=>{qa.scene.char.level=14;qa.scene.player.refreshStats(true);});
      await page.waitForFunction(()=>document.querySelector('.tree-trigger.has-points'));
      await shot('hud');
      if(!touch){
        await page.evaluate(()=>{
          window.treePad={index:0,mapping:'standard',connected:true,axes:[0,0,0,0],buttons:[]};
          Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[treePad]});
        });
        const press=async id=>{
          await page.evaluate(k=>treePad.buttons[k]={pressed:true},id);
          await page.waitForFunction(()=>qa.input.pad.mask);
          await page.evaluate(()=>treePad.buttons=[]);
          await page.waitForFunction(()=>!qa.input.pad.mask);
        };
        await press(10);
        await page.locator('.tree-close').waitFor();
        await press(15);
        assert.equal(await page.evaluate(()=>qa.interface.tree.selected),1);
        await press(14);await press(0);
        assert.ok(await page.evaluate(()=>document.activeElement.classList.contains('tree-buy') && !qa.scene.char.mastery));
        await press(0);
        await page.waitForFunction(()=>qa.scene.char.mastery===1);
        await press(1);
        await page.locator('.tree-close').waitFor({state:'detached'});
        await page.evaluate(()=>treePad.connected=false);
      }
      await open();
      if(!touch){
        await page.keyboard.press('ArrowRight');
        await page.locator(node(2)+'[aria-pressed=true]').waitFor();
        assert.ok(await page.locator('.tree-buy').isDisabled());
      }
      const buy=async(id,build)=>{
        await click(node(id));
        await page.locator(node(id)+'[aria-pressed=true]').waitFor();
        await click('.tree-buy');
        await page.waitForFunction(build=>qa.interface.tree.build===build,build);
        assert.ok(await page.locator('.tree-buy').isDisabled());
      };
      if(touch)await buy(0,1);
      await buy(1,2);await buy(2,3);
      await page.locator('.tree-spirit').waitFor();
      await shot('guardian');
      await buy(3,7);
      await click(node(4));
      await shot('branches');
      if(touch){
        for(const [width,height] of [[667,375],[568,320]]){
          await page.setViewportSize({width,height});
          await shot(width);
          assert.ok(await page.evaluate(()=>{
            const panel=qa.interface.panel;
            return panel.scrollWidth<=panel.clientWidth+1 && panel.scrollHeight<=panel.clientHeight+1 &&
              [...panel.querySelectorAll('button')].every(b=>b.offsetWidth>=44 && b.offsetHeight>=44);
          }));
        }
        await page.setViewportSize(viewport);
      }
      await buy(4,11);await buy(6,27);
      assert.equal(await page.evaluate(async()=>(await import('./src/save.js')).load().character.mastery),27);
      await close();
      await page.evaluate(()=>qa.goNow('hub'));
      await page.waitForFunction(()=>qa.interface.tree.button.dataset.place==='hub');
      await shot('hub');await open();
      assert.equal(await page.locator('.tree-node[data-state=known]').count(),6);
      await close();
      const name=touch?'Sekar':'Bayu';
      await page.evaluate(async({name,touch})=>{
        const {joinOnline}=await import('./src/online/client.js');
        const {OnlineGame}=await import('./src/online/game.js');
        const session=await joinOnline({cls:touch?'pesilat':'dukun',gender:touch?'female':'male',room:'nusantara',name});
        qa.startOnline(session,OnlineGame);
      },{name,touch});
      await page.waitForFunction(()=>qa.sceneName==='online' && qa.scene.own.warded && qa.input.gameplay);
      const player=api.rooms.get('nusantara').players.find(p=>p.name===name);
      await open();
      assert.ok(await page.locator('.tree-buy').isDisabled());
      player.sheet.level=3;
      await page.waitForFunction(()=>qa.scene.own.level===3);
      const tick=await page.evaluate(()=>qa.scene.lastTick);
      await buy(0,1);await buy(6,17);
      assert.equal(player.sheet.mastery,17);
      assert.ok(player.warded);
      assert.ok(await page.evaluate(t=>qa.scene.lastTick>t,tick));
      assert.equal(await page.evaluate(()=>qa.character.mastery),27);
      await shot('realm');
      if(touch){
        await page.setViewportSize({width:568,height:320});
        await click(node(2));await shot('realm-small');
        assert.ok(await page.evaluate(()=>qa.interface.panel.scrollHeight<=qa.interface.panel.clientHeight+1));
        await page.setViewportSize(viewport);
      }
      await close();
      await page.waitForFunction(()=>!qa.scene.controls.root.inert && qa.input.gameplay);
      await shot('realm-hud');
      await page.evaluate(()=>qa.scene.leave());
      await context.close();
      console.log(touch?'Canvas touch':'WebGL keyboard','tree layout, progression, campaign save, online ward and authority passed.');
    }
    assert.deepEqual(errors,[]);
  }finally{await browser?.close();await api.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
