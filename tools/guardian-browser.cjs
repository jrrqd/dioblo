// Run with Playwright and a local tools/serve.py server. No game cheats:
// every screenshot lands on a real simulation step during an actual cast.
const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=process.env.BASE_URL||'http://127.0.0.1:8931/';
const out=process.env.QA_OUT;
if(out)fs.mkdirSync(out,{recursive:true});
(async()=>{
  const browser=await chromium.launch({channel:process.env.CHANNEL||'chrome',args:['--enable-unsafe-swiftshader']});
  try {
    for(const mode of (process.env.MODES||'WebGL,Canvas,Reduced').split(',')){
      const page=await browser.newPage({viewport:mode==='WebGL'?{width:1280,height:720}:{width:844,height:390},hasTouch:mode!=='WebGL'});
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
      if(mode==='Canvas')await page.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(type,...opts){
          return type.startsWith('webgl')?null:get.call(this,type,...opts);
        };
      });
      await page.goto(new URL('?shot=1&scene=game&frames=4&seed=111',root).href);
      await page.waitForSelector('#shot-report',{state:'attached'});
      const ids=await page.evaluate(async()=>{
        const {app}=await import('./src/main.js');
        await app.assetsLoaded;
        const {BOSS_MOVES}=await import('./src/boss-moves.js');
        return Object.entries(BOSS_MOVES).flatMap(([id,moves])=>moves.map(move=>[id,move.kind]));
      });
      let total=0;
      for(const [id,kind] of ids){
        const report=await page.evaluate(async({id,kind,mode,save})=>{
          const {app}=await import('./src/main.js');
          const {loadSorcery,visitSorcery}=await import('./src/sorcery.js');
          const {warmFloor,motionFrame}=await import('./src/monster-motion.js');
          const {templeRenderer}=await import('./src/temple-renderer.js');
          const initial=JSON.stringify(app.data);
          const store=JSON.stringify(localStorage);
          app.goNow('game',{id,practice:true,cls:'satria',drill:kind});
          const g=app.scene,e=g.opponent;
          g.app.data.settings.reducedMotion=g.app.data.settings.lowQuality=mode==='Reduced';
          app.draw();
          const r=templeRenderer();
          const loaded=await warmFloor(g.enemies);
          await g.heroReady;
          await Promise.all([r?.ready,r?.courtLight.ready,...(g.canvasCourt?[g.canvasCourt.view,g.canvasCourt.seals,g.canvasCourt.bowls,g.canvasCourt.statues].map(im=>im.decode()):[])]);
          if(!loaded.every(Boolean)||!(await loadSorcery(id).ready))throw Error(id+' art did not load');
          const frames=[],stages=new Set();
          let particles=0;
          for(let step=0;step<600;step++){
            app.step();
            const c=e.cast;
            if(!c)continue;
            if(c.kind!==kind)throw Error(kind+' changed to '+c.kind);
            const f=motionFrame(id,'idle',0,false,null,null,e);
            if(f.special)stages.add(f.index%4);
            let n=0;
            visitSorcery(g,(id,k,x,y,size,alpha)=>{
              if(![x,y,size,alpha].every(Number.isFinite)||alpha<0||alpha>1||k<0||k>15)throw Error(kind+' invalid VFX');
              n++;
            });
            particles=Math.max(particles,n);
            const take=frames.length===0 && e.state==='wind' && e.wind<.22 ||
              frames.length===1 && (e.state==='charge' && e.animT>=6 || e.state==='attack' && e.animT>=14) ||
              frames.length===2 && e.state==='attack' && e.animT>=27;
            if(!take)continue;
            app.draw();
            const glError=r?.gl.getError()||0;
            if(glError || app.fatal)throw Error(kind+' failed '+glError+' '+app.fatal);
            const {width:w,height:h}=app.canvas;
            const pixels=app.ctx.getImageData(0,0,w,h).data;
            let bright=0,signature=1;
            for(let y=Math.floor(h*.19);y<h*.78;y+=3)for(let x=Math.floor(w*.2);x<w*.8;x+=3){
              const k=(y*w+x)*4;
              if(pixels[k]+pixels[k+1]+pixels[k+2]>120)bright++;
              signature=(signature*31+pixels[k]+pixels[k+2])|0;
            }
            frames.push({bright,signature,image:save?app.canvas.toDataURL('image/jpeg',.92).split(',')[1]:''});
            if(frames.length===3)break;
          }
          if(initial!==JSON.stringify(app.data)||store!==JSON.stringify(localStorage))throw Error('Practice mutated a save');
          return {frames,particles,stages:[...stages],renderer:g.rendererName};
        },{id,kind,mode,save:!!out});
        assert.equal(report.renderer,mode==='Canvas'?'Canvas':'WebGL');
        assert.deepEqual(report.stages,[0,1,2,3],id+' '+kind);
        assert.equal(new Set(report.frames.map(f=>f.signature)).size,3,kind);
        assert.ok(report.frames.every(f=>f.bright>2000),kind);
        if(mode==='Reduced')assert.equal(report.particles,0);
        else assert.ok(report.particles>0,kind+' missing magic');
        if(out)report.frames.forEach((f,i)=>fs.writeFileSync(path.join(out,[mode,id,kind,i].join('-')+'.jpg'),Buffer.from(f.image,'base64')));
        total+=report.frames.length;
      }
      assert.deepEqual(errors,[]);
      console.log(mode+': '+ids.length+' moves, '+total+' rendered stages, no save mutations or asset failures');
      await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
