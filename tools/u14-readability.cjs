// Measure foreground ink against the actual pixels under each text run,
// before antialiasing. Verify input against the projected marker positions.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:568,height:320},hasTouch:true,isMobile:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const old=execFileSync('git',['show','8e78651:src/floor-chart.js']);
  await p.route('**/src/u14-base.js',r=>r.fulfill({body:old,contentType:'text/javascript'}));
  await p.goto(new URL('?shot=1&scene=game&class=pemburu&seed=303&depth=3&frames=2',process.env.BASE_URL).href);
  await p.locator('#shot-report').waitFor({state:'attached'});
  await p.evaluate(async()=>{
    window.appQA=(await import('./src/main.js')).app;
    window.chart=await import('./src/floor-chart.js');
    window.prev=await import('./src/u14-base.js');
    window.art=(await import('./src/scenes/menu-art.js')).painting;
  });
  await p.waitForFunction(()=>art('ui/floor-chart.webp'));
  const report=await p.evaluate(async()=>{
    const {setLanguage}=await import('./src/i18n.js');
    const {setFontScale}=await import('./src/ui.js');
    const c=document.createElement('canvas');
    c.width=960;c.height=540;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.scale(2,2);
    const light=rgb=>{
      const [r,g,b]=rgb.map(v=>v<=10?v/3294.6:((v/255+.055)/1.055)**2.4);
      return .2126*r+.7152*g+.0722*b;
    };
    const rgb=hex=>hex.slice(1).match(/../g).map(n=>parseInt(n,16));
    const ratio=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    const fill=ctx.fillText.bind(ctx),stroke=ctx.strokeRect.bind(ctx);
    const report={text:Infinity,edge:Infinity,runs:0,views:0};
    const baseline={text:Infinity,edge:Infinity,runs:0};
    let stats=report;
    ctx.fillText=function(value,x,y,w){
      const m=ctx.measureText(value),width=Math.min(w,m.width);
      const a=m.actualBoundingBoxAscent,d=m.actualBoundingBoxDescent;
      const pixels=ctx.getImageData(Math.floor((x-width/2)*2),Math.floor((y-a)*2),Math.ceil(width*2),Math.ceil(2*(a+d))).data;
      const fg=rgb(ctx.fillStyle),a0=ctx.globalAlpha;
      for(let i=0;i<pixels.length;i+=4){
        const bg=[pixels[i],pixels[i+1],pixels[i+2]];
        const score=ratio(light(fg.map((v,j)=>a0*v+(1-a0)*bg[j])),light(bg));
        if(score<stats.text){stats.text=score;stats.worst=value;}
      }
      stats.runs++;
      fill(value,x,y,w);
    };
    ctx.strokeRect=function(x,y,w,h){
      if(y===206 || y===210){
        const bg=Array.from(ctx.getImageData(2*x+10,2*y+10,1,1).data);
        const edge=rgb(ctx.strokeStyle).map((v,j)=>ctx.globalAlpha*v+(1-ctx.globalAlpha)*bg[j]);
        stats.edge=Math.min(stats.edge,ratio(light(edge),light(bg)));
      }
      stroke(x,y,w,h);
    };
    for(const [depth,seed] of [[8,735],[3,303]]){
      appQA.goNow('game',{depth,seed});
      const g=appQA.scene;
      g.showMap=true;
      if(depth===8)g.tirtaSpent=true;
      const oldGame=Object.create(g);
      for(const lang of ['id','en'])for(const size of [1,1.15,1.3]){
        setLanguage(lang);setFontScale(size);
        for(const kind of ['stairs','spring','treasure','hunt']){
          if(!chart.selectRoute(g,kind))continue;
          stats=baseline;
          oldGame.routeStop=g.routeStop;
          prev.drawFloorChart(ctx,oldGame);
          stats=report;
          chart.drawFloorChart(ctx,g);
          report.views++;
        }
      }
    }
    report.baseline=baseline;
    stats={text:Infinity,edge:Infinity,runs:0};
    setLanguage('id');setFontScale(1);
    const g=appQA.scene;
    g.pickups=[];g.hunt=null;g.tirtaSpent=true;
    chart.drawFloorChart(ctx,g);
    g.session={};g.allies=Array.from({length:7},(_,i)=>({x:g.player.x,y:g.player.y,hp:2,maxHp:10,name:'Ally '+i}));
    chart.drawFloorChart(ctx,g);
    const basis=g.chartBasis;
    const pins=basis.pins.slice(0,basis.count).filter(m=>m.kind==='party');
    for(const m of pins){
      chart.updateChart(g,{clicked:true,mouse:{x:m.x,y:m.y}});
      if(g.routeStop?.target!==m.target)throw Error('Wrong ally selected');
    }
    report.cluster=pins.length;
    return report;
  });
  console.log(report);
  assert.ok(report.text>=4.5 && report.edge>=3);
  assert.equal(report.cluster,7);
  await p.evaluate(()=>{
    appQA.goNow('game',{depth:8,seed:735});
    appQA.scene.showMap=true;appQA.scene.tirtaSpent=true;appQA.draw();
  });
  const box=await p.locator('#screen').boundingBox();
  assert.ok(38*box.height/270>=44);
  const hit=async(kind,touch)=>{
    const pos=await p.evaluate(k=>{const m=appQA.scene.chartBasis.pins.find(v=>v.kind===k);return [m.x,m.y]},kind);
    const x=box.x+pos[0]*box.width/480,y=box.y+pos[1]*box.height/270;
    if(touch)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
    return p.evaluate(()=>{appQA.step();appQA.draw();return appQA.scene.routeStop?.kind||'stairs'});
  };
  assert.equal(await hit('hunt',true),'hunt');
  assert.equal(await hit('spring',true),'hunt');
  assert.equal(await hit('treasure',false),'treasure');
  const results=await p.evaluate(()=>{
    const pad={index:0,mapping:'standard',connected:true,axes:[0,0,0,0],buttons:[]};
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});
    const g=appQA.scene,result=[];
    g.showMap=false;appQA.draw();
    for(const i of [15,14,15,15]){
      pad.buttons[i]={pressed:true};appQA.step();appQA.draw();
      pad.buttons=[];appQA.step();appQA.draw();
      result.push(g.routeStop?.kind||'stairs');
    }
    return result;
  });
  assert.deepEqual(results,['treasure','stairs','treasure','hunt']);
  if(process.argv.includes('--perf')){
    const times=await p.evaluate(async()=>{
      const g=appQA.scene,original=g.drawBigMap,base=Object.create(g);
      base.chartFloor=null;
      const samples={before:[],after:[]};
      for(const key of ['before','after','after','before','before','after']){
        g.drawBigMap=key==='before'?ctx=>prev.drawFloorChart(ctx,base):original;
        for(let batch=0;batch<15;batch++){
          const start=performance.now();
          for(let i=0;i<5;i++){appQA.step();appQA.draw()}
          if(batch>2)samples[key].push((performance.now()-start)/5);
          await new Promise(done=>requestAnimationFrame(done));
        }
      }
      return Object.fromEntries(Object.entries(samples).map(([key,t])=>{
        t.sort((a,b)=>a-b);
        return [key,{samples:t.length,p50:t[17],p95:t[34]}];
      }));
    });
    console.log('Map open, step + draw submission (ms)',times);
  }
  assert.deepEqual(errors,[]);
  console.log('Touch and mouse pin selection, locked Tirta, D-pad cycling passed.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
