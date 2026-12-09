// Run against a temporary realm via npm run serve:online.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:8081/';
(async()=>{
  // Each class enters its own fresh room so other players cannot block the retreat.
  const {createService}=await import('../server/main.mjs');
  const api=createService({allowPrivateRooms:true});
  await new Promise(done=>api.server.listen(0,'127.0.0.1',done));
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    for(const cls of ['pemburu','satria','dukun','pesilat']){
      const page=await browser.newPage({viewport:{width:960,height:540}});
      await page.route('**/api/multi/**',async route=>{
        const req=route.request(),url=new URL(req.url());
        try{
          const res=await route.fetch({url:'http://127.0.0.1:'+api.server.address().port+url.pathname+url.search});
          if(url.pathname.endsWith('/join'))api.rooms.get(cls).enemies=[];
          await route.fulfill({response:res});
        }catch{await route.abort().catch(()=>{});}
      });
      await page.addInitScript(cls=>localStorage.setItem('dioblo.online.hero.v1',
        JSON.stringify({cls,gender:'male',name:'Aim '+cls,room:cls})),cls);
      await page.goto(new URL('?mode=online',base).href);
      await page.locator('.online-primary').click();
      await page.locator('.online-party-vitals').waitFor();
      await page.evaluate(async()=>{window.qa=(await import('./src/main.js')).app;});
      await page.waitForFunction(()=>qa.scene.rendererName);
      const canvas=await page.locator('#screen').boundingBox();
      for(const [i,action] of ['attack','cast'].entries()){
        const setup=await page.evaluate(i=>{
          const g=qa.scene,p=g.player;
          const options=[['d',1,-1],['s',1,1],['a',-1,1],['w',-1,-1]];
          const [key,mx,my]=options.find(([,x,y])=>g.canStand(p.x+x*.8,p.y+y*.8))||options[0];
          // Aim backwards for a basic attack and across movement for a skill.
          const ax=(i?-my:-mx)/Math.SQRT2,ay=(i?mx:-my)/Math.SQRT2;
          const point=g.cam.project(p.x+ax*7,p.y+ay*7),scale=g.cam.canvasScale;
          return {key,ax,ay,mx,my,x:240+(point.x-240)*scale,y:135+(point.y-135)*scale,
            event:g.lastEvent,px:g.own.x,py:g.own.y};
        },i);
        await page.mouse.move(canvas.x+canvas.width*setup.x/480,canvas.y+canvas.height*setup.y/270);
        await page.keyboard.down(setup.key);
        try{
          if(i)await page.keyboard.press('z');else await page.mouse.down();
          await page.waitForFunction(({action,setup})=>{
            const g=qa.scene;
            return g.snapshot.events.some(e=>e.id>setup.event && e.actor===g.session.id && e.kind===action &&
              e.faceX*setup.ax+e.faceY*setup.ay>.94);
          },{action,setup},{polling:50,timeout:15000});
          await page.waitForFunction(s=>{
            const p=qa.scene.own;
            return (p.x-s.px)*s.mx+(p.y-s.py)*s.my>.10;
          },setup,{polling:50,timeout:6000});
        }finally{await page.keyboard.up(setup.key);if(!i)await page.mouse.up();}
      }
      assert.equal(await page.evaluate(()=>qa.scene.own.dead),false);
      await page.locator('.online-exit').click();await page.close();
      console.log(cls+' passed aimed attack while retreating and aimed skill while strafing');
    }
  }finally{await browser.close();await api.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
