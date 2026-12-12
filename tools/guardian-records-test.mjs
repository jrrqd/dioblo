import assert from 'node:assert/strict';
import {finishRound,startRun,order,guardianRecords,GUARDIAN_KEY} from '../src/guardian-run.js';
import {SAVE_KEY} from '../src/config.js';

const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
const values=new Map([[SAVE_KEY,'campaign'],['other','untouched']]);
let writes=0,blocked=false;
const store={
  getItem(key){return values.get(key)??null;},
  setItem(key,text){
    assert.equal(key,GUARDIAN_KEY);
    if(blocked)throw Error('quota');
    writes++;
    values.set(key,text);
  },
};
const ui={};
function run(cls,times,result='won',gender='male'){
  const app={
    interface:ui,input:{reset(){}},go(name,params){this.scene={...params,name};},
  };
  startRun(app,cls,'title',gender);
  const count=writes;
  for(const [i,roundTicks] of times.entries()){
    assert.equal(app.scene.id,order[i]);
    assert.equal(writes,count,'a partial run wrote a record');
    finishRound(app,{...app.scene,roundTicks},i<times.length-1?'won':result);
  }
  assert.equal(app.scene.name,'title');
  return ui.runResult;
}

try{
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:store});
  const best=[600,640,710,800,950,1030];
  assert.equal(run('satria',best).improved,true);
  assert.equal(writes,1);
  assert.equal(ui.runBest.satria,4730);
  assert.deepEqual(guardianRecords({}).records.satria.splits,best);
  assert.equal(run('satria',best).improved,false,'tie keeps original route');
  assert.equal(run('satria',[599,641,710,800,950,1030]).improved,false);
  assert.equal(run('satria',[450,550,650,750,950,2000]).improved,false);
  assert.equal(run('satria',[1,2,3,4,5,6],'lost').improved,false);
  assert.equal(run('satria',[1,2,3,4,5,6],'exit').improved,false);
  assert.equal(run('satria',[0],'exit').improved,false);
  assert.equal(run('satria',[0,1,2,3,4,5]).improved,false);
  assert.equal(writes,1);
  const faster=[570,640,720,790,950,1030];
  const second=run('satria',faster,'won','female');
  assert.equal(second.improved,true);
  assert.deepEqual(second.previous.splits,best);
  assert.deepEqual(ui.guardianRecords.satria.splits,faster);
  assert.deepEqual(JSON.parse(values.get(GUARDIAN_KEY)),{satria:faster});
  run('dukun',best);
  run('pemburu',best);
  run('pesilat',best);
  assert.deepEqual(guardianRecords({}).records.pesilat.splits,best);
  assert.deepEqual(Object.keys(JSON.parse(values.get(GUARDIAN_KEY))).sort(),['dukun','pemburu','pesilat','satria']);

  for(const input of ['{','null','true','[]','"bad"']){
    values.set(GUARDIAN_KEY,input);
    assert.deepEqual(guardianRecords({}).records,{});
  }
  for(const invalid of [null,{},[],best.slice(1),[...best,1],...[-1,0,2.2,null,'1',Number.MAX_SAFE_INTEGER].map(v=>[v,...best.slice(1)])]){
    values.set(GUARDIAN_KEY,JSON.stringify({satria:invalid,dukun:best,unknown:best,['__proto__']:best}));
    const {records}=guardianRecords({});
    assert.deepEqual(Object.keys(records),['dukun']);
  }

  // A fresher record from another tab wins, without losing the other classes.
  values.set(GUARDIAN_KEY,JSON.stringify({satria:faster,pemburu:best}));
  assert.equal(run('satria',best).improved,false);
  blocked=true;
  run('dukun',best);
  assert.equal(guardianRecords(ui).records.dukun.saved,false);
  assert.equal(guardianRecords({}).records.dukun,undefined);
  assert.equal(run('dukun',best).improved,false);
  blocked=false;
  run('pesilat',best);
  assert.equal(guardianRecords(ui).records.dukun.saved,true);
  assert.deepEqual(JSON.parse(values.get(GUARDIAN_KEY)).satria,faster);

  const before=values.get(GUARDIAN_KEY);
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('private mode');}});
  const personal=run('pesilat',faster);
  assert.equal(personal.improved,true);
  assert.equal(personal.previous.total,4730);
  assert.equal(guardianRecords(ui).records.pesilat.saved,false);
  assert.equal(run('pesilat',best).improved,false);
  assert.equal(values.get(GUARDIAN_KEY),before);
  assert.equal(values.get(SAVE_KEY),'campaign');
  assert.equal(values.get('other'),'untouched');
  console.log('Guardian records passed all classes, gender sharing, interrupted runs, reloads, corruption, blocked storage and campaign isolation.');
}finally{
  if(previous)Object.defineProperty(globalThis,'localStorage',previous);
  else delete globalThis.localStorage;
}
