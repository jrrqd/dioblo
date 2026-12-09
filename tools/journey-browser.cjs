// Set QA_OUT to retain the map and live spring frames. Each run has fresh storage.
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {chromium}=require('playwright');
const base=process.env.BASE_URL || 'http://127.0.0.1:8931/';
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    for(const touch of [false,true]){
      const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},hasTouch:touch,isMobile:touch});
      const problems=[];
      page.on('pageerror',e=>problems.push(e.message));
      page.on('response',r=>{if(r.status()>=400)problems.push(r.status()+' '+r.url())});
      if(touch)await page.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(name,...args){return name.startsWith('webgl')?null:get.call(this,name,...args)};
      });
      await page.goto(base);
      await page.locator('.cinematic-gate>button:enabled').first().waitFor({timeout:60000});
      const cold=await page.evaluate(()=>performance.getEntriesByType('resource').filter(r=>r.name.includes('/assets/painted/')).reduce((n,r)=>n+r.encodedBodySize,0));
      assert.ok(cold<500000,'World sprite sheets loaded ahead of the story: '+cold);
      const saved=await page.evaluate(async()=>{
        const {app}=await import('./src/main.js'),{makeCharacter}=await import('./src/classes.js'),{SAVE_KEY}=await import('./src/config.js');
        app.data.character=makeCharacter('dukun','Dewi','female');app.data.character.floor=7;
        app.persist();return {key:SAVE_KEY,value:localStorage.getItem(SAVE_KEY)};
      });
      for(const scene of ['credits','title']){
        await page.goto(new URL('?scene='+scene,base).href);
        await page.waitForFunction(async s=>(await import('./src/main.js')).app.sceneName===s,scene);
        assert.equal(await page.evaluate(key=>localStorage.getItem(key),saved.key),saved.value);
      }
      await page.goto(new URL('?shot=1&scene=game&class=pemburu&gender=female&skills=2&frames=2&seed=303&depth=3',base).href);
      await page.locator('#shot-report').waitFor({state:'attached',timeout:90000});
      const shot=async name=>{if(process.env.QA_OUT)await page.screenshot({path:join(process.env.QA_OUT,name+(touch?'-phone':'-desktop')+'.jpg'),quality:88})};
      const before=await page.evaluate(async()=>{
        const {app}=await import('./src/main.js'),g=app.scene,p=g.player;
        const {setLanguage}=await import('./src/i18n.js');setLanguage('en');
        if(!g.tirta)throw Error('Spring missing');
        p.x=g.tirta.x-.85;p.y=g.tirta.y+.3;p.hp=1;p.mana=0;g.cam.x=p.x;g.cam.y=p.y;
        app.draw();return {hp:p.hp,mana:p.mana,renderer:g.rendererName};
      });
      assert.equal(before.renderer,touch?'Canvas':'WebGL');
      const button=page.getByRole('button',{name:/Drink from spring/});
      await button.waitFor();await shot('tirta');
      await button.click();
      const after=await page.evaluate(async()=>{
        const {app}=await import('./src/main.js');app.step();app.draw();
        const g=app.scene;return {used:g.tirtaSpent,hp:g.player.hp,mana:g.player.mana};
      });
      assert.ok(after.used && after.hp>1 && after.mana>0);
      await page.locator('[data-label="Peta"]').click();
      await page.evaluate(async()=>{const {app}=await import('./src/main.js');app.step();app.draw();});
      await page.waitForFunction(()=>performance.getEntriesByType('resource').some(r=>r.name.endsWith('/ui/floor-chart.webp')));
      await page.evaluate(async()=>(await import('./src/main.js')).app.draw());await shot('floor-chart');
      assert.match(await page.locator('[data-label="Peta"]').getAttribute('aria-description'),/Stairs/);
      await page.keyboard.press('Escape');
      const closed=await page.evaluate(async()=>{const {app}=await import('./src/main.js');app.step();return app.sceneName==='game' && !app.scene.showMap && !app.pending});
      assert.ok(closed);
      assert.equal(await page.evaluate(key=>localStorage.getItem(key),saved.key),saved.value);
      assert.deepEqual(problems,[]);console.log({cold,before,after,storageProtected:true});
      await page.close();
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
