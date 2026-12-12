const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:8931/';
(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    for(const gpu of [true,false]){
      const page=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      if(!gpu)await page.addInitScript(()=>{
        const original=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(key,...args){
          return key.startsWith('webgl')?null:original.call(this,key,...args);
        };
      });
      await page.goto(new URL('?scene=game&class=pemburu&skills=2&seed=303&depth=3',base).href);
      await page.evaluate(async()=>{
        window.qa=(await import('./src/main.js')).app;
        (await import('./src/i18n.js')).setLanguage('en');
      });
      await page.waitForFunction(()=>qa.input.gameplay && qa.scene.rendererName && qa.scene.hunt);
      const name=gpu?'WebGL':'Canvas';
      assert.equal(await page.evaluate(()=>qa.scene.rendererName),name);
      const rect=await page.locator('#screen').boundingBox();
      const point=(x,y,id)=>({x:rect.x+x*rect.width/480,y:rect.y+y*rect.height/270,id});
      const tap=(x,y)=>{const p=point(x,y,1);return page.touchscreen.tap(p.x,p.y);};
      const shot=async file=>{if(process.env.QA_OUT)await page.screenshot({path:process.env.QA_OUT+'/'+file+'-'+name+'.png'});};
      const cdp=await page.context().newCDPSession(page);
      const touch=(type,...points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
      const map=page.locator('.game-tools [data-label="Peta"]');
      await map.tap();
      await page.waitForFunction(()=>qa.scene.showMap && qa.scene.chartPlan);
      await tap(190,225);
      await page.waitForFunction(()=>qa.scene.routeStop?.kind==='spring');
      await page.keyboard.press('ArrowRight');
      await page.waitForFunction(()=>qa.scene.routeStop?.kind==='treasure');
      await tap(365,225);
      await page.waitForFunction(()=>qa.scene.hunt.accepted && qa.scene.routeStop?.kind==='hunt');
      assert.match(await map.getAttribute('aria-description'),/Hunt/);
      await shot('hunt');
      await map.tap();
      await page.waitForFunction(()=>qa.input.gameplay && !qa.scene.showMap);
      await tap(300,125);
      assert.equal(await page.evaluate(()=>!!qa.scene.player.swingFace),false);
      await touch('touchStart',point(90,160,1),point(310,125,2));
      await touch('touchMove',point(50,160,1),point(360,125,2));
      await page.waitForFunction(()=>qa.input.moveVector().x<-.95 && qa.input.manualAim?.x>.7 &&
        qa.scene.player.swingFace?.x>.7 && qa.scene.player.swingFace?.y<-.7);
      await shot('precision');
      await touch('touchMove',point(50,160,1),point(310,83,2));
      await page.waitForFunction(()=>qa.scene.player.swingFace?.x<-.7 && qa.scene.player.swingFace?.y<-.7);
      await touch('touchCancel');
      await page.waitForFunction(()=>!qa.input.manualAim && !qa.input.isDown('attack') && !qa.input.touch.active);
      assert.deepEqual(errors,[]);
      console.log(name,'passed route selection, keyboard, touch, hunt, independent retreat, two attack angles and cancellation.');
      await page.close();
    }
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
