// Run against the combined dev server or a deployed game with BASE_URL.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=new URL(process.env.BASE_URL||'http://127.0.0.1:8081/');
const room=process.env.ONLINE_ROOM||'nusantara';
const suffix=Date.now().toString(36).slice(-4);
const profiles=[{name:'Sari '+suffix,cls:'pemburu',gender:'female'},{name:'Wira '+suffix,cls:'satria',gender:'male'}];
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
  try{
    const pages=[],errors=[];
    for(const [i,profile] of profiles.entries()){
      const page=await browser.newPage({viewport:i?{width:844,height:390}:{width:1024,height:650},hasTouch:!!i,isMobile:!!i});
      pages.push(page);
      page.on('pageerror',e=>errors.push(e.message));
      await page.addInitScript(({profile,room,names})=>{
        const key='dioblo.online.hero.v1';
        if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({...profile,room}));
        window.paintedNames={};
        const paint=CanvasRenderingContext2D.prototype.fillText;
        CanvasRenderingContext2D.prototype.fillText=function(text,...rest){
          if(names.includes(text))window.paintedNames[text]=true;
          return paint.call(this,text,...rest);
        };
      },{profile,room,names:profiles.map(p=>p.name)});
      await page.goto(new URL('?mode=online',base).href);
      await page.locator('.online-lobby .online-primary').click();
      await page.locator(i?'.touch-controls':'.online-party-vitals').waitFor({timeout:25000});
    }
    for(const [i,page] of pages.entries()){
      await page.waitForFunction(()=>Object.keys(window.paintedNames).length===2,null,{timeout:20000});
      assert.equal(await page.locator(i?'.touch-controls [data-action^=skill]:disabled':'.online-skill:disabled').count(),4);
    }
    const presence=async()=>(await (await pages[0].request.get(new URL('api/multi/presence',base).href)).json()).online;
    assert.ok(await presence()>=2);
    const observer=pages[1];
    await observer.evaluate(async()=>{window.onlineTestApp=(await import('./src/main.js')).app;});
    const peer=()=>observer.evaluate(async name=>{
      const {app}=await import('./src/main.js');
      const p=app.scene.snapshot.players.find(p=>p.name===name);
      return [p.x,p.y,p.id,app.scene.seed];
    },profiles[0].name);
    const identity=async page=>page.evaluate(async()=>{
      const {app}=await import('./src/main.js');return [app.scene.own.id,app.scene.seed];
    });
    const original=await identity(observer);
    const initial=await peer();
    await pages[0].bringToFront();
    for(const key of ['d','s','a','w']){
      await pages[0].keyboard.down(key);
      try{
        await observer.waitForFunction(({name,x,y})=>{
          const p=window.onlineTestApp.scene.snapshot.players.find(p=>p.name===name);
          return p && Math.hypot(p.x-x,p.y-y)>.15;
        },{name:profiles[0].name,x:initial[0],y:initial[1]},{timeout:8000,polling:120});
      }catch(e){if(e.name!=='TimeoutError')throw e;}
      finally{await pages[0].keyboard.up(key);}
      const next=await peer();
      if(Math.hypot(next[0]-initial[0],next[1]-initial[1])>.15)break;
    }
    const moved=await peer();
    assert.ok(Math.hypot(moved[0]-initial[0],moved[1]-initial[1])>.15,'Remote player movement');
    await pages[0].keyboard.press('j');
    await observer.waitForFunction(name=>{
      const app=window.onlineTestApp;
      return app.scene.snapshot.events.some(e=>e.kind==='attack'&&e.actor===app.scene.snapshot.players.find(p=>p.name===name).id);
    },profiles[0].name,{timeout:20000,polling:100});
    await observer.reload();
    await observer.locator('.online-primary').click();
    await observer.locator('.touch-controls').waitFor();
    assert.deepEqual(await identity(observer),original);
    await pages[0].locator('.online-exit').click();
    await observer.locator('.game-tools [data-label=Kraton]').tap();
    assert.deepEqual(errors,[]);
    console.log('Two browser profiles passed: join, presence, skill locks, both painted names, remote movement and attack, identity on reload, exit.');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
