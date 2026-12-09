// Verify live casts select the same painted frames on both world renderers.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:8931/';
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    for(const mode of ['WebGL','Canvas']){
      const page=await browser.newPage({viewport:{width:960,height:540}});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      if(mode==='Canvas')await page.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args);
        };
      });
      await page.goto(new URL('?shot=1&scene=game&frames=2',base).href);
      await page.locator('#shot-report').waitFor({state:'attached'});
      const results=await page.evaluate(async()=>{
        const {app}=await import('./src/main.js');
        const {CLASSES,makeCharacter}=await import('./src/classes.js');
        const {SKILLS}=await import('./src/skills.js');
        const {Enemy}=await import('./src/entities/enemy.js');
        const {visitHeroCastArt,warmHeroCastArt}=await import('./src/hero-cast-art.js');
        const ctx=CanvasRenderingContext2D.prototype,original=ctx.drawImage;
        let calls=[];
        ctx.drawImage=function(image,...args){
          if(image.src?.includes('/hero-casts/'))calls.push([image.src.split('/').at(-1),args[0]/args[2],args[1]/args[3]]);
          return original.call(this,image,...args);
        };
        const results=[];
        try{
          for(const cls of ['satria','dukun']){
            app.character=makeCharacter(cls,'Cast test');
            app.goNow('game',{depth:1,seed:10});
            const g=app.scene,p=g.player;
            await warmHeroCastArt(cls).decode();
            for(const [row,id] of [CLASSES[cls].startSkills[0],...CLASSES[cls].skills].entries()){
              g.combatVfx.reset();g.zones=[];g.allies=[];g.projectiles=[];p.effects=[];
              const enemy=new Enemy(g,{type:'pocong',x:p.x+1,y:p.y});
              enemy.x=p.x+1;enemy.y=p.y;enemy.hp=enemy.maxHp=1e5;g.enemies=[enemy];
              p.faceX=1;p.faceY=0;
              if(row===0)g.playerAttack(p,{x:1,y:0});
              else g.useSkill(p,SKILLS[id],1);
              g.cam.x=p.x;g.cam.y=p.y;
              for(const reduced of [false,true]){
                app.data.settings.reducedMotion=reduced;
                const marks=[];
                visitHeroCastArt(g,(...args)=>marks.push(args));
                calls=[];app.draw();
                const seen=calls.filter(call=>call[0]===cls+'.webp'&&call[2]===row);
                results.push({id,renderer:g.rendererName,reduced,count:seen.length,
                  coordinates:marks.every(mark=>mark.slice(1).every(Number.isFinite)),
                  frozen:!reduced||seen.every(call=>call[1]===1)});
              }
            }
          }
        }finally{ctx.drawImage=original;}
        return results;
      });
      assert.equal(results.length,24);
      for(const r of results)assert.ok(r.renderer===mode&&r.count>0&&r.coordinates&&r.frozen,JSON.stringify(r));
      assert.deepEqual(errors,[]);console.log(mode+' passed '+results.length+' live cast checks');
      await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
