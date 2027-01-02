const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:8931/';
(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    for(const [width,height,cls,lang,id,expected] of [
      [568,320,'pesilat','en','finisher','190%'],[844,390,'pemburu','id','venom','6,5 s'],
      [1280,720,'dukun','en','thrift','60%'],[667,375,'satria','id','wide','150%'],
    ]){
      const touch=width<900,errors=[];
      const p=await b.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
      p.on('pageerror',e=>errors.push(e.message));
      await p.goto(new URL('?scene=title',base).href);
      await p.evaluate(async({cls,lang,id})=>{
        const {app}=await import('./src/main.js');
        window.qa=app;
        await app.assetsLoaded;
        const {makeCharacter}=await import('./src/classes.js');
        app.data.settings.language=lang;
        (await import('./src/i18n.js')).setLanguage(lang);
        app.character=makeCharacter(cls,'Ratri','female');
        Object.assign(app.character,{runUpgrades:[id],pendingUpgrade:true});
        app.goNow('game',{depth:5,seed:99});
      },{cls,lang,id});
      const row=p.locator('[data-legacy='+id+']');
      await row.waitFor();
      if(process.env.QA_OUT)await p.screenshot({path:process.env.QA_OUT+'/legacy-'+width+'.png'});
      assert.equal(await row.locator('b').innerText(),expected);
      if(cls==='pesilat')assert.match(await row.innerText(),/Fourth Chime/);
      const fit=await p.locator('.game-panel').evaluate(el=>[el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth]);
      assert.ok(fit.every(x=>x<=1),cls+' overflow '+fit);
      if(touch)await row.tap();else await row.click();
      await row.waitFor({state:'hidden'});
      assert.deepEqual(await p.evaluate(()=>qa.character.runUpgrades),[id,id]);
      const states=await p.evaluate(async()=>{
        const {SKILLS}=await import('./src/skills.js');
        const {CLASSES}=await import('./src/classes.js');
        const g=qa.scene,player=g.player;
        const skill=CLASSES[g.char.cls].skills[0];
        g.char.skills[skill]=1;
        player.stats.manaCost=17;
        const cost=player.skillTerms(SKILLS[skill],1).cost;
        const expected=SKILLS[skill].mana*.83*(g.char.cls==='dukun'?.6:1);
        const el=document.querySelector('.touch-controls [data-action=skill1]');
        player.mana=cost-2.1;
        qa.interface.update();
        const deficit=el.dataset.state==='spirit'?el.querySelector('.control-caption').textContent:null;
        const blocked=el.disabled;
        player.mana=cost;
        qa.interface.update();
        return {matches:Math.abs(cost-expected)<1e-6,deficit,blocked,ready:!el.disabled};
      });
      assert.ok(states.matches);
      if(touch)assert.deepEqual(states,{matches:true,deficit:lang==='en'?'−3 Spirit':'−3 Roh',blocked:true,ready:true});
      assert.deepEqual(errors,[]);
      await p.close();
    }
    console.log('Legacy choices fit and stack on all four heroes across English and Indonesian.');
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
