// The two world backends run the same twelve releases from real game scenes.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:8931/';
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try {
    for(const renderer of ['WebGL','Canvas']) {
      const page=await browser.newPage();
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      if(renderer==='Canvas')await page.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:get.call(this,type,...args);};
      });
      for(const cls of ['pemburu','pesilat']) {
        await page.goto(new URL('?shot=1&scene=game&class='+cls+'&frames=1&depth=3&seed=303',base).href);
        await page.locator('#shot-report').waitFor({state:'attached',timeout:90000});
        const result=await page.evaluate(async cls=>{
          const {app}=await import('./src/main.js'),g=app.scene,p=g.player;
          const {CLASSES}=await import('./src/classes.js');
          const {SKILLS}=await import('./src/skills.js');
          const {drawForestCasts}=await import('./src/forest-cast-art.js');
          if(!await (await import('./src/painted.js')).loadSkillArt())throw Error('Missing spell paintings');
          const c=document.createElement('canvas');c.width=480;c.height=270;
          const ctx=c.getContext('2d',{willReadFrequently:true});
          const digests=[];
          const target=g.enemies[0],x=p.x,y=p.y;
          for(const [index,skill] of ['primary',...CLASSES[cls].skills].entries()) {
            g.zones=[];g.decoys=[];g.allies=[];g.projectiles=[];g.combatVfx.events.length=0;
            p.x=x;p.y=y;p.faceX=1;p.faceY=0;g.cam.x=x;g.cam.y=y;
            g.enemies=[];
            if(index===0) {
              if(cls==='pesilat'){
                target.x=x+.1;target.y=y;target.dead=false;target.hp=9999;g.enemies=[target];p.combo=3;
              }
              g.playerAttack(p,{x:1,y:0});
            }else g.useSkill(p,SKILLS[skill],1);
            app.draw();
            ctx.clearRect(0,0,c.width,c.height);
            drawForestCasts(ctx,g);
            const rgba=ctx.getImageData(0,0,c.width,c.height).data;
            let n=0,hash=2166136261;
            for(let i=3;i<rgba.length;i+=4)if(rgba[i]){
              n++;
              hash=Math.imul(hash^i,16777619)^rgba[i-3]^rgba[i];
            }
            if(!n)throw Error(cls+'/'+skill+' rendered no world pixels');
            digests.push(hash);
          }
          return {renderer:g.rendererName,unique:new Set(digests).size};
        },cls);
        assert.deepEqual(result,{renderer,unique:6});
        console.log(renderer,cls,'six visually distinct cast effects');
      }
      assert.deepEqual(errors,[]);await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
