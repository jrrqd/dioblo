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
      let n=0,gearChecks=0;
      const {BASE_ITEMS,canEquip}=await import('./src/items.js');
      const {drawPainted}=await import('./src/painted.js');
      const tile=document.createElement('canvas');
      tile.width=tile.height=144;
      const pen=tile.getContext('2d',{willReadFrequently:true});
      function pixels(actor,state,d){
        const face={x:Math.cos(d*Math.PI/4),y:Math.sin(d*Math.PI/4)};
        pen.setTransform(1,0,0,1,0,0);pen.clearRect(0,0,144,144);
        pen.setTransform(2,0,0,2,72,107);
        drawPainted(pen,actor.char.cls,state,1,0,0,false,face,null,actor);
        const data=pen.getImageData(0,0,144,144).data;
        let h=0;
        for(const v of data)h=(Math.imul(h,31)+v)|0;
        return h;
      }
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
        actor.animT=9;
        const samples=['idle','walk','attack','cast'].flatMap(action=>Array.from({length:8},(_,d)=>[action,d]));
        const base=samples.map(args=>pixels(actor,...args));
        for(const item of Object.values(BASE_ITEMS)){
          if(!['weapon','offhand'].includes(item.slot))continue;
          const eq=plainItem(item.id);
          if(!canEquip(ch,eq))continue;
          ch.equipped[item.slot]=eq;
          samples.forEach((args,i)=>{
            if(pixels(actor,...args)===base[i])throw Error([cls,gender,item.id,...args,'invisible'].join(' '));
            gearChecks++;
          });
          ch.equipped[item.slot]=null;
        }
        if(cls==='satria'){
          const {newTrial}=await import('./src/trial.js');
          const relics=newTrial({cls,gender,name:'QA'}).hero.equipped;
          for(const slot of ['weapon','offhand']){
            ch.equipped[slot]=relics[slot];
            samples.forEach((args,i)=>{
              if(pixels(actor,...args)===base[i])throw Error([cls,gender,slot,...args,'invisible relic'].join(' '));
              gearChecks++;
            });
            ch.equipped[slot]=null;
          }
        }
        if(cls!=='pesilat'){
          ch.equipped.weapon=plainItem(({satria:'keris',pemburu:'panah',dukun:'tongkat'})[cls]);
          ch.equipped.offhand=plainItem('tameng');
        }
        app.draw();
        if(g.rendererName!=='WebGL'||templeRenderer().gl.getError()!==0)throw Error('WebGL error');
        ch.equipped={};
        if(paintedFrame(cls,'idle',0,false,{x:1,y:1},null,actor).sheet!==raw.sheet)throw Error('failed to remove armor');
      }
      return {n,gearChecks};
    });
    assert.deepEqual(errors,[]);
    assert.equal(count.n,320);
    assert.equal(count.gearChecks,1152);
    console.log(count,'equipped pose checks passed across four classes, both genders and eight directions.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
