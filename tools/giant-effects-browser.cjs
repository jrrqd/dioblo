// Verify every rank III spirit and giant cue without starting an expedition.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:8931/';
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({viewport:{width:1000,height:360}});
    const url=new URL('giant-effects-test.html',base).href;
    await page.route(url,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body style="background:#101014;margin:0"><canvas width="1000" height="360"></canvas>'}));
    await page.goto(url);
    const report=await page.evaluate(async()=>{
      const {Audio}=await import('./src/audio.js');
      const {renderInstrument}=await import('./src/audio/ensemble.js');
      const {arrange}=await import('./src/audio/score.js');
      const {showMastery,drawMastery}=await import('./src/skill-tree-vfx.js');
      const {TREE}=await import('./src/skill-tree.js');
      const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
      const sprites=[],effects=[];
      const draw=ctx.drawImage.bind(ctx);
      ctx.drawImage=(img,x,y,...args)=>{
        if(img.src.includes('mastery-spirits'))sprites.push([x,y]);
        draw(img,x,y,...args);
      };
      const game={combatVfx:{emit:(kind,x,y,e)=>effects.push(e)}};
      for(const cls of Object.keys(TREE)){
        showMastery(game,{x:0,y:0,cls,strike:3,vow:3,targets:[{x:1,y:0}]},false);
      }
      const image=new Image();
      image.src=new URL('assets/painted/mastery-spirits.webp',location.href);
      await image.decode();
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      for(let i=0;i<effects.length;i++){
        const x=125+Math.floor(i/2)*250;
        const cam={zoom:3,project:(u,v,p)=>Object.assign(p,{x:x+u*90,y:260+v})};
        ctx.save();ctx.globalCompositeOperation='screen';ctx.lineCap='round';
        drawMastery(ctx,cam,effects[i],{x,y:260},.38,.72,false,false);
        ctx.restore();
      }
      const cues={};
      for(const id of ['giantRoar','giantWind','giantLift','giantRoll','giantImpact']){
        const a=new Audio();
        a.manualTime=0;
        a.connectGraph(new OfflineAudioContext(2,48000,24000));
        for(const name of ['choir','bamboo','gong','bedug'])a.install(name,renderInstrument(name));
        a.muted=true;a.play(id);
        if(a.voices.size)throw Error('muted cue played');
        a.muted=false;a.play(id);
        const voices=a.voices.size;
        a.play(id);
        if(voices!==a.voices.size)throw Error('duplicate '+id);
        const clip=await a.ctx.startRendering(),samples=clip.getChannelData(0);
        let peak=0,power=0;
        for(const v of samples){peak=Math.max(peak,Math.abs(v));power+=v*v;}
        cues[id]={peak,voices,rms:Math.sqrt(power/samples.length)};
      }
      const score=[];
      for(let phase=1;phase<=2;phase++){
        let strikes=0,duration=0;
        for(let i=0;i<64;i++)duration+=arrange('dungeon',i,1,(name,rate,volume)=>{
          if(!(rate>0 && volume>0))throw Error(name+' invalid note');
          strikes++;
        },'','kumbookarno',phase);
        score.push({strikes,duration});
      }
      return {sprites,cues,score};
    });
    if(process.env.QA_OUT)await page.screenshot({path:process.env.QA_OUT+'/spirits.png'});
    assert.equal(report.sprites.length,4);
    assert.equal(new Set(report.sprites.map(String)).size,4);
    for(const [id,cue] of Object.entries(report.cues)){
      assert.ok(cue.voices<=6 && cue.rms>.001 && cue.peak<.95,id+' '+JSON.stringify(cue));
    }
    assert.ok(report.score[1].duration<report.score[0].duration && report.score[1].strikes>report.score[0].strikes);
    console.log('Four unique rank III spirits, five mixed boss cues and two phase scores passed.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
