const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:8931/';
(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    for(const [depth,renderer] of [[8,'WebGL'],[4,'Canvas'],[1,'WebGL']]){
      const page=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      if(renderer==='Canvas')await page.addInitScript(()=>{
        const original=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(key,...args){
          return key.startsWith('webgl')?null:original.call(this,key,...args);
        };
      });
      await page.goto(new URL('?scene=game&class=pemburu&skills=2&seed=303&depth='+depth,base).href);
      await page.evaluate(async()=>{
        window.qa=(await import('./src/main.js')).app;
        (await import('./src/i18n.js')).setLanguage('en');
      });
      await page.waitForFunction(()=>qa.input.gameplay && qa.scene.rendererName && qa.scene.hazards?.length);
      assert.equal(await page.evaluate(()=>qa.scene.rendererName),renderer);
      const type=await page.evaluate(()=>{
        const g=qa.scene,h=g.hazards[0];
        g.enemies=[];g.pickups=[];g.cam.x=g.player.x=h.x;g.cam.y=g.player.y=h.y;
        g.player.iframes=0;g.floorT=(110-h.offset)/20;
        window.advance=g.update.bind(g);g.update=()=>{};
        return h.type;
      });
      await page.waitForFunction(()=>qa.scene.visibleVents.includes(qa.scene.hazards[0]));
      await page.waitForTimeout(500);
      if(process.env.QA_OUT)await page.screenshot({path:process.env.QA_OUT+'/warning-'+type+'.png'});
      const result=await page.evaluate(()=>{
        const p=qa.scene.player,full=p.hp;
        for(let i=0;i<29;i++)advance(qa.input);
        const before=p.hp;
        advance(qa.input);
        return [full,before,p.hp];
      });
      assert.equal(result[0],result[1]);assert.ok(result[2]<result[1]);
      await page.waitForTimeout(160);
      if(process.env.QA_OUT)await page.screenshot({path:process.env.QA_OUT+'/hit-'+type+'.png'});
      assert.deepEqual(errors,[]);console.log(renderer,type,result);
      await page.close();
    }
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
