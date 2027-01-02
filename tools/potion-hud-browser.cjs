// Chrome, simulated standard controller, and an isolated authoritative beta room.
// QA_OUT saves screenshots. BASELINE_URL optionally captures the prior desktop HUD.
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {chromium}=require('playwright');
const {BASE_URL='http://127.0.0.1:8931/',BASELINE_URL,QA_OUT}=process.env;
const scene='?shot=1&scene=game&class=pemburu&gender=female&skills=2&frames=2&seed=303&depth=3';

async function instrument(page) {
  await page.evaluate(async()=>{
    window.qa=(await import('./src/main.js')).app;
    await qa.interface.emblemImage.decode();
    window.pad={connected:true,index:0,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false}))};
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});
    const failed=new Image();
    failed.src='data:image/png;base64,AA==';
    await failed.decode().catch(()=>{});
    window.inspectHud=(fallback)=>{
      const ui=qa.interface,art=ui.emblemImage,c=qa.ctx,draw=c.drawImage,text=c.fillText;
      const tiles=[],labels=[];
      if(fallback==='failed')ui.emblemImage=failed;
      if(fallback==='loading')ui.emblemImage={complete:false};
      c.drawImage=function(img,...args){
        if(img===art)tiles.push(args.slice(0,4));
        return draw.call(this,img,...args);
      };
      c.fillText=function(value,...args){
        labels.push(String(value));
        return text.call(this,value,...args);
      };
      try{qa.draw();}finally{c.drawImage=draw;c.fillText=text;ui.emblemImage=art;}
      return {tiles,labels,pad:qa.input.gamepadActive};
    };
  });
}

(async()=>{
  const {createService}=await import('../server/main.mjs');
  const api=createService();
  await new Promise(resolve=>api.server.listen(0,'127.0.0.1',resolve));
  const errors=[];
  let browser;
  try {
    browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
    for(const mode of [...(BASELINE_URL?['before']:[]),'solo','touch','beta']){
      const touch=mode==='touch',online=mode==='beta';
      const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},hasTouch:touch,isMobile:touch});
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/api/multi/**',route=>{
        const u=new URL(route.request().url());
        return route.fetch({url:'http://127.0.0.1:'+api.server.address().port+u.pathname.slice(u.pathname.indexOf('/api/multi/'))+u.search}).then(response=>route.fulfill({response})).catch(()=>route.abort().catch(()=>{}));
      });
      const shot=async(name,clip)=>{if(QA_OUT)await page.screenshot({path:join(QA_OUT,mode+'-'+name+'.png'),clip})};
      await page.goto(new URL(scene,mode==='before'?BASELINE_URL:BASE_URL).href);
      await page.locator('#shot-report').waitFor({state:'attached',timeout:90000});
      await instrument(page);
      if(online){
        await page.evaluate(async()=>{
          const {joinOnline}=await import('./src/online/client.js');
          const {OnlineGame}=await import('./src/online/game.js');
          qa.startOnline(await joinOnline({cls:'pemburu',gender:'female',room:'nusantara',name:'Dewi'}),OnlineGame);
        });
        await page.waitForFunction(()=>{qa.step();qa.draw();return qa.scene.own?.warded});
      }
      const actor=online && api.rooms.get('nusantara').players.find(p=>p.name==='Dewi');
      const stock=async(obat,bai)=>{
        if(actor){
          Object.assign(actor.sheet.potions,{obat,bai});
          actor.hp=10;actor.mana=1;actor.potionAt=0;
          await page.waitForFunction(([r,b])=>{
            qa.step();qa.draw();
            return qa.scene.char.potions.obat===r && qa.scene.char.potions.bai===b;
          },[obat,bai]);
        } else await page.evaluate(([obat,bai])=>{
          Object.assign(qa.scene.char.potions,{obat,bai});
          qa.scene.player.hp=10;qa.scene.player.mana=1;qa.draw();
        },[obat,bai]);
      };
      for(const [r,b] of [[1,12],[12,1],[0,0],[100,123]]){
        await stock(r,b);
        const {tiles,labels}=await page.evaluate(()=>inspectHud());
        if(touch){
          for(const [action,count,x] of [['potion',r,200/3],['belt2',b,100]]){
            const button=page.locator('.touch-controls [data-action='+action+']');
            assert.ok(await button.isVisible());
            assert.equal(await button.innerText(),String(count));
            const style=await button.locator('.control-emblem').evaluate(el=>{
              const s=getComputedStyle(el);return [s.backgroundImage,parseFloat(s.backgroundPositionX),s.backgroundPositionY];
            });
            assert.match(style[0],/kraton-controls.webp/);
            assert.ok(Math.abs(style[1]-x)<.01 && style[2]==='100%');
          }
          assert.equal(tiles.length,0);
        }else if(mode!=='before'){
          assert.deepEqual(tiles,[[512,256,256,256],[768,256,256,256]]);
          for(const v of [r,b,'Q','2'])assert.ok(labels.includes(String(v)),mode+' missing '+v);
        }
        await shot(r+'-'+b);
        if(r===1 && touch)await shot('bar',{x:599,y:321,width:240,height:69});
        if(r===1 && !touch)await shot('bar',{x:360,y:582,width:560,height:124});
        if(mode==='before')break;
      }
      if(mode!=='before'){
        if(!touch)for(const state of ['loading','failed']){
          const result=await page.evaluate(s=>inspectHud(s),state);
          assert.equal(result.tiles.length,0);
          assert.ok(result.labels.includes('123') && result.labels.includes('100'));
          await shot(state);
        }
        for(const key of touch?['potion','belt2']:['q',12,'2',13,'q']){
          const red=['potion','q',12].includes(key),pad=typeof key==='number';
          await stock(3,4);
          if(touch)await page.locator('.touch-controls [data-action='+key+']').tap();
          else if(pad)await page.evaluate(i=>window.pad.buttons[i].pressed=true,key);
          else await page.keyboard.press(key);
          await page.evaluate(()=>{qa.step();qa.step();qa.draw()});
          if(pad)await page.evaluate(i=>{window.pad.buttons[i].pressed=false;qa.step()},key);
          if(online)await page.waitForFunction(()=>{qa.step();return qa.scene.char.potions.obat+qa.scene.char.potions.bai===6},null,{timeout:3500});
          assert.deepEqual(await page.evaluate(()=>[qa.scene.char.potions.obat,qa.scene.char.potions.bai]),red?[2,4]:[3,3]);
          const result=await page.evaluate(()=>inspectHud());
          assert.equal(result.pad,pad);
          if(!touch)for(const label of pad?['↑','↓']:['Q','2'])assert.ok(result.labels.includes(label));
          if(key===12)await shot('pad');
        }
      }
      if(online)await page.evaluate(()=>qa.scene.leave());
      console.log(mode,'passed');
      await page.close();
    }
    assert.deepEqual(errors,[]);
  }finally{await browser?.close();await api.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
