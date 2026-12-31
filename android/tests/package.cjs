// Smoke-test the APK's actual ZIP payload under the Android origin. The browser
// must load every dependency from the APK or verified media pack and never request a server.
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
  "style-src 'self' 'unsafe-inline'; media-src 'self'; connect-src 'none'";

(async()=>{
  const temp=mkdtempSync(join(tmpdir(),'dioblo-apk-'));
  let browser;
  try{
    execFileSync('python3',['-c',`import sys,zipfile,json,hashlib,pathlib
def sha(data): return hashlib.sha256(data).hexdigest()
with zipfile.ZipFile(sys.argv[1]) as archive:
    for entry in archive.namelist():
        if entry.startswith('assets/web/'):
            assert not entry.endswith(('.mp3','.webp','.jpg'))
            archive.extract(entry, sys.argv[2])
    spec=json.loads(archive.read('assets/ota.json'))
    game=json.loads(archive.read('assets/web/release.json'))
    assert game['ota']==spec['sha256']
    pack=pathlib.Path(sys.argv[1]).parent/'ota'/(game['ota']+'.zip')
    assert pack.stat().st_size==spec['bytes'] and sha(pack.read_bytes())==game['ota']
    with zipfile.ZipFile(pack) as media:
        assert sorted(media.namelist())==sorted(spec['files'])
        for entry in media.infolist():
            name=entry.filename
            assert name.startswith('assets/') and '..' not in name and name.endswith(('.mp3','.webp','.jpg'))
            assert entry.compress_type==zipfile.ZIP_STORED
            assert sha(media.read(entry))==spec['files'][name]==game['files'][name]
            media.extract(entry,pathlib.Path(sys.argv[2])/'assets/web')`,apk,temp]);
    const root=join(temp,'assets/web');
    const release=JSON.parse(readFileSync(join(root,'release.json')));
    assert.equal(release.platform,'android');
    browser=await chromium.launch({channel:'chrome',args:[process.env.APK_WEBGL?'--enable-unsafe-swiftshader':'--disable-webgl']});
    const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,
      serviceWorkers:'block',userAgent:'Mozilla/5.0 (Linux; Android 16; wv) AppleWebKit/537.36 Chrome/133.0.0.0 Mobile Safari/537.36'});
    const errors=[];
    assert.equal(release.mode,'single-player');
    assert.ok(!Object.keys(release.files).some(name=>name.startsWith('src/online/') || name.startsWith('src/realm-count.') || name==='about.html'));
    assert.doesNotMatch(readFileSync(join(root,'index.html'),'utf8'),/src\/online\/|realm-count/);
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',msg=>{if(msg.text().includes('Content Security Policy'))errors.push(msg.text());});
    await page.context().route('**/*',route=>{
      const url=route.request().url().split('?')[0], name=url.slice(base.length);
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
    assert.deepEqual(await page.evaluate(()=>qa.scene.buttons.map(b=>b.id)),
      ['mulai','kelas','trial','pengaturan','intro','kredit','gema']);
    assert(await page.evaluate(()=>{
      const b=qa.scene.buttons[0];
      qa.scene.activate({id:'online'});qa.go('onlineLobby');qa.goNow('online');
      return b.x+b.w/2===240 && !qa.pending && qa.sceneName==='title';
    }));
    if(process.env.QA_OUT)await page.screenshot({path:join(process.env.QA_OUT,'android-title.png')});
    await page.evaluate(()=>qa.scene.activate({id:'gema'}));
    await page.waitForFunction(()=>qa.interface.archive?.ids.includes('kumbookarno'));
    await page.evaluate(()=>qa.interface.archive.select('kumbookarno'));
    assert.match(await page.locator('.primbon-story').innerText(),/\+75%/);
    assert(await page.evaluate(()=>window.diobloBack()));
    await page.waitForFunction(()=>!qa.scene.panel);
    await page.evaluate(()=>qa.scene.activate({id:'mulai'}));
    await scene('classSelect');
    await page.evaluate(()=>qa.scene.beginRun());
    await scene('hub');
    assert(await page.evaluate(()=>{
      qa.input.down.add('left');
      window.diobloBackground();
      return !qa.input.down.size && !!qa.character && !qa.fatal;
    }));
    await page.evaluate(async()=>{
      const {plainItem}=await import('./src/plain-item.js');
      const ch=qa.character;
      if(ch.cls!=='satria')throw Error('Expected the starting Satria');
      ch.equipped.weapon=plainItem('keris_gelap');
      ch.equipped.offhand=plainItem('tameng');
      qa.draw();
    });
    await page.evaluate(()=>{qa.character.level=5;qa.go('game',{seed:2,depth:4});});
    await scene('game');
    await page.waitForFunction(()=>!qa.fade && !qa.pending);
    const cadence=await page.evaluate(()=>{
      const g=qa.scene, start=qa.frameCount, initial=qa.last;
      const draw=g.draw, poses=[], tick=g.update;
      const x=g.player.x;
      try {
        g.draw=function(ctx){poses.push(this.player.x);draw.call(this,ctx);};
        g.update=function(){this.player.x+=.01;this.floorT+=1/60;};
        qa.acc=0;
        for(let i=1;i<=24;i++){
          const t=initial+i*1000/120;
          qa.pacing.begin(qa,t-qa.last);
          qa.advance(t);
        }
        return {steps:qa.frameCount-start,distinct:new Set(poses.slice(-12)).size,
          distance:g.player.x-x,renderer:g.rendererName,fatal:!!qa.fatal};
      } finally {
        g.draw=draw;g.update=tick;g.player.x=x;
        qa.last=performance.now();qa.pacing.reset();
      }
    });
    console.log('Synthetic 120 Hz packaged scene',cadence);
    assert.equal(cadence.steps,12);
    assert.equal(cadence.distinct,12);
    assert.equal(cadence.fatal,false);
    assert(Math.abs(cadence.distance-.12)<1e-8);
    assert.equal(cadence.renderer,process.env.APK_WEBGL?'WebGL':'Canvas');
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
      const boss=g.giantStage.actor;
      const {kumBonus}=await import('./src/kumbookarno.js');
      for(let i=1;i<=3;i++){
        boss.damage(1e6);
        if(boss.dead || boss.hp!==boss.maxHp*.75 || kumBonus(boss.healsUsed)!==25*i)return false;
      }
      window.diobloBackground();
      const {load}=await import('./src/save.js');
      const hero=load().character;
      return giantPose(g.giantStage.actor,g.floorT)?.sheet.naturalWidth>0 &&
        hero.mastery===1 && hero.kumLock?.healsUsed===3 && hero.kumLock.seed===2 && hero.kumLock.depth===4 && !qa.fatal;
    }));
    await page.goto(base+'index.html?mode=online&scene=onlineLobby');
    await page.evaluate(async()=>{window.qa=(await import('./src/main.js')).app;});
    await scene('title');
    assert(await page.evaluate(()=>qa.scene.buttons.every(b=>b.id!=='online')));
    await page.evaluate(()=>qa.scene.activate({id:'mulai'}));
    await scene('game');
    await page.waitForFunction(()=>qa.scene.giantStage?.actor.healsUsed===3);
    assert.deepEqual(errors,[]);
    console.log('APK',release.commit,'passed isolated boot, narration, single-player menu, Bestiary, blocked online entry, Back, hero selection, input reset, tree purchase, boss sprites and sealed checkpoint reload after three heals.');
  }finally{
    await browser?.close();
    rmSync(temp,{recursive:true,force:true});
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
