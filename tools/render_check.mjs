// DIOBLO — Loka Kadhaton · render content check.
//
//   node tools/render_check.mjs
//
// The other harnesses prove the game does not crash. This one proves the game
// actually draws something: it boots every scene in real headless Chrome,
// renders it after a fixed number of simulation frames, and measures how much
// ink landed on the canvas.
//
// It exists because a scene can run perfectly and still be visually empty.
// The credit roll did exactly that: the code ran, no error was raised, and the
// screen was black, because the column started below the bottom edge.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

const CHROME = process.env.CHROME || (process.platform==='darwin'
  ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : 'google-chrome');
const PORT = Number(process.env.PORT || 0);
const FRAMES = Number(process.env.FRAMES || 180);

// A scene has to put a meaningful amount of ink on the canvas, and that ink
// has to be spread over more than one band of the frame.
const SCENES = [
  { scene: 'loading', minLit: 4000, minSpread: 5, frames: 12 },
  { scene: 'title', minLit: 12000, minSpread: 6 },
  { scene: 'classSelect', minLit: 9000, minSpread: 6 },
  { scene: 'hub', minLit: 8000, minSpread: 5, query: 'class=satria' },
  { scene: 'game', minLit: 8000, minSpread: 5, query: 'depth=1&class=satria' },
  { scene: 'credits', minLit: 4000, minSpread: 6 },
];

const deadlineMs = 90000;

async function stop(child) {
  if (!child || child.exitCode!==null || child.signalCode!==null || !child.pid) return;
  const closed = once(child,'close');
  child.kill('SIGTERM');
  const force = setTimeout(()=>child.kill('SIGKILL'),3000);
  try { await closed; } finally { clearTimeout(force); }
}

async function serve() {
  if (!Number.isInteger(PORT) || PORT<0 || PORT>65535) throw Error('Invalid PORT: '+PORT);
  // Port zero lets the OS reserve a socket. The server prints its actual
  // port only after binding, so a previous server cannot pass readiness.
  const args=['-u','-m','http.server',String(PORT),'--bind','127.0.0.1','--directory',root];
  const child=spawn('python3',args,{stdio:['ignore','pipe','pipe']});
  let log='';
  child.stderr.on('data',chunk=>{log=(log+chunk).slice(-1200);});
  try {
    const port=await new Promise((resolve,reject)=>{
      let stdout='';
      const timer=setTimeout(()=>reject(Error('Static server did not bind within 10 seconds')),10000);
      const finish=callback=>value=>{clearTimeout(timer);callback(value);};
      child.on('error',finish(reject));
      child.once('exit',(code,signal)=>{
        const reason=log.trim().split(/\r?\n/).at(-1);
        finish(reject)(Error('Static server on '+(PORT||'an ephemeral port')+' exited ('+(signal||code)+'): '+reason));
      });
      child.stdout.on('data',chunk=>{
        stdout+=chunk;
        const match=stdout.match(/Serving HTTP on .*? port (\d+)/);
        if(match)finish(resolve)(Number(match[1]));
      });
    });
    return {child,base:'http://127.0.0.1:'+port+'/'};
  } catch (err) {await stop(child);throw err;}
}

// Chrome's native DevTools pipe carries null-terminated JSON. It requires
// neither a driver package nor a second listening port.
function connectChrome(profile) {
  const sandboxArgs=process.platform==='linux' && process.getuid?.()===0 ? ['--no-sandbox'] : [];
  const child=spawn(CHROME,[...sandboxArgs,'--headless=new','--remote-debugging-pipe',
    '--enable-unsafe-swiftshader','--hide-scrollbars','--window-size=960,540',
    '--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe','pipe','pipe']});
  const pending=new Map();
  let next=0,buffer='',stderr='',failure;
  child.stderr.on('data',chunk=>{stderr=(stderr+chunk).slice(-1600);});
  function fail(error) {
    failure=error;
    for(const request of pending.values())request.reject(error);
    pending.clear();
  }
  child.once('error',fail);
  child.once('close',(code,signal)=>fail(Error('Chrome exited ('+(signal||code)+'): '+stderr.trim())));
  child.stdio[3].on('error',fail);
  child.stdio[4].setEncoding('utf8').on('data',chunk=>{
    buffer+=chunk;
    let end;
    while((end=buffer.indexOf('\0'))!==-1) {
      const raw=buffer.slice(0,end);buffer=buffer.slice(end+1);
      if(!raw)continue;
      const message=JSON.parse(raw);
      const request=pending.get(message.id);
      if(!request)continue;
      pending.delete(message.id);
      if(message.error)request.reject(Error(message.error.message));
      else request.resolve(message.result);
    }
  });
  function send(method,params={},sessionId) {
    if(failure)return Promise.reject(failure);
    const id=++next;
    return new Promise((resolve,reject)=>{
      // Synchronous simulation can keep the renderer busy while profiling
      // or running CI concurrently. Give evaluation the full render budget.
      const timeout=method==='Runtime.evaluate'?deadlineMs:15000;
      const timer=setTimeout(()=>{pending.delete(id);reject(Error(method+' timed out'));},timeout);
      pending.set(id,{
        resolve:value=>{clearTimeout(timer);resolve(value);},
        reject:error=>{clearTimeout(timer);reject(error);},
      });
      child.stdio[3].write(JSON.stringify({method,params,sessionId,id})+'\0');
    });
  }
  return {child,send};
}

async function render(browser,url) {
  const {targetId}=await browser.send('Target.createTarget',{url:'about:blank'});
  try {
    const {sessionId}=await browser.send('Target.attachToTarget',{targetId,flatten:true});
    const send=(method,params)=>browser.send(method,params,sessionId);
    const navigation=await send('Page.navigate',{url});
    if(navigation.errorText)throw Error(navigation.errorText);
    const until=Date.now()+deadlineMs;
    while(Date.now()<until){
      const {result}=await send('Runtime.evaluate',{expression:`({
        report:document.querySelector('#shot-report')?.textContent,
        fatal:document.querySelector('#fatal')?.textContent
      })`,returnByValue:true});
      if(result.value?.fatal)throw Error(result.value.fatal);
      if(result.value?.report)return JSON.parse(result.value.report);
      await delay(80);
    }
    throw Error('No #shot-report after '+deadlineMs/1000+' seconds');
  } finally {
    if(browser.child.exitCode===null && browser.child.signalCode===null)
      await browser.send('Target.closeTarget',{targetId});
  }
}

async function main() {
  if(!Number.isInteger(FRAMES) || FRAMES<1)throw Error('Invalid FRAMES: '+FRAMES);
  const server=await serve();
  let profile,browser;
  try {
    profile=await mkdtemp(path.join(tmpdir(),'dioblo-render-'));
    browser=connectChrome(profile);
    await browser.send('Browser.getVersion');
    console.log('DIOBLO render content check');
    console.log('  '+FRAMES+' simulation frames per scene, Chrome on '+server.base+'\n');
    let failed=0;
    for(const spec of SCENES) {
      const frames=spec.frames||FRAMES;
      const url=new URL(server.base);
      url.search=new URLSearchParams(spec.query);
      url.searchParams.set('shot','1');
      url.searchParams.set('scene',spec.scene);
      url.searchParams.set('frames',String(frames));
      try {
        const rep=await render(browser,url.href);
        if(rep.fatal)throw Error(rep.fatal);
        if(rep.scene!==spec.scene || rep.frames!==frames)
          throw Error('Unexpected report from '+rep.scene+' after '+rep.frames+' frames');
        if(!(rep.lit>=spec.minLit && rep.spread>=spec.minSpread))
          throw Error('lit='+rep.lit+' (need '+spec.minLit+'), spread='+rep.spread+'/8 (need '+spec.minSpread+'), colours='+rep.colours);
        console.log('  ok '+spec.scene+': lit='+rep.lit+', spread='+rep.spread+'/8, colours='+rep.colours);
      } catch(error) {
        console.error('  FAIL '+spec.scene+': '+error.message);
        failed++;
      }
    }
    if(failed)throw Error(failed+' scene(s) did not render');
    console.log('\nALL SCENES RENDER CONTENT');
  } finally {
    await Promise.all([stop(browser?.child),stop(server.child)]);
    if(profile)await rm(profile,{recursive:true,force:true,maxRetries:3});
  }
}

main().catch(err=>{console.error('FAILED: '+err.message);process.exitCode=1;});
