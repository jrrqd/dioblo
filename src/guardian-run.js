// A run belongs to the practice scenes and their shared, in-memory results
// page. No references to the campaign inventory, journals or save format.
import { lordFor } from './data/biomes.js';

export const order=[5,10,15,20,30,40].map(lordFor);

export function runTime(ticks) {
  const tenths=Math.floor(ticks/6),seconds=Math.floor(tenths/10);
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')+'.'+tenths%10;
}

export function startRun(app,cls,returnTo,gender='male') {
  if(app.pending)return;
  const run={cls,gender,returnTo,splits:[],total:0};
  app.input.reset();
  app.go('game',{practice:true,id:order[0],cls,gender,returnTo,run});
}

export function finishRound(app,scene,result){
  if(app.pending)return;
  const {run,roundTicks}=scene;
  const {cls,gender,returnTo,splits}=run;
  run.total+=roundTicks;
  if(result==='won'){
    splits.push(roundTicks);
    if(splits.length<order.length){
      app.go('game',{practice:true,id:order[splits.length],cls,gender,returnTo,run});
      return;
    }
  }
  const ui=app.interface;
  ui.runResult={...run,result,roundTicks};
  if(result==='won'){
    ui.runBest ||= {};
    ui.runBest[cls]=Math.min(ui.runBest[cls]??Infinity,run.total);
  }
  ui.openRun=true;
  app.go(returnTo,{reopenArchive:true});
}

export function drawRunClock(ctx,g) {
  const {run,roundTicks}=g;
  const label=(run.splits.length+1)+' / '+order.length+'    '+runTime(run.total+roundTicks);
  ctx.save();
  ctx.fillStyle='#090b10e8';ctx.fillRect(390,6,84,17);
  ctx.fillStyle='#ffe2a2';ctx.font='600 8px system-ui,sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,432,14.5,80);
  for(let i=0;i<order.length;i++){
    ctx.fillStyle=i<run.splits.length?'#f6d28b':i===run.splits.length?'#ebae68':'#75644f';
    ctx.fillRect(394+i*13,22,11,1);
  }
  ctx.restore();
}
