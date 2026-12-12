// Practice records are local to this browser. A class keeps one complete
// six-round route, never a composite of different runs or campaign saves.
import { CLASSES } from './classes.js';
import { lordFor } from './data/biomes.js';

export const order=[5,10,15,20,30,40].map(lordFor);

export const GUARDIAN_KEY='dioblo.six-guardians.v1';

function completed(splits){
  if(!Array.isArray(splits) || splits.length!==order.length)return null;
  let total=0;
  for(const ticks of splits){
    if(!Number.isSafeInteger(ticks) || ticks<=0)return null;
    total+=ticks;
  }
  return Number.isSafeInteger(total)?{splits:splits.slice(),total}:null;
}

// Only the six tick counts are stored. Recompute totals and ignore damaged
// class entries independently. Re-read before a win to see other tabs.
export function guardianRecords(ui){
  let raw,available=true;
  try{raw=localStorage.getItem(GUARDIAN_KEY);}catch{available=false;}
  let stored;
  try{stored=JSON.parse(raw||'{}');}catch{/* Invalid JSON is an empty book. */}
  const records={},best={};
  for(const cls of Object.keys(CLASSES)){
    const disk=completed(stored?.[cls]);
    const session=ui.guardianRecords?.[cls];
    if(disk)records[cls]={...disk,saved:true};
    if(session && (!available || !session.saved) && (!disk || session.total<disk.total))
      records[cls]=session;
    if(records[cls])best[cls]=records[cls].total;
  }
  ui.guardianRecords=records;
  ui.runBest=best;
  return {records,available};
}

function recordResult(ui,run,result,roundTicks){
  const {records,available}=guardianRecords(ui);
  const {cls}=run,previous=records[cls];
  const next=result==='won' && Object.hasOwn(CLASSES,cls) && completed(run.splits);
  const improved=!!next && next.total===run.total && (!previous || next.total<previous.total);
  // Snapshot the old benchmark before replacing it. A faster result can
  // still have slower individual fights, and those deltas matter.
  ui.runResult={...run,result,roundTicks,previous,improved};
  if(!improved)return;
  records[cls]={...next,saved:false};
  ui.runBest[cls]=next.total;
  if(!available)return;
  const data={};
  for(const [key,record] of Object.entries(records))data[key]=record.splits;
  try{
    localStorage.setItem(GUARDIAN_KEY,JSON.stringify(data));
    for(const record of Object.values(records))record.saved=true;
  }catch{/* Quota limits leave this session's records available. */}
}

// Keep the live clock quiet at tenths. Results show hundredths so a
// difference of a single simulation tick remains visible in both times.
export function runTime(ticks,digits=1) {
  const unit=10**digits;
  const stamp=digits===1?Math.floor(ticks/6):Math.round(ticks*unit/60);
  const seconds=Math.floor(stamp/unit);
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')+'.'+String(stamp%unit).padStart(digits,'0');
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
  recordResult(ui,run,result,roundTicks);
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
