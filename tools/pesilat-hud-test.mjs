import assert from 'node:assert/strict';
import {installDom} from './dom-stub.mjs';
installDom();
const {rhythmValue,rhythmText,rhythmBounds,drawRhythm}=await import('../src/pesilat-hud.js');
const {setFontScale}=await import('../src/ui.js');
function paint(v,touch,en,t) {
  const calls=[];
  const canvas=document.createElement('canvas'),real=canvas.getContext('2d');
  const ctx=new Proxy(real,{get(target,key){
    if(typeof target[key]==='function')return (...args)=>{calls.push([key,...args]);return target[key](...args);};
    return target[key];
  }});
  const p={combo:v%4,silatFinishT:v===4?.32:0,time:t};
  drawRhythm(ctx,p,touch,en);
  assert.equal(rhythmValue(p),v);
  return calls;
}
for(const touch of [false,true])for(const en of [false,true])for(const scale of [1,1.4]) {
  setFontScale(scale);
  const words=new Set(),traces=new Set();
  for(let v=0;v<5;v++) {
    const a=paint(v,touch,en,0),b=paint(v,touch,en,582);
    assert.deepEqual(a,b,'meter unexpectedly changes over time');
    const visible=a.find(x=>x[0]==='fillText')[1];words.add(visible);
    traces.add(a.filter(x=>['stroke','fill','strokeRect'].includes(x[0])).map(x=>x[0]).join(','));
    assert.ok(rhythmText(v,en).length);
    const {x,y,w,h}=rhythmBounds(touch);
    for(const line of a.filter(a=>['lineTo','moveTo'].includes(a[0]))) {
      assert.ok(line[1]>=x && line[1]<=x+w && line[2]>=y && line[2]<=y+h);
    }
  }
  assert.equal(words.size,5,'visually identical state labels');
  assert.equal(traces.size,5,'states distinguished by color alone');
}
console.log('Rhythm HUD: five distinct labels and shapes, two languages, two layouts, two text sizes, identical paint at rest.');
