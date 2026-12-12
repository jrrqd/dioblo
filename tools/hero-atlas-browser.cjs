// Exercise real decoders and 2D/WebGL texture sources at a phone viewport.
// BASE_URL=http://127.0.0.1:19364/ node tools/hero-atlas-browser.cjs
// REPORT_SWAP=1 adds a first-paint timing sample against decoded <img> tags.
// It measures Canvas draw/readback and JS time in texImage2D, not game FPS.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:2,isMobile:true,hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(new URL('?shot=1&scene=title&frames=1',process.env.BASE_URL||'http://127.0.0.1:19364/').href);
    await page.locator('#shot-report').waitFor({state:'attached'});
    const {stats,swap}=await page.evaluate(async measure=>{
      const {heroFrame,warmHero}=await import('./src/hero-motion.js');
      const {proveHeroRendering}=await import('./tools/hero-render-browser.mjs');
      const checks=await proveHeroRendering();
      const stats=[false,true].map(remote=>({remote,pixels:0,coverage:Infinity,frames:0}));
      const swap=[];
      async function firstUse(pose,reverse){
        const {templeRenderer}=await import('./src/temple-renderer.js');
        const gl=templeRenderer().gl;
        const img=new Image();
        img.src='./assets/painted/heroes-cinematic/'+pose.key.split(':')[0]+'.webp';
        await img.decode();
        const pair=[img,pose.sheet];
        if(reverse)pair.reverse();
        for(const source of pair){
          const ctx=document.createElement('canvas').getContext('2d');
          const {sourceX:x,sourceY:y,sw,sh,dw,dh}=pose;
          const t=performance.now();
          ctx.drawImage(source,x,y,sw,sh,0,0,dw*3,dh*3);
          ctx.getImageData(0,0,1,1);
          const paint=performance.now()-t;
          const texture=gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D,texture);
          const start=performance.now();
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
          swap.push({source:source===img?'img':'bitmap',paint,upload:performance.now()-start});
          gl.deleteTexture(texture);
          check(gl.getError()===gl.NO_ERROR,pose.key+' first upload');
        }
      }
      function check(ok,label){if(!ok)throw Error(label);}
      for(const {cls,gender} of checks){
        await warmHero(cls,gender);
        const stamp=cls+' '+gender;
        const state=cls==='dukun'?'cast':'attack';
        const prefix=cls==='dukun'?'cast-':'battle-';
        for(const action of ['idle','dash']){
          const pose=heroFrame(cls,action,0,{x:1,y:0},{char:{gender}});
          check(pose.sheet instanceof ImageBitmap,stamp+' missing decoded atlas');
          if(measure)await firstUse(pose,action==='dash');
        }
        for(const s of stats){
          const actor={char:{gender},poseSteady:true,remoteHero:s.remote};
          const face={x:1,y:0};
          const get=()=>heroFrame(cls,state,0,face,actor);
          const start=performance.now();
          while(!get()?.key.startsWith(prefix)){
            check(performance.now()-start<10000,stamp+' remote load');
            await new Promise(done=>setTimeout(done,15));
          }
          const {sheet}=get(),{width,height}=sheet;
          check(width*height<=(s.remote?400:1080)**2,stamp+' exceeded atlas budget');
          const pixels=sheet.getContext('2d').getImageData(0,0,width,height).data;
          s.pixels+=width*height;
          for(let row=0;row<5;row++){
            const angle=row*Math.PI/4;
            face.x=Math.cos(angle)+Math.sin(angle)*.5;
            face.y=Math.cos(angle)-Math.sin(angle)*.5;
            let end=0;
            for(let col=0;col<5;col++){
              actor.animT=col*4;
              const pose=get();
              const {sourceX:x,sourceY:y,sw,sh,pivot,pivotX,dw,dh}=pose;
              check(pose.index===row*5+col && pose.sheet===sheet,stamp+' pose lookup');
              check(x>=end && y>=0 && x+sw<=width && y+sh<=height,pose.key+' overlap');
              end=x+sw;
              check(Math.abs(dw/sw-dh/sh)<1e-7,pose.key+' aspect');
              const foot=y+sh*pivot;
              check(Math.abs(foot-Math.round(foot))<1e-6 && pivot===.85,pose.key+' planted foot');
              check(Math.abs(pivotX*sw-Math.round(pivotX*sw))<1e-6,pose.key+' hip');
              for(let j=Math.ceil(y);j<Math.floor(y+sh);j++){
                const at=(j*width+x)*4+3;
                check(!pixels[at] && !pixels[at+(sw-1)*4],pose.key+' clipped limb');
              }
              s.coverage=Math.min(s.coverage,sh*2/3);
              s.frames++;
            }
          }
        }
      }
      // Reject the accelerated decode API as on an older browser. A fresh
      // module cache forces the same appearance through the fallback.
      window.createImageBitmap=()=>Promise.reject(new Error('unsupported'));
      const fallback=await import('./src/hero-motion.js?fallback-test');
      check((await fallback.warmHero('satria','male')).every(Boolean),'fallback loading');
      check(fallback.heroFrame('satria','idle',0,{x:1,y:0},{}).sheet instanceof HTMLImageElement,'image fallback');
      return {stats,swap};
    },!!process.env.REPORT_SWAP);
    assert.deepEqual(errors,[]);
    for(const s of stats){
      assert.equal(s.frames,200);
      assert.ok(s.coverage>(s.remote?53.33:144));
    }
    console.table(stats);
    if(swap.length){
      function median(source,key){
        const values=swap.filter(s=>s.source===source).map(s=>s[key]).sort((a,b)=>a-b);
        const i=values.length/2;
        return +((values[i-1]+values[i])/2).toFixed(2);
      }
      console.table(['img','bitmap'].map(source=>({
        source,medianPaintReadMs:median(source,'paint'),medianUploadMs:median(source,'upload'),
      })));
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
