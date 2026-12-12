// Play against a temporary realm, using the static game at BASE_URL.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:8081/';
(async()=>{
  // Each class enters its own fresh room so other players cannot block the retreat.
  const {createService}=await import('../server/main.mjs');
  const {roomWorld}=await import('../server/world.mjs');
  const api=createService({allowPrivateRooms:true});
  await new Promise(done=>api.server.listen(0,'127.0.0.1',done));
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    for(const scheme of ['mouse','touch','controller'])for(const cls of ['pemburu','satria','dukun','pesilat']){
      const room=cls+'-'+scheme;
      const floor=roomWorld(room,735);
      floor.enemies=[];
      api.rooms.set(room,floor);
      const mobile=scheme==='touch';
      const page=await browser.newPage({viewport:{width:960,height:540},hasTouch:mobile,isMobile:mobile});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      const cdp=await page.context().newCDPSession(page);
      if(scheme==='controller')await page.addInitScript(()=>{
        window.pad={index:0,mapping:'standard',connected:true,axes:[0,0,0,0],buttons:[]};
        Object.defineProperty(navigator,'getGamepads',{value:()=>[window.pad]});
      });
      await page.route('**/api/multi/**',async route=>{
        const req=route.request(),url=new URL(req.url());
        try{
          const res=await route.fetch({url:'http://127.0.0.1:'+api.server.address().port+url.pathname.slice(url.pathname.indexOf('/api/multi/'))+url.search});
          await route.fulfill({response:res});
        }catch{await route.abort().catch(()=>{});}
      });
      await page.addInitScript(({cls,room})=>localStorage.setItem('dioblo.online.hero.v1',
        JSON.stringify({cls,gender:'male',name:'Aim '+cls,room})),{cls,room});
      await page.goto(new URL('?mode=online',base).href);
      await page.locator('.online-primary').click();
      await page.locator(mobile?'.touch-controls':'.online-party-vitals').waitFor();
      await page.evaluate(async()=>{window.qa=(await import('./src/main.js')).app;});
      await page.waitForFunction(()=>qa.scene.rendererName && qa.input.gameplay);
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
        const {mx,my,ax,ay}=setup;
        const left=[(mx-my)/2,(mx+my)/2],right=[(ax-ay)/Math.SQRT2,(ax+ay)/Math.SQRT2];
        const stick=(id,x,y)=>({id,x,y});
        if(scheme==='mouse'){
          await page.mouse.move(canvas.x+canvas.width*setup.x/480,canvas.y+canvas.height*setup.y/270);
          await page.keyboard.down(setup.key);
          if(i)await page.keyboard.press('z');else await page.mouse.down();
        }else if(mobile){
          const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
          await touch('touchStart',stick(1,180,300),stick(2,610,222));
          const held=[stick(1,180+85*left[0],300+85*left[1]),stick(2,610+85*right[0],222+85*right[1])];
          await touch('touchMove',...held);
          if(i){
            const r=await page.locator('.touch-controls [data-action=skill1]').boundingBox();
            await touch('touchStart',...held,stick(3,r.x+r.width/2,r.y+r.height/2));
          }
        }else{
          await page.evaluate(({left,right,i})=>{
            pad.axes=[...left,...right];pad.buttons[i?4:0]={pressed:true};
          },{left,right,i});
        }
        try{
          await page.waitForFunction(({action,setup})=>{
            const g=qa.scene;
            return g.snapshot.events.some(e=>e.id>setup.event && e.actor===g.session.id && e.kind===action &&
              e.faceX*setup.ax+e.faceY*setup.ay>.94);
          },{action,setup},{polling:50,timeout:15000});
          await page.waitForFunction(s=>{
            const p=qa.scene.own;
            return (p.x-s.px)*s.mx+(p.y-s.py)*s.my>.10;
          },setup,{polling:50,timeout:6000});
        }catch(error){
          console.error(scheme,cls,action,setup,await page.evaluate(()=>{
            const g=qa.scene;
            return {move:qa.input.moveVector(),aim:qa.input.manualAim,x:g.own.x,y:g.own.y,motion:g.connection.motion};
          }));
          throw error;
        }finally{
          if(mobile)await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
          else if(scheme==='controller')await page.evaluate(()=>{pad.axes=[0,0,0,0];pad.buttons=[];});
          else {await page.keyboard.up(setup.key);if(!i)await page.mouse.up();}
        }
      }
      assert.equal(await page.evaluate(()=>qa.scene.own.dead),false);
      assert.deepEqual(errors,[]);
      if(mobile)await page.locator('.game-tools [data-label=Kraton]').tap();
      else await page.locator('.online-exit').click();
      await page.waitForFunction(()=>qa.sceneName==='title');
      await page.close();
      console.log(scheme,cls+' passed aimed attack while retreating and aimed skill while strafing');
    }
  }finally{await browser.close();await api.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
