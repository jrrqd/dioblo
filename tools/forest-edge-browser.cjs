const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    for(const gpu of [true,false]){
      const page=await b.newPage({viewport:gpu?{width:1200,height:600}:{width:844,height:390},isMobile:!gpu,hasTouch:!gpu});
      const errors=[];
      await page.addInitScript(()=>{
        const draw=CanvasRenderingContext2D.prototype.drawImage;
        window.remainsBaked=0;
        CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
          const result=draw.call(this,image,...args);
          if(image instanceof HTMLImageElement && image.src.includes('/tomb-remains.webp'))window.remainsBaked++;
          return result;
        };
      });
      page.on('pageerror',e=>errors.push(e.message));
      if(!gpu)await page.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(k,...args){return k.startsWith('webgl')?null:get.call(this,k,...args);};
      });
      await page.goto(new URL('?scene=game&class=pemburu&seed=303&depth=4',process.env.BASE_URL||'http://127.0.0.1:8931/').href);
      await page.evaluate(async()=>{window.qa=(await import('./src/main.js')).app;});
      await page.waitForFunction(()=>qa.input.gameplay && qa.scene.rendererName && qa.scene.hazards?.length);
      const name=gpu?'WebGL':'Canvas';
      assert.equal(await page.evaluate(()=>qa.scene.rendererName),name);
      await page.evaluate(()=>{
        const g=qa.scene;g.update=()=>{};g.floorT=2;g.enemies=[];g.pickups=[];
      });
      await page.waitForFunction(()=>window.remainsBaked>=8);
      await page.waitForTimeout(950);
      for(const [x,y] of [[34,34],[20,20],[6,20],[20,6]]){
        await page.evaluate(([x,y])=>{
          const g=qa.scene;
          g.cam.x=g.player.x=x+.5;g.cam.y=g.player.y=y+.5;
          g.app.data.settings.lowQuality=x===6;
          g.app.data.settings.reducedMotion=y===6;
          qa.draw();
        },[x,y]);
        await page.waitForTimeout(170);
        if(process.env.QA_OUT)await page.screenshot({path:process.env.QA_OUT+'/edge-'+name+'-'+x+'-'+y+'.png'});
      }
      assert.equal(await page.evaluate(()=>window.remainsBaked),8);
      assert.deepEqual(errors,[]);console.log(name,'Forbidden Forest entry, interior, low quality and reduced motion painted');
      await page.close();
    }
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
