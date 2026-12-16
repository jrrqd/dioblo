const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(new URL('?shot=1&scene=game&class=satria&seed=10&frames=2',process.env.BASE_URL||'http://127.0.0.1:19364/').href);
    await page.locator('#shot-report').waitFor({state:'attached'});
    const count=await page.evaluate(async()=>{
      const {app}=await import('./src/main.js');
      const {paintedFrame}=await import('./src/painted.js');
      const {warmHero}=await import('./src/hero-motion.js');
      const {plainItem}=await import('./src/plain-item.js');
      const {templeRenderer}=await import('./src/temple-renderer.js');
      const g=app.scene;
      let n=0;
      for(const cls of ['satria','pemburu','dukun','pesilat'])for(const gender of ['male','female']){
        await warmHero(cls,gender);
        const ch=g.char;
        ch.cls=cls;ch.gender=gender;
        ch.equipped={};
        const actor={char:ch,poseSteady:true};
        const raw=paintedFrame(cls,'idle',0,false,{x:1,y:1},null,actor);
        ch.equipped={helm:plainItem('topi'),chest:plainItem('baju'),legs:plainItem('celana')};
        for(const state of ['idle','walk','attack','cast','dash'])for(let d=0;d<8;d++){
          const face={x:Math.cos(d*Math.PI/4),y:Math.sin(d*Math.PI/4)};
          const sample=()=>paintedFrame(cls,state,1,false,face,null,actor);
          const p=sample();
          if(!(p.sheet instanceof HTMLCanvasElement)||p.sheet===raw.sheet||p.sheet!==sample().sheet)throw Error(cls+' '+gender+' '+state);
          n++;
        }
        app.draw();
        if(g.rendererName!=='WebGL'||templeRenderer().gl.getError()!==0)throw Error('WebGL error');
        ch.equipped={};
        if(paintedFrame(cls,'idle',0,false,{x:1,y:1},null,actor).sheet!==raw.sheet)throw Error('failed to remove armor');
      }
      return n;
    });
    assert.deepEqual(errors,[]);
    assert.equal(count,320);
    console.log(count,'equipped pose checks passed across four classes, both genders and eight directions.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
