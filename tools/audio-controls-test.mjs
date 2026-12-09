import assert from 'node:assert/strict';
import { installDom } from './dom-stub.mjs';
installDom();
const { app }=await import('../src/main.js');
const { Controller }=await import('../src/gamepad.js');
app.goNow('title');
const title=app.scene;
title.activate(title.buttons.find(b=>b.id==='pengaturan'));
for(const channel of ['music','effects']) {
  const row=title.rows.find(options=>options[0].channel===channel);
  title.rowIndex=title.rows.indexOf(row);
  title.updateSettings({pressed:action=>action==='left'});
  assert.equal(app.audio.mix[channel],.9);
  title.updateSettings({pressed:action=>action==='right'});
  assert.equal(app.audio.mix[channel],1);
  title.updateSettings({clicked:true,mouse:{x:346,y:row[0].y+8,inside:true},pressed:()=>false});
  assert.equal(app.audio.mix[channel],.5);
}
assert.deepEqual(JSON.parse(localStorage.getItem('dioblo.mix.v1')),{music:.5,effects:.5});
const slider={type:'range',value:'50',dispatchEvent(ev){assert.equal(ev.type,'input');app.audio.setMix('music',this.value/100);}};
const pad=new Controller();
const dialog={querySelectorAll:()=>[slider]};
pad.dialog(dialog,0,'left','dialog:settings');
assert.equal(app.audio.mix.music,.45);
pad.dialog(dialog,0,'right','dialog:settings');
assert.equal(app.audio.mix.music,.5);
assert.equal(app.audio.mix.effects,.5);
console.log('Both mix channels passed title keyboard, direct volume tap, controller and saved values.');
