const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    for(const [lang,width,height] of [['en',1280,720],['id',844,390],['en',568,320]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:width<1000,isMobile:width<1000});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
      await page.goto(new URL('?primbon=kumbookarno',process.env.BASE_URL||'http://127.0.0.1:8931/').href);
      await page.locator('.primbon-story').waitFor();
      await page.evaluate(async lang=>{
        window.qa=(await import('./src/main.js')).app;
        const {setLanguage}=await import('./src/i18n.js');
        setLanguage(lang);qa.interface.signature='';qa.draw();
      },lang);
      const story=await page.locator('.primbon-story').innerText();
      for(const s of ['+25%','+50%','+75%',lang==='en'?'rubies':'delima'])assert.ok(story.includes(s),story);
      const save=await page.evaluate(()=>localStorage.getItem('dioblo.save.v1'));
      await page.locator('[data-pose=attack]').click();
      await page.waitForFunction(()=>qa.interface.archive.lastSheet?.naturalWidth>256);
      assert.ok(await page.locator('.full-practice').isHidden());
      assert.ok(await page.evaluate(()=>{
        const a=qa.interface.archive,r=a.root;
        return a.ids.length===27 && a.id==='kumbookarno' && r.scrollWidth<=r.clientWidth+1 && r.scrollHeight<=r.clientHeight+1;
      }));
      if(process.env.QA_OUT)await page.screenshot({path:process.env.QA_OUT+'/book-'+width+'.png'});
      await page.evaluate(()=>qa.interface.archive.select('buto_ijo'));
      assert.ok(await page.locator('.full-practice').isVisible());
      assert.equal(await page.evaluate(()=>localStorage.getItem('dioblo.save.v1')),save);
      assert.deepEqual(errors,[]);
      console.log(lang,width,'giant archive, bonus tiers, animation, layout and practice return passed');
      await page.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
