// Run with node tools/pesilat-selection-test.mjs. All saves are in memory.
import assert from 'node:assert/strict';
import { installDom } from './dom-stub.mjs';
const {screen}=installDom();
const {ClassSelect}=await import('../src/scenes/classSelect.js');
const {Input}=await import('../src/input.js');
const {makeCharacter}=await import('../src/classes.js');
const {setLanguage}=await import('../src/i18n.js');
const pad={mapping:'standard',connected:true,index:0,axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false}))};
Object.defineProperty(globalThis.navigator,'getGamepads',{configurable:true,value:()=>[pad]});
const classes=['satria','pemburu','dukun','pesilat'];
function rig(character=null,boost=false){
  const input=new Input(screen);
  const app={character,sceneName:'classSelect',input,canvas:screen,pending:null,data:{settings:{unlockMaxStats:boost}},
    audio:{play(){},setMusic(){}},go(name){this.pending=name;}};
  const s=app.scene=new ClassSelect(app);
  const step=(...keys)=>{keys.forEach(k=>input.justPressed.add(k));s.update(input);input.endFrame();};
  const sample=()=>{input.pad.update(app,input);step();};
  const tap=(...indices)=>{indices.forEach(i=>pad.buttons[i].pressed=true);sample();indices.forEach(i=>pad.buttons[i].pressed=false);sample();};
  const click=(x,y)=>{input.clicked=true;Object.assign(input.mouse,{x,y,inside:true});step();};
  const frame=()=>s.draw(screen.getContext('2d'));
  return {s,app,input,step,tap,click,frame};
}
for(const [index,id] of classes.entries())for(const gender of ['male','female']){
  for(const boost of [false,true]){
    const {s,app,click,frame}=rig(null,boost);
    click(36+index*80,100);click(gender==='male'?335:425,22);
    assert.equal(s.sel,index);assert.equal(s.gender,gender);
    assert.ok(s.name?.trim());assert.ok(s.stats[index].hp>0);
    s.t=1;frame();const p=s.plate;frame();assert.equal(p,s.plate);
    click(402,240);assert.equal(app.pending,'hub');
    assert.deepEqual([app.character.cls,app.character.gender,app.character.name],[id,gender,s.name]);
    s.dispose();assert.equal(s.plate,null);
  }
}
const original=makeCharacter('pemburu','Ratih','female');
const {s,app,tap,step,input,frame}=rig(original);
assert.deepEqual([s.sel,s.gender],[1,'female']);
tap(5);tap(5);assert.equal(s.sel,3);
tap(9);assert.ok(s.confirming);tap(9);assert.ok(s.confirming);assert.equal(app.character,original);
tap(15);assert.equal(s.confirmIndex,1);
tap(1);assert.equal(s.confirming,false);assert.equal(app.pending,null);
tap(3);assert.equal(s.gender,'male');tap(12);assert.equal(s.row,0);
tap(14);assert.equal(s.gender,'female');tap(0);assert.equal(s.row,1);
tap(13);assert.deepEqual([s.row,s.footer],[2,4]);tap(14);assert.equal(s.footer,3);
tap(12);assert.equal(s.row,1);
tap(0);tap(0);assert.equal(s.confirming,false);assert.equal(app.character,original);
tap(0);tap(15);tap(0);assert.equal(app.pending,'hub');assert.equal(app.character.cls,'pesilat');assert.equal(app.character.gender,'female');
// Existing unversioned saves default to male without modifying the stored character.
const legacy=makeCharacter('dukun','Legacy');delete legacy.gender;
const old=rig(legacy);assert.equal(old.s.gender,'male');assert.equal(legacy.gender,undefined);
old.s.customName=true;old.s.name='Candra';old.step('right');old.step('toggleGender');
assert.equal(old.s.name,'Candra');old.step('randomName');assert.notEqual(old.s.name,'Candra');
old.step('map');assert.equal(old.s.row,2);old.step('menu');assert.equal(old.app.pending,'title');
const {s:cache,app:client,frame:redraw,step:move}=rig();
let draws=0;const drawPlate=cache.drawPlate.bind(cache);cache.drawPlate=ctx=>{draws++;drawPlate(ctx);};
cache.t=1;redraw();redraw();assert.equal(draws,1);move('right');cache.t=1;redraw();assert.equal(draws,2);
setLanguage('en');redraw();assert.equal(draws,3);client.data.settings.reducedMotion=true;redraw();assert.equal(draws,4);
screen.width=960;screen.height=540;redraw();assert.equal(draws,5);
console.log('Selection passed. Eight heroes, regular/max stats, gamepad shortcuts and focus, replacement protection, legacy saves and plate invalidation.');
