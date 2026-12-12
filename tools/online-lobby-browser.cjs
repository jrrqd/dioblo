// Real lobby, real join and reconnect. Only the deliberate failure is mocked.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:19873/';
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const url=new URL('?mode=online',base).href;
    await page.goto(url);
    await page.getByRole('button',{name:'Pilih pahlawan',exact:true}).waitFor();
    const previous=await page.evaluate(async()=>{
      const {app}=await import('./src/main.js');
      const {makeCharacter}=await import('./src/classes.js');
      app.character=makeCharacter('satria','SoloSave');
      app.data.settings.language='en';app.persist();
      return localStorage.getItem('dioblo.save.v1');
    });
    await page.reload();
    await page.evaluate(async()=>{window.testApp=(await import('./src/main.js')).app;});
    const scene=name=>page.waitForFunction(value=>window.testApp.sceneName===value,name);
    const count=page.locator('.online-lobby-count');
    await page.waitForFunction(()=>/\d+ players? online/.test(document.querySelector('.online-lobby-count')?.textContent));
    assert.match(await count.textContent(),/online/);
    await page.getByRole('button',{name:'Choose hero'}).tap();
    await scene('classSelect');
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(()=>testApp.scene.sel===1);
    const canvas=await page.locator('#screen').boundingBox();
    const tap=async(x,y)=>page.touchscreen.tap(canvas.x+x*canvas.width/480,canvas.y+y*canvas.height/270);
    // Two distinct taps in one simulation frame. Starting iOS name entry
    // must see the previous change, even before a render has occurred.
    await tap(430,18);
    await page.waitForFunction(()=>testApp.scene.gender==='female');
    await tap(335,18);
    await page.waitForFunction(()=>testApp.scene.gender==='male');
    const picked=await page.evaluate(()=>{
      const canvas=testApp.canvas,rect=canvas.getBoundingClientRect();
      for(const [x,y] of [[430,18],[60,239]]){
        const init={pointerType:'touch',button:0,pointerId:42,bubbles:true,
          clientX:rect.left+x*rect.width/480,clientY:rect.top+y*rect.height/270};
        for(const type of ['pointerdown','pointerup'])canvas.dispatchEvent(new PointerEvent(type,init));
      }
      return testApp.scene.gender;
    });
    assert.equal(picked,'female');
    const input=page.locator('input[aria-label="Name"]');
    await input.fill('Sari Uji');await input.press('Enter');
    await tap(409,239);
    await scene('onlineLobby');
    assert.match(await page.locator('.online-lobby-hero').textContent(),/Sari Uji.*Pemburu/);
    const match='**/api/multi/join';
    await page.route(match,route=>route.fulfill({status:503,contentType:'application/json',body:'{}'}),{times:1});
    await page.getByRole('button',{name:'Enter world'}).tap();
    await page.getByText('Could not reach the gate. Try again.').waitFor();
    await page.getByRole('button',{name:'Enter world'}).tap();
    await scene('online');
    const first=await page.evaluate(async()=>{
      const {app}=await import('./src/main.js');
      return [app.scene.session.id,app.scene.own.name,app.scene.own.cls,app.scene.own.gender,app.input.gameplay];
    });
    assert.deepEqual(first.slice(1),['Sari Uji','pemburu','female',true]);
    await page.getByRole('button',{name:'Leave',exact:true}).tap();
    await scene('title');
    await page.waitForFunction(()=>testApp.scene.t>0);
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(()=>testApp.scene.buttons[testApp.scene.sel].id==='online');
    await page.keyboard.press('Enter');
    await scene('onlineLobby');
    await page.getByRole('button',{name:'Resume online'}).press('Enter');
    await scene('online');
    const second=await page.evaluate(async()=>(await import('./src/main.js')).app.scene.session.id);
    assert.equal(first[0],second);
    await page.getByRole('button',{name:'Leave',exact:true}).tap();await scene('title');
    assert.equal(await page.evaluate(()=>localStorage.getItem('dioblo.save.v1')),previous);
    // Feed a standard pad through Input.update so title and lobby use the
    // production mapping and held A cannot activate the next screen twice.
    await page.evaluate(()=>{
      const buttons=Array.from({length:16},()=>({pressed:false,value:0}));
      const pad={index:0,connected:true,mapping:'standard',buttons,axes:[0,0]};
      Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});
      window.pressPad=async index=>{
        buttons[index].pressed=true;
        await new Promise(resolve=>setTimeout(resolve,90));
        buttons[index].pressed=false;
        await new Promise(resolve=>setTimeout(resolve,90));
      };
    });
    await page.evaluate(()=>window.pressPad(15));
    await page.evaluate(()=>window.pressPad(0));
    await scene('onlineLobby');
    await page.evaluate(()=>window.pressPad(13));
    assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Back');
    await page.evaluate(()=>window.pressPad(0));
    await scene('title');
    await page.keyboard.press('Enter');await scene('hub');
    assert.equal(await page.evaluate(()=>window.testApp.character.name),'SoloSave');
    assert.deepEqual(errors,[]);
    console.log('Passed direct lobby, ID/EN, live count, landscape touch, keyboard, class/name/gender, failed join retry, live join/reconnect, exit, standard controller navigation, offline continuation and byte-identical campaign save.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
