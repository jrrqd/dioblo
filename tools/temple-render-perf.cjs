// WebGL upload and visual regression probe. Run with a local game server:
// BASE_URL=http://127.0.0.1:19364/ node tools/temple-render-perf.cjs
// Optionally supply RENDER_BASE=/path/to/previous/temple-renderer.js to
// compare the same scene against an older renderer, keeping art fixed.
// MARKS_BASE can supply the old floor-marks.js alongside RENDER_BASE.
// NO_VAO=1 exercises devices without OES_vertex_array_object.
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {chromium}=require('playwright');

async function profile(browser,previous,noVao=false){
  const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  if(previous){
    const body=readFileSync(previous,'utf8');
    await page.route('**/src/temple-renderer.js*',r=>r.fulfill({contentType:'text/javascript',body}));
  }
  if(previous&&process.env.MARKS_BASE){
    const body=readFileSync(process.env.MARKS_BASE,'utf8');
    await page.route('**/src/floor-marks.js*',r=>r.fulfill({contentType:'text/javascript',body}));
  }
  if(noVao)await page.addInitScript(()=>{
    const proto=WebGLRenderingContext.prototype;
    const get=proto.getExtension;
    proto.getExtension=function(id){return id==='OES_vertex_array_object'?null:get.call(this,id);};
  });
  await page.goto(new URL('?shot=1&scene=title&frames=1',process.env.BASE_URL||'http://127.0.0.1:19364/').href);
  await page.locator('#shot-report').waitFor({state:'attached'});
  const result=await page.evaluate(async()=>{
    const {app}=await import('./src/main.js');
    const {makeCharacter}=await import('./src/classes.js');
    const {templeRenderer}=await import('./src/temple-renderer.js');
    const {warmFloor}=await import('./src/monster-motion.js');
    const {Enemy}=await import('./src/entities/enemy.js');
    const {mulberry32}=await import('./src/dungeon.js');
    Math.random=mulberry32(57216);
    app.character=makeCharacter('pesilat','Bench');
    app.goNow('game',{depth:1,seed:10});
    const g=app.scene,p=g.player,r=templeRenderer(),gl=r.gl;
    const settings=app.data.settings;
    settings.lowQuality=false;
    settings.reducedMotion=false;
    g.cam.zoom=1.65;
    app.worldScale=2;
    const origin=p.x;
    await Promise.all([app.assetsLoaded,r.ready,g.heroReady,g.rewardReady,warmFloor(g.enemies)]);
    const render=(time=2)=>r.render(app.ctx,g.floor,g.cam,p,time,g);
    render();
    await r.courtLight.ready;
    const decals=Array.from({length:48},(_,i)=>({
      x:p.x+(i%8-3.5)*.63,y:p.y+(Math.floor(i/8)-2.5)*.67,r:2+(i%4),seed:105*i,
    }));
    const counters={},hashes={},textures={};
    let textureBytes=0,unit=gl.TEXTURE0;
    const oldActive=gl.activeTexture.bind(gl);
    gl.activeTexture=next=>{unit=next;oldActive(next);};
    for(const name of ['texImage2D','texSubImage2D']){
      const old=gl[name].bind(gl);
      gl[name]=(...args)=>{
        const source=args.at(-1);
        if(unit===gl.TEXTURE3 && source instanceof HTMLCanvasElement)textureBytes+=source.width*source.height*4;
        return old(...args);
      };
    }
    let calls=0,stream=0,bytes=0,vertices=0,bindings=0;
    const oldSub=gl.bufferSubData.bind(gl);
    gl.bufferSubData=(target,offset,data)=>{
      calls++;bytes+=data.byteLength;
      return oldSub(target,offset,data);
    };
    const oldData=gl.bufferData.bind(gl),oldDraw=gl.drawArrays.bind(gl),oldPointer=gl.vertexAttribPointer.bind(gl);
    gl.bufferData=(target,data,usage)=>{
      calls++;bytes+=data.byteLength??0;
      if(usage===gl.STREAM_DRAW)stream++;
      return oldData(target,data,usage);
    };
    gl.vertexAttribPointer=(...args)=>{bindings++;return oldPointer(...args);};
    gl.drawArrays=(mode,first,count)=>{vertices+=count;return oldDraw(mode,first,count);};
    function frame(key,time=2){
      calls=stream=bytes=vertices=bindings=textureBytes=0;
      render(time);
      counters[key]={calls,stream,bytes,vertices,bindings};
      if(textureBytes)textures[key]=textureBytes;
      const pixels=new Uint8Array(4*gl.drawingBufferWidth*gl.drawingBufferHeight);
      gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL failure at '+key);
      let hash=0;
      for(let i=0;i<pixels.length;i++)hash=Math.imul(hash^pixels[i],16777619);
      hashes[key]=hash;
    }
    frame('explore');
    g.fx.decals=decals;
    frame('blood');
    frame('settled');
    decals.push({x:p.x+1.25,y:p.y+1.8,r:5,seed:12});
    frame('append');
    decals.pop();
    frame('trim');
    frame('movingLight',2.8);
    // Replace one entry without changing length. Also check edits in place.
    decals[0]={...decals[0],x:p.x+1,r:12};
    frame('replace');
    decals[0].r=3;
    frame('resize');
    g.fx.decals=[];
    frame('cleared');
    g.fx.decals=decals;
    settings.lowQuality=true;
    frame('low');
    frame('lowSettled');
    settings.lowQuality=false;
    g.cam.x=origin+38;
    frame('distant');
    g.cam.x=origin;
    frame('return');
    g.fx.decals=[];
    frame('clear');
    // Keep the melee upload independent of seeded vents on this floor.
    g.hazards=[];
    r.marks.previous=null;
    const originalEnemies=g.enemies;
    const e=new Enemy(g,{x:p.x,y:p.y,type:'pocong'});
    g.enemies=[e];
    e.state='wind';e.wind=.15;
    await warmFloor(g.enemies);
    frame('melee');
    e.wind=.08;e.x+=.61;
    frame('closing');
    e.x+=.05;g.cam.shakeY=-.823;
    frame('shake');
    g.cam.shakeY=0;
    e.cast={online:true,x:e.x,y:e.y,radius:2.4,windup:.43,exposed:true,
      bearing:.7,distance:1.4,color:'#ef8664'};
    frame('online');
    e.cast.x+=9;
    frame('edge');
    e.cast=null;
    frame('reset');
    g.zones=[{kind:'snare',x:p.x+.8,y:p.y,r:1.25,t:.3}];
    g.combatVfx.emit('burst',p.x,p.y,{radius:1,life:.5,color:'#ffe259'});
    g.combatVfx.emit('cone',p.x,p.y,{radius:4,life:.6,color:'#ff8933',angle:.4,arc:1.1});
    g.fx.decals=decals;
    p.anim='attack';p.animT=8;
    frame('combat');
    settings.lowQuality=true;
    frame('compact');
    frame('compactSettled');
    settings.lowQuality=false;
    p.anim='idle';p.animT=0;
    g.combatVfx.reset();g.zones=[];g.enemies=originalEnemies;
    // Time JS geometry preparation separately from GPU rasterization.
    // Skip draw/driver calls AFTER the live checks. This is not an FPS test.
    for(const name of ['bufferData','bufferSubData','bindBuffer','vertexAttribPointer',
                       'enableVertexAttribArray','drawArrays'])gl[name]=()=>{};
    // Skip the WebGL-to-Canvas copy for this CPU sample.
    app.ctx.drawImage=()=>{};
    const cpu={};
    for(const [key,list] of [['explore',[]],['settled',decals]]){
      g.fx.decals=list;
      const elapsed=[];
      for(let j=0;j<9;j++){
        const start=performance.now();
        for(let i=0;i<30;i++){
          g.cam.x=origin+.05*Math.sin(i*.1);
          render(2+i/60);
        }
        if(j>=2)elapsed.push(performance.now()-start);
      }
      elapsed.sort((a,b)=>a-b);
      cpu[key]=+(elapsed[3]/30).toFixed(3);
    }
    return {counters,hashes,textures,cpu};
  });
  assert.deepEqual(errors,[]);
  await page.close();
  return result;
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    const baseline=process.env.RENDER_BASE?await profile(browser,process.env.RENDER_BASE):null;
    const result=await profile(browser,null,!!process.env.NO_VAO);
    function report(label,{cpu,counters,textures}){
      const {explore,settled,lowSettled,combat}=counters;
      console.log(label,{cpu,explore,settled,lowSettled,combat,textures});
    }
    if(baseline)report('before',baseline);
    report('current',result);
    if(baseline&&process.env.TRACE)console.log(baseline.hashes,result.hashes);
    const {counters,hashes}=result;
    assert.equal(hashes.blood,hashes.settled);
    assert.equal(hashes.low,hashes.lowSettled);
    assert.equal(hashes.settled,hashes.trim);
    assert.notEqual(hashes.settled,hashes.append);
    assert.equal(counters.append.bytes-counters.settled.bytes,
      (counters.blood.bytes-counters.settled.bytes)/48);
    assert.equal(result.textures.settled*36,result.textures.melee);
    assert.equal(result.textures.closing*16,result.textures.melee);
    assert.equal(result.textures.compactSettled,120*68*4);
    assert.equal(result.textures.online*4,result.textures.melee);
    assert.equal(result.textures.shake,result.textures.closing);
    assert.equal(result.textures.edge,result.textures.melee);
    assert.equal(hashes.explore,hashes.cleared);
    assert.notEqual(hashes.distant,hashes.return);
    assert.notEqual(hashes.blood,hashes.explore);
    assert.notEqual(hashes.movingLight,hashes.settled);
    assert.notEqual(hashes.replace,hashes.resize);
    for(const row of Object.values(counters))assert.equal(row.stream,1);
    assert.equal(counters.settled.calls,1);
    assert.equal(counters.lowSettled.calls,1);
    assert.equal(counters.settled.bytes,counters.explore.bytes);
    assert.ok(counters.blood.bytes>counters.settled.bytes);
    if(baseline){
      assert.deepEqual(hashes,baseline.hashes);
      for(const key of Object.keys(counters))assert.ok(counters[key].vertices<=baseline.counters[key].vertices,key);
      console.log('Matched',Object.keys(hashes).length,'WebGL pixel hashes without increasing vertex counts');
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
