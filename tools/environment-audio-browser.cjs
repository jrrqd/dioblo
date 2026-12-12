// Render through the same effects bus, limiter and hall as a live game.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:8931/';

(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage();
    const url=new URL('audio-test.html',base).href;
    await page.route(url,r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}));
    await page.goto(url);
    const output=await page.evaluate(async()=>{
      const {Audio}=await import('./src/audio.js');
      const sampleRate=24000;
      function setup(){
        const a=new Audio();
        let seed=13;
        a.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
        a.manualTime=0;
        a.connectGraph(new OfflineAudioContext(2,sampleRate*3,sampleRate));
        return a;
      }
      async function render(name,type,volume=1,remaining=2){
        const a=setup();
        a.play(name,{type,pan:.55,volume,remaining});
        const voices=a.voices.size,ends=Math.max(...Array.from(a.voices,v=>v.endsAt));
        a.play(name,{type});
        if(a.voices.size!==voices)throw Error('duplicate '+name);
        const clip=await a.ctx.startRendering();
        const left=clip.getChannelData(0),right=clip.getChannelData(1);
        let peak=0,l=0,r=0;
        for(let i=0;i<left.length;i++){
          peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
          l+=left[i]**2;r+=right[i]**2;
        }
        return {name,type,voices,ends,peak,l,r};
      }
      const sounds=[];
      for(const type of ['fire','storm','spores']){
        sounds.push(await render('ventWarning',type),await render('ventImpact',type));
      }
      for(const type of ['wood','ceramic','stone'])sounds.push(await render('break',type));
      const a=setup(),play=()=>a.play('ventImpact',{type:'fire'});
      a.setMuted(true);play();a.setMuted(false);
      a.setPaused(true);play();a.setPaused(false);
      a.orientationPaused=true;play();a.orientationPaused=false;
      a.setMix('effects',0);play();a.setMix('effects',1);
      if(a.voices.size)throw Error('muted sound');
      a.play('ventWarning',{type:'storm'});
      a.setPaused(true);
      if([...a.voices].some(v=>v.endsAt>.23))throw Error('stale cues on pause');
      return {sounds,late:await render('ventWarning','storm',1,.4),quiet:await render('break','wood',.25)};
    });
    for(const cue of output.sounds){
      assert(cue.voices>=1 && cue.voices<=5 && cue.ends<2,JSON.stringify(cue));
      assert(cue.peak>.01 && cue.peak<.85 && cue.r>cue.l && Number.isFinite(cue.r),JSON.stringify(cue));
    }
    assert.equal(new Set(output.sounds.map(c=>c.r)).size,9);
    assert(output.late.ends<.4);
    assert(output.quiet.r<output.sounds[6].r*.25);
    console.log('9 distinct hazard and material cues, stereo position, attenuation, late warnings, mute, pause and voice budgets passed.');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
