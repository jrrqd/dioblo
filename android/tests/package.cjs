// Smoke-test the APK's actual ZIP payload under the Android origin. The browser
// consumes packaged bytes only, with a local fixture for multiplayer presence.
const {chromium}=require('playwright');
const {execFileSync}=require('node:child_process');
const {mkdtempSync,rmSync,existsSync,readFileSync}=require('node:fs');
const {join,resolve}=require('node:path');
const {tmpdir}=require('node:os');
const assert=require('node:assert/strict');

const apk=resolve(process.argv[2]||join(__dirname,'../build/dioblo-debug.apk'));
const base='https://radr.nxtdev.xyz/gameradr/dioblo/';
const extensions={js:'application/javascript',webp:'image/webp',jpg:'image/jpeg',mp3:'audio/mpeg',
  html:'text/html',css:'text/css'};
const policy="default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; "+
  "script-src 'unsafe-inline' "+base+"src/; worker-src "+base+"src/; img-src 'self' data: blob:; "+
  "style-src 'self' 'unsafe-inline'; media-src 'self'; connect-src "+base+'api/multi/';

(async()=>{
  const temp=mkdtempSync(join(tmpdir(),'dioblo-apk-'));
  let browser;
  try{
    execFileSync('python3',['-c',`import sys,zipfile
with zipfile.ZipFile(sys.argv[1]) as archive:
    for entry in archive.namelist():
        if entry.startswith('assets/web/'):
            archive.extract(entry, sys.argv[2])`,apk,temp]);
    const root=join(temp,'assets/web');
    const release=JSON.parse(readFileSync(join(root,'release.json')));
    assert.equal(release.platform,'android');
    browser=await chromium.launch({channel:'chrome',args:['--disable-webgl']});
    const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,
      serviceWorkers:'block',userAgent:'Mozilla/5.0 (Linux; Android 16; wv) AppleWebKit/537.36 Chrome/133.0.0.0 Mobile Safari/537.36'});
    const errors=[];
    let presence=0;
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',msg=>{if(msg.text().includes('Content Security Policy'))errors.push(msg.text());});
    await page.context().route('**/*',route=>{
      const url=route.request().url().split('?')[0], name=url.slice(base.length);
      if(url===base+'api/multi/presence'){
        presence++;
        return route.fulfill({json:{online:7}});
      }
      if(!url.startsWith(base) || !Object.hasOwn(release.files,name) || !existsSync(join(root,name))){
        errors.push('Unbundled URL '+url);
        return route.abort();
      }
      const headers=name==='index.html'?{'Content-Security-Policy':policy}:{};
      return route.fulfill({path:join(root,name),contentType:extensions[name.split('.').pop()],headers});
    });
    const scene=name=>page.waitForFunction(n=>window.qa?.sceneName===n && !qa.pending,name);
    await page.goto(base+'index.html');
    await page.evaluate(async()=>{window.qa=(await import('./src/main.js')).app;});
    await scene('intro');
    await page.waitForFunction(()=>qa.scene.phase==='ready');
    assert(await page.evaluate(()=>qa.scene.voiceReady && typeof window.diobloBack==='function'));
    await page.locator('.cinematic-skip').tap();
    await scene('title');
    assert.equal(await page.evaluate(()=>window.diobloBack()),false);
    await page.evaluate(()=>qa.scene.activate({id:'online'}));
    await scene('onlineLobby');
    await page.waitForFunction(()=>document.querySelector('.online-lobby-count')?.textContent.startsWith('7 '));
    assert(presence>0);
    assert(await page.evaluate(()=>window.diobloBack()));
    await scene('title');
    await page.evaluate(()=>qa.scene.activate({id:'mulai'}));
    await scene('classSelect');
    await page.evaluate(()=>qa.scene.beginRun());
    await scene('hub');
    assert(await page.evaluate(()=>{
      qa.input.down.add('left');
      window.diobloBackground();
      return !qa.input.down.size && !!qa.character && !qa.fatal;
    }));
    await page.evaluate(()=>{qa.character.level=5;qa.go('game',{seed:2,depth:4});});
    await scene('game');
    await page.locator('.tree-trigger').tap();
    await page.locator('[data-focus-key="tree-0"]').tap();
    await page.locator('.tree-buy').tap();
    await page.waitForFunction(()=>qa.character.mastery===1);
    await page.evaluate(()=>window.diobloBack());
    await page.waitForFunction(()=>!qa.interface.treeOpen);
    await page.evaluate(()=>{
      const g=qa.scene;
      g.enemies=[];
      g.cam.x=g.player.x=g.kumPlan.cx+.5;g.cam.y=g.player.y=g.kumPlan.cy+.5;
      g.awakenGiant();
      g.update=()=>{};
    });
    await page.waitForFunction(()=>qa.scene.giantStage?.actor.type==='kumbookarno');
    assert(await page.evaluate(async()=>{
      const {giantPose}=await import('./src/kum-art.js');
      const g=qa.scene;
      const files=['kumbookarno','kumbookarno-stride','kumbookarno-impact','kumbookarno-seal','mastery-spirits','rewards/kumbookarno'];
      await Promise.all(files.map(id=>{
        const image=new Image();image.src='./assets/painted/'+id+'.webp';return image.decode();
      }));
      window.diobloBackground();
      const {load}=await import('./src/save.js');
      const hero=load().character;
      return giantPose(g.giantStage.actor,g.floorT)?.sheet.naturalWidth>0 &&
        hero.mastery===1 && hero.kumLock?.seed===2 && hero.kumLock.depth===4 && !qa.fatal;
    }));
    assert.deepEqual(errors,[]);
    console.log('APK',release.commit,'passed isolated boot, narration, presence fixture, Back, hero selection, input reset, tree purchase, boss sprites and sealed checkpoint.');
  }finally{
    await browser?.close();
    rmSync(temp,{recursive:true,force:true});
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
