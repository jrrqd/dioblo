import assert from 'node:assert/strict';
import {installDom} from './dom-stub.mjs';
installDom();
const {app}=await import('../src/main.js');
const {makeCharacter,CLASSES}=await import('../src/classes.js');
const {Controller}=await import('../src/gamepad.js');
const {setLanguage}=await import('../src/i18n.js');
const {setFontScale}=await import('../src/ui.js');
const {rollItem}=await import('../src/items.js');
for(const cls of Object.keys(CLASSES)){
  app.character=makeCharacter(cls,'Wijaya');app.goNow('hub');
  const g=app.scene,c=g.char;
  c.gold=0;c.skillPoints=4;
  for(const lang of ['id','en'])for(const scale of [1,1.4,1.6]){
    setLanguage(lang);setFontScale(scale);
    for(const name of ['kitab','kiai','lumbung']){
      g.openPanel(name);
      for(const b of g.buttons){
        assert.ok(b.w>=38 && b.h>=38 && b.x>=0 && b.y>=0 && b.x+b.w<=480 && b.y+b.h<=270);
        assert.ok(!g.buttons.some(o=>o!==b && b.x<o.x+o.w && o.x<b.x+b.w && b.y<o.y+o.h && o.y<b.y+b.h));
      }
      const pad=new Controller(),input={mouse:{},pressed:()=>false};
      for(const b of g.buttons.filter(b=>!b.disabled)){
        pad.station(g,input,0,null);g.handlePanelInput(input);
        assert.equal(g.buttons[g.hover],b);
        pad.station(g,input,0,'down');
      }
      if(name==='kitab'){
        assert.equal(g._lay.rows.length,5);
        assert.ok(g._lay.rows.every(r=>r.desc.length<=2 && r.cost>0));
        if(cls==='pesilat')assert.equal(g._lay.rows[4].action.label,'Lv 20');
      }
      if(name==='kiai')assert.ok(g._lay.shop.every(r=>r.action.disabled));
      g.closePanel();
    }
  }
  c.inv=Array.from({length:20},()=>rollItem('keris',1));
  const item=rollItem('baju',1);
  app.data.stash=[item];g.openPanel('lumbung');
  g._lay.cols[0].items[0].action.action();
  assert.equal(c.inv.length,20);assert.equal(app.data.stash[0],item);
  c.equipped.chest=rollItem('baju',1);
  g._lay.toggle.action();g.layoutPanel();
  const chest=g._lay.equipped.find(r=>r.item===c.equipped.chest);
  chest.action.action();assert.ok(c.equipped.chest);
  c.inv.pop();chest.action.action();assert.equal(c.equipped.chest,null);assert.equal(c.inv.length,20);
}
console.log('Station panels: 4 classes × 2 languages × 3 scales × 3 panels. Focus, locks, geometry and full-bag checks passed.');
