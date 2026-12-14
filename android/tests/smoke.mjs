// Run only against a foreground debug build on a disposable Android emulator.
// Node 22+ supplies WebSocket and fetch. No browser-automation dependency.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';

const serial=process.argv[2];
assert.match(serial||'',/^emulator-\d+$/,'Pass an emulator serial, e.g. emulator-5554');
const adb=(...args)=>execFileSync('adb',['-s',serial,...args],{encoding:'utf8',timeout:30000}).trim();
const id='xyz.nxtdev.radr.dioblo.debug', home='https://radr.nxtdev.xyz/gameradr/dioblo/';
const pid=adb('shell','pidof',id);
assert.match(pid,/^\d+$/,'Start the Dioblo debug APK first');
const port=adb('forward','tcp:0','localabstract:webview_devtools_remote_'+pid);
assert.match(port,/^\d+$/);
let socket;
try {
  const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list',{signal:AbortSignal.timeout(12000)})).json();
  const tab=tabs.find(t=>t.url===home+'index.html');
  assert(tab,'The game document must be open');
  const endpoint=new URL(tab.webSocketDebuggerUrl);
  endpoint.host='127.0.0.1:'+port;
  socket=new WebSocket(endpoint);
  await once(socket,'open',{signal:AbortSignal.timeout(12000)});
  let call=0;
  const evaluate=async expression=>{
    const number=++call;
    const response=new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error('WebView did not respond')),30000);
      socket.onmessage=e=>{
        const msg=JSON.parse(e.data);
        if(msg.id!==number)return;
        clearTimeout(timer);
        const error=msg.error || msg.result?.exceptionDetails;
        if(error)reject(Error(JSON.stringify(error)));
        else resolve(msg.result.result.value);
      };
    });
    socket.send(JSON.stringify({id:number,method:'Runtime.evaluate',
      params:{expression,returnByValue:true,awaitPromise:true}}));
    return response;
  };
  const state=await evaluate(`(async()=>{
    const app=(await import(new URL('./src/main.js',location.href).href)).app;
    return {scene:app.sceneName, frame:app.frameCount, errors:app.fatal||null,
      intro:app.scene?.phase, voice:app.scene?.voiceReady, visible:!document.hidden,
      landscape:innerWidth>innerHeight, host:typeof window.diobloBack, secure:isSecureContext,
      api:typeof AbortSignal.any, webview:navigator.userAgent};
  })()`);
  console.log(state);
  assert.equal(state.errors,null);
  assert(state.landscape && state.secure && state.visible && state.frame>0);
  assert.equal(state.host,'function');
  assert.equal(state.api,'function');
  if(state.scene==='intro'){
    assert.equal(state.intro,'ready','Wait for narration and artwork on a fresh install.');
    assert.equal(state.voice,true);
  }
  const presence=await evaluate(`fetch('./api/multi/presence',{signal:AbortSignal.timeout(8000)})
    .then(r=>r.json()).then(body=>body.online).catch(()=>'unavailable')`);
  console.log('Online presence',presence);
  if(process.argv.includes('--online'))assert(Number.isSafeInteger(presence) && presence>=0);
  if(process.argv.includes('--offline'))assert.equal(presence,'unavailable');
  adb('shell','input','keyevent','KEYCODE_HOME');
  await delay(1500);
  assert(await evaluate('document.hidden'),'Activity background must pause the WebView');
  adb('shell','am','start','-W','-n',id+'/xyz.nxtdev.radr.dioblo.GameActivity');
  await delay(1500);
  assert(await evaluate('!document.hidden'),'The same WebView must resume');
  console.log('Android WebView launch, orientation and lifecycle passed.');
} finally {
  socket?.close();
  adb('forward','--remove','tcp:'+port);
}
