import {app} from '../src/main.js';
import {testEvent} from './pesilat-sound-cases.mjs';
function review() {
  const g=app.scene, fx=g.combatVfx;
  if(g.char.cls!=='pesilat'||!g.player.isPesilat)throw Error('Wrong hero');
  app.audio.setMuted(true);
  app.input.isTouch=true;
  app.interface.update();
  const rect=app.canvas.getBoundingClientRect();
  if(rect.width>innerWidth+1 || rect.height>innerHeight+1)throw Error('Landscape viewport overflow');
  const base=[],burst=[];
  const saved=g.floorT;
  // Draw on the actual game canvas with matching lighting, scene and HUD.
  // Interleave base and burst in alternating order to share GPU queue stalls.
  function draw(drawVfx,age) {
    fx.reset();
    if(drawVfx)for(const i of [14,3,9]) {
      const e=testEvent(fx,i);
      e.x=g.player.x;e.y=g.player.y;
      if(e.to) {e.to.x+=e.x; e.to.y+=e.y;}
      e.t=e.life*age;
    }
    const start=performance.now();
    app.draw();
    return performance.now()-start;
  }
  for(let i=0;i<10;i++)draw(i%2,i*.08);
  for(let i=0;i<44;i++) {
    const age=(i%22)/22;
    g.floorT=saved+i/60;
    if(i%2) {burst.push(draw(true,age));base.push(draw(false,age));}
    else {base.push(draw(false,age));burst.push(draw(true,age));}
  }
  const stats=times=>{
    times.sort((a,b)=>a-b);
    return {medianMs:+times[22].toFixed(2),p95Ms:+times[41].toFixed(2),meanMs:+(times.reduce((s,t)=>s+t,0)/times.length).toFixed(2)};
  };
  fx.reset();
  const ok=g.player.useSkill(4);
  if(!ok)throw Error('Ultimate refused');
  for(let i=0;i<76;i++)app.step();
  app.draw();
  if(!fx.events.some(e=>e.kind==='pesilat' && e.stage===3))throw Error('Final pulse missing');
  return {view:[innerWidth,innerHeight],canvas:[rect.width,rect.height],renderer:g.rendererName,hero:g.char.cls,
    base:stats(base),burst:stats(burst),frames:base.length+burst.length};
}
try { parent.postMessage({pesilat:'PASS '+JSON.stringify(review(),null,2)},location.origin); }
catch(e) { parent.postMessage({pesilat:'FAIL '+e.stack},location.origin); }
