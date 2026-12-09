// Measure a fixed eight-hero room through the real browser transport.
// Run with BASE_URL pointing at a local static game server and Playwright available.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const http=require('node:http');
const {gzipSync}=require('node:zlib');
const base=new URL(process.env.BASE_URL||'http://127.0.0.1:8081/');
if(!['127.0.0.1','localhost'].includes(base.hostname))throw Error('Use an isolated local frontend');
const active=process.env.PARTY_ACTIVE==='1';
const latency=Number(process.env.RTT_MS||0);
const root=process.env.BENCH_ROOT||path.join(__dirname,'..');
const source=file=>import(pathToFileURL(path.join(root,file)).href);
(async()=>{
  const {createService}=await source('server/main.mjs');
  const {roomWorld,createPlayer,applyInput}=await source('server/world.mjs');
  const realm=createService();
  const room=roomWorld('nusantara',735);
  realm.rooms.set(room.id,room);
  for(let i=0;i<7;i++)createPlayer(room,{cls:['pesilat','dukun','pemburu','satria'][i%4],gender:'male',name:'Peer '+i},Date.now());
  const peers=room.players.slice();
  let cycle=0;
  for(const p of peers)p.hp=p.maxHp=10000;
  const heartbeat=setInterval(()=>{
    cycle++;
    for(const [i,p] of peers.entries()){
      const now=Date.now();p.lastSeen=now;
      if(active){
        const direction=Math.floor((cycle+i)/12)%4*Math.PI/2;
        applyInput(p,{seq:cycle,dx:Math.cos(direction),dy:Math.sin(direction),
          aimX:1,aimY:0,attack:cycle%3===0},now);
      }
    }
  },120);
  // Same-origin loopback proxy measures the browser's actual request cadence.
  // API responses bypass static proxying and carry no HTTP content compression.
  const handle=realm.server.listeners('request')[0];
  realm.server.removeListener('request',handle);
  let measuring=false,requests=0,bytes=0;
  const samples=[];
  realm.server.on('request',(req,res)=>{
    if(req.url.startsWith('/api/multi/')){
      if(measuring){
        requests++;
        const end=res.end;res.end=function(body,...args){
          if(body){bytes+=Buffer.byteLength(body);samples.push(body);}
          return end.call(this,body,...args);
        };
      }
      return handle(req,res);
    }
    const target=http.get(new URL(req.url,base),upstream=>{res.writeHead(upstream.statusCode,upstream.headers);upstream.pipe(res);});
    target.on('error',()=>res.writeHead(502).end());
  });
  await new Promise(done=>realm.server.listen(0,'127.0.0.1',done));
  let browser;
  try{
    browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
    const page=await browser.newPage({viewport:{width:900,height:450}});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>localStorage.setItem('dioblo.online.hero.v1',
      JSON.stringify({cls:'pemburu',gender:'female',name:'Observer',room:'nusantara'})));
    await page.goto('http://127.0.0.1:'+realm.server.address().port+'/?mode=online');
    await page.locator('.online-primary').click();
    await page.locator('.online-party-vitals').waitFor();
    await page.evaluate(async()=>{window.gameApp=(await import('./src/main.js')).app;});
    await page.waitForFunction(()=>gameApp.scene.snapshot.players.length===8 && gameApp.scene.rendererName);
    await page.waitForTimeout(2000);
    if(latency){
      const cdp=await page.context().newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions',{offline:false,latency,downloadThroughput:-1,uploadThroughput:-1});
    }
    const start=performance.now();measuring=true;
    const report=await page.evaluate(async()=>{
      const g=gameApp.scene,first=g.lastTick;
      const frames=[],ticks=new Set();let last=performance.now();
      await new Promise(done=>{
        const stop=last+10000;
        function frame(t){
          ticks.add(g.lastTick);
          if(t>last)frames.push(t-last);
          last=t;
          if(t>=stop)done();else requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
      });
      frames.sort((a,b)=>a-b);
      return {snapshotUpdates:ticks.size,renderer:g.rendererName,players:g.snapshot.players.length,observedTicks:g.lastTick-first,
        frameP95ms:+frames[Math.floor(.95*frames.length)].toFixed(1)};
    });
    measuring=false;
    const seconds=(performance.now()-start)/1000;
    assert.ok(report.observedTicks>80,'browser should continue to receive authoritative ticks');
    assert.equal(report.players,8);
    assert.deepEqual(errors,[]);
    // Compare response bodies with RADR's gzip settings outside the timed run.
    const bodyKiB=threshold=>+(samples.reduce((total,body)=>{
      const length=Buffer.byteLength(body);
      return total+(length>=threshold?gzipSync(body,{level:2}).length:length);
    },0)/1024/seconds).toFixed(1);
    console.log(JSON.stringify({active,latency,...report,
      gzip4096KiBPerSecond:bodyKiB(4096),gzip1024KiBPerSecond:bodyKiB(1024),requestsPerSecond:+(requests/seconds).toFixed(1),
      responseKiBPerSecond:+(bytes/1024/seconds).toFixed(1)}));
    await page.locator('.online-exit').click();
  }finally{await browser?.close();clearInterval(heartbeat);await realm.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
