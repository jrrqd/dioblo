// Real game transitions, fake native adapter. Never contact Firebase in tests.
const assert = require('node:assert/strict');

(async () => {
  const {installTelemetry} = await import('../telemetry.js');
  const {installDom} = await import('../../tools/dom-stub.mjs');
  installDom();
  const {app} = await import('../../src/main.js');
  const {setLanguage} = await import('../../src/i18n.js');
  const {SkillTreeView} = await import('../../src/skill-tree-view.js');
  const {KUM} = await import('../../src/kumbookarno.js');
  const events = [], dialogs = [];
  let enabled = false;
  const bridge = {
    showSettings: lang => dialogs.push(lang),
    isEnabled: () => enabled,
    logEvent: (...args) => events.push(args),
  };

  installTelemetry(app, null);
  app.goNow('title');
  assert.equal(app.analytics, undefined);
  assert.equal(app.scene.privacyButton, undefined);
  installTelemetry(app, bridge);
  app.goNow('title');
  const title = app.scene;
  title.activate({id:'pengaturan'});
  const b = title.privacyButton;
  for(const lang of ['en','id']){
    setLanguage(lang);
    title.drawSettings(app.ctx);
    assert.equal(b.label, lang === 'en' ? 'Privacy' : 'Privasi');
    title.updateSettings({clicked:true, mouse:{x:b.x+8, y:b.y+8, inside:true}, pressed:()=>false});
  }
  assert.deepEqual(dialogs, ['en','id']);
  // Exercise the separate DOM-based settings shown during a run.
  const create = document.createElement;
  const controls = [];
  document.createElement = tag => {
    const el = create(tag);
    el.dataset = {};
    el.append = (...children) => el.children.push(...children);
    el.addEventListener = (type,fn) => { if(type === 'click') el.click = fn; };
    controls.push(el);
    return el;
  };
  try {
    app.interface.panel = document.createElement('div');
    app.interface.settings();
    const privacy = controls.find(c => c.dataset.focusKey === 'privacy');
    assert.equal(privacy.textContent,'Privasi · Analitik');
    privacy.click();
    assert.deepEqual(dialogs, ['en','id','id']);
  } finally {
    document.createElement = create;
  }
  app.goNow('classSelect');
  app.scene.name = 'Never send this name';
  app.scene.beginRun();
  const hero = app.character;
  assert.deepEqual(events, [], 'no events before affirmative consent');
  enabled = true;
  app.goNow('classSelect');
  app.scene.confirming = true;
  app.scene.name = hero.name;
  app.scene.beginRun();
  const cls = app.character.cls;
  app.character.level = 2;
  app.goNow('game', {depth:4,seed:2});
  let g = app.scene;
  const tree = {ui:{app},scene:g,selected:3};
  SkillTreeView.prototype.buy.call(tree,3);
  SkillTreeView.prototype.buy.call(tree,3);
  g.player.x = g.cam.x = 20.5;
  g.player.y = g.cam.y = 34.5;
  g.update(app.input);
  assert.ok(g.kumRoom);
  app.goNow('game', {depth:4,seed:2});
  g = app.scene;
  const giant = g.enemies.find(e => e.type === KUM);
  for(let i=0;i<4;i++)giant.damage(1e6);
  g.nextFloor();
  g.finishDeath();
  g.finishDeath();
  assert.deepEqual(events, [
    ['hero_chosen',cls,1,1,-1],
    ['floor_entered',cls,4,2,-1],
    ['skill_learned',cls,4,2,3],
    ['giant_encounter',cls,4,2,-1],
    ['floor_entered',cls,4,2,-1],
    ['giant_defeated',cls,4,2,-1],
    ['floor_cleared',cls,4,g.char.level,-1],
    ['floor_entered',cls,5,g.char.level,-1],
    ['hero_defeated',cls,5,g.char.level,-1],
  ]);
  events.length = 0;
  const log = app.analytics.event;
  const classes = ['satria','pemburu','dukun','pesilat'];
  for (const cls of classes) log('hero_chosen',{...hero,cls});
  assert.deepEqual(events.map(call=>call[1]),classes);
  events.length = 0;
  log(hero.name,hero);
  log('hero_chosen',{...hero,cls:hero.name});
  log('skill_learned',hero,1,9);
  log('floor_entered',hero,Infinity);
  log('hero_chosen',{...hero,level:61});
  enabled = false;
  log('hero_chosen',hero);
  assert.deepEqual(events, [], 'reject invalid input and respect revocation');
  const fail = () => {throw Error('detached');};
  installTelemetry(app, {isEnabled:fail,showSettings:fail,logEvent:fail});
  app.analytics.event('hero_chosen',hero);
  app.analytics.openSettings('en');
  console.log('Analytics consent, bilingual settings, campaign milestones and payload checks passed.');
})().catch(error => {console.error(error); process.exitCode = 1;});
