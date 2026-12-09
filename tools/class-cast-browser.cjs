// Exercise primary attacks and all five skill slots in each actual world renderer.
// Set CAST_SHOTS to an existing directory to save the labelled contact sheets.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const base=process.env.BASE_URL || 'http://127.0.0.1:8931/';
async function verify(browser,mode){
  const page=await browser.newPage({viewport:{width:960,height:540}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  if(mode==='Canvas')await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type.startsWith('webgl')?null:original.call(this,type,...args);
    };
  });
  try{
    await page.goto(new URL('?shot=1&scene=game&class=satria&frames=1&seed=813',base).href);
    await page.locator('#shot-report').waitFor({state:'attached',timeout:90000});
    for(const cls of ['satria','pemburu','dukun','pesilat']){
      const data=await page.evaluate(async({cls,mode})=>{
        const {app}=await import('./src/main.js');
        const {makeCharacter,CLASSES}=await import('./src/classes.js');
        const {SKILLS}=await import('./src/skills.js');
        const {warmHero}=await import('./src/hero-motion.js');
        await warmHero(cls,'male');
        const {warmHeroCastArt}=await import('./src/hero-cast-art.js');
        await warmHeroCastArt(cls)?.decode();
        const ids=CLASSES[cls].skills;
        const sheet=document.createElement('canvas');
        sheet.width=900;sheet.height=380;
        const brush=sheet.getContext('2d');
        const frames=[];
        for(let slot=-1;slot<5;slot++){
          app.character=makeCharacter(cls,'Uji');
          app.goNow('game',{depth:1,seed:813});
          const g=app.scene,p=g.player;
          const id=slot===-1?{satria:'sabet',pemburu:'tembak',dukun:'panggil',pesilat:'rentak_empat'}[cls]:ids[slot];
          const target=g.enemies[0];
          const room=g.floor.rooms.find(r=>r.w>=6 && r.h>=6) || g.floor.rooms[0];
          p.x=room.cx+.5;p.y=room.cy+.5;
          g.cam.x=p.x;g.cam.y=p.y;
          target.x=p.x+1.2;target.y=p.y+.1;target.hp=target.maxHp=9999;
          g.enemies.splice(1);p.faceX=1;p.faceY=0;
          g.char.skills[id]=1;p.mana=999;
          if(slot===-1)g.playerAttack(p,{x:1,y:0});
          else if(!p.useSkill(slot))throw Error('Cast refused: '+id);
          const ticks=id==='gong_langit'?23:slot===-1||id==='biji_ular'||id==='panah_angin'?2:5;
          for(let t=0;t<ticks;t++)app.step();
          g.cam.x=p.x;g.cam.y=p.y;
          app.draw();
          if(g.rendererName!==mode)throw Error('Expected '+mode+', got '+g.rendererName);
          const idx=slot+1,x=idx%3*300,y=Math.floor(idx/3)*190;
          const scale=app.canvas.width/480;
          brush.drawImage(app.canvas,150*scale,76*scale,180*scale,97.2*scale,x,y,300,162);
          brush.fillStyle='#17120f';brush.fillRect(x,y+162,300,28);
          brush.fillStyle='#f0d7a5';brush.font='17px Georgia';brush.fillText(SKILLS[id].name,x+10,y+182);
          frames.push(id);
        }
        return {frames,image:sheet.toDataURL('image/webp',.91).split(',')[1]};
      },{mode,cls});
      assert.equal(new Set(data.frames).size,6);
      if(process.env.CAST_SHOTS)await fs.writeFile(path.join(process.env.CAST_SHOTS,cls+'-'+mode+'.webp'),Buffer.from(data.image,'base64'));
    }
    const contact=await page.evaluate(async()=>{
      const {app}=await import('./src/main.js');
      app.goNow('hub');
      const hub=app.scene;
      hub.px=5.1;hub.py=6.5;
      // Down + right moves east in world coordinates.
      app.input.down.add('down');app.input.down.add('right');
      for(let t=0;t<90;t++)app.step();
      app.input.reset();
      const npc=hub.nearestStation();
      const gap=npc?Math.hypot(hub.px-npc.x,hub.py-npc.y):0;
      app.goNow('game',{depth:1,seed:813});
      const g=app.scene,p=g.player,e=g.enemies[0],r=g.floor.rooms[0];
      e.x=r.cx+.5;e.y=r.cy+.5;p.x=e.x-1.5;p.y=e.y;
      g.enemies.splice(1);g.moveEntity(p,4,0);
      const stopped=Math.abs(p.x-(e.x-e.radius-p.radius))<1e-5;
      e.dead=true;
      g.pickups.push({x:e.x,y:e.y,kind:'gold'});
      g.moveEntity(p,1.3,0);
      return {station:npc?.id,clear:gap>=.66-1e-5,stopped,passedLoot:p.x>e.x};
    });
    assert.deepEqual(contact,{station:'kiai',clear:true,stopped:true,passedLoot:true});
    assert.deepEqual(errors,[]);
    console.log(mode+' rendered 24 primary attacks and active skills across four classes.');
  }finally{await page.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{for(const mode of ['WebGL','Canvas'])await verify(browser,mode);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
