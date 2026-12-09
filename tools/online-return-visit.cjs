// Two ordinary navigations in the same browser profile, with HTTP cache enabled.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:8081/';
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage();
    const cdp=await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    let resources=new Map(),httpReplies=new Set();
    cdp.on('Network.requestWillBeSent',e=>resources.set(e.requestId,new URL(e.request.url).pathname));
    cdp.on('Network.responseReceivedExtraInfo',e=>httpReplies.add(e.requestId));
    for(const visit of ['first','return']){
      resources=new Map();httpReplies=new Set();
      await page.goto(new URL('?mode=online',base).href,{waitUntil:'commit'});
      await page.locator('.online-primary').waitFor();
      const lobbyMs=Math.round(await page.evaluate(()=>performance.now()));
      // Count all modules required to construct the gate, identified by the
      // published import map. Lazy world modules first load after joining.
      const entries=await page.evaluate(()=>Object.values(JSON.parse(document.querySelector('script[type=importmap]').textContent).imports)
        .map(u=>new URL(u,location.href).pathname));
      const mapped=new Set(entries);
      const modules=[...resources].filter(([,path])=>mapped.has(path));
      const roundTrips=modules.filter(([id])=>httpReplies.has(id)).length;
      assert.ok(modules.length>0);
      console.log(JSON.stringify({visit,modules:modules.length,moduleHTTPResponses:roundTrips,lobbyMs}));
      if(visit==='return'&&process.env.EXPECT_IMMUTABLE==='1')assert.equal(roundTrips,0);
      await page.goto('about:blank');
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
