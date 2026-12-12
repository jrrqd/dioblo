// Fresh contexts only. Exercise both an isolated duel and starting over.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:8931/';
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    for(const [width,height,lang,gender,duel] of [[844,390,'en','female',true],[568,320,'id','male',false],[1280,720,'id','female',true]]){
      const touch=width<900,errors=[];
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
      p.on('pageerror',e=>errors.push(e.message));
      await p.goto(new URL('?scene=title',base).href);
      await p.evaluate(async({lang,gender})=>{
        const {app}=await import('./src/main.js');
        window.qa=app;
        const {makeCharacter}=await import('./src/classes.js');
        app.data.settings.language=lang;
        (await import('./src/i18n.js')).setLanguage(lang);
        app.character=makeCharacter('pesilat','Ratri',gender);
        Object.assign(app.character,{level:11,deepest:7,kills:42,bosses:1,perfectDodges:12,time:726,runUpgrades:['wide','finisher','vigor']});
        app.goNow('game',{depth:7,seed:98});
        const g=app.scene;
        g.player.hp=1;
        g.player.hurt(27,g.player.x+1,g.player.y,'Pocong');
        g.die();
      },{lang,gender});
      const panel=p.locator('[data-mode=death]');
      await panel.waitFor();
      await p.waitForFunction(()=>document.querySelector('.cakra-portrait img')?.naturalWidth);
      if(process.env.QA_OUT)await p.screenshot({path:process.env.QA_OUT+'/cakra-'+width+'.png'});
      const check=await panel.evaluate(el=>({
        single:el.querySelector('.cakra-portrait img').clientWidth>=2*el.querySelector('.cakra-portrait').clientWidth,
        text:el.innerText,extra:el.scrollWidth-el.clientWidth,
        visible:[...el.querySelectorAll('button')].every(b=>b.getBoundingClientRect().bottom<=innerHeight &&
          b.getBoundingClientRect().height>=44)
      }));
      assert.ok(check.single && check.extra<2 && check.visible,JSON.stringify(check));
      assert.match(check.text,/Pocong/);
      assert.match(check.text,/12:06/);
      assert.equal(await p.evaluate(()=>qa.character),null);
      await panel.locator('button').nth(duel?1:0).click();
      if(duel){
        await p.waitForFunction(()=>qa.scene.practice && qa.scene.id==='pocong');
        assert.equal(await p.evaluate(()=>qa.scene.player.char.gender),gender);
        assert.equal(await p.evaluate(()=>qa.character),null);
      }else{
        await p.waitForFunction(()=>qa.sceneName==='hub');
        assert.equal(await p.evaluate(()=>qa.character.level),1);
      }
      assert.equal(await p.evaluate(async()=>(await import('./src/save.js')).load().cakra.length),1);
      assert.deepEqual(errors,[]);
      console.log('Cakra passed',width,height,lang,duel?'duel':'new character');
      await p.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
