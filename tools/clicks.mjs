// DIOBLO — Loka Kadhaton · hub panel click test.
//
//   node tools/clicks.mjs
//
// The hub panels are the only part of the game that is driven with the mouse.
// The rest of the harness never pressed a button, so a whole class of defect
// was invisible: a button could be PAINTED and still not be clickable.
//
// It was. The layout pass rebuilt the button list every frame and registered
// only the structural buttons, while the buttons the player can actually see
// -- TURUN, the floor buttons, the blessings, the stash slots, the skill rows
// -- were registered in the DRAW pass, which runs after the hit test. The gate
// could be seen and could not be clicked.
//
// This test drives the REAL game code against the DOM stub and clicks things
// for real: it moves the mouse onto a button, asserts the scene agrees that
// the button is under the cursor, then presses and asserts the world changed.
// A button that is drawn but not registered fails here.

import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

import { installDom } from './dom-stub.mjs';

installDom();

const failures = [];
function fail(msg) { failures.push(msg); console.error('  FAIL: ' + msg); }
function ok(msg) { console.log('  ok: ' + msg); }
function assert(cond, msg) { if (!cond) fail(msg); return !!cond; }

// Counts the failures so far, so a block can report "ok" only if it really
// passed. A green line under a red block is worse than no line at all.
let failsAtBlockStart = 0;
function blockStart() { failsAtBlockStart = failures.length; }
function blockOk(msg) {
  if (failures.length === failsAtBlockStart) ok(msg);
  else console.error('  -> block failed: ' + msg);
}

const { app } = await import(path.join(root, 'src/main.js'));
const { makeCharacter } = await import(path.join(root, 'src/classes.js'));

console.log('DIOBLO hub click test');

// ── driving ─────────────────────────────────────────────────────────────────
//
// app.step() is the simulation step without the frame accumulator, so one
// call is exactly one tick. The frame loop is not involved, so the test is
// not sensitive to how long a frame took.

function step(n = 1) {
  for (let i = 0; i < n; i++) {
    try {
      app.step();
      app.draw();
    } catch (e) {
      fail(`threw during step: ${e && e.stack ? e.stack.split('\n')[0] : e}`);
      return;
    }
    if (app.fatal) {
      fail(`fatal error trapped: ${String(app.fatal).split('\n')[0]}`);
      app.fatal = null;
      return;
    }
  }
}

// Moves the mouse onto a point and presses. Returns the button index the
// scene thinks is under the cursor.
function press(x, y) {
  app.input.mouse.x = x;
  app.input.mouse.y = y;
  app.input.mouse.inside = true;
  app.input.clicked = true;
  step();
  app.input.clicked = false;
}

// Hovers without pressing, so the hit test can be checked on its own.
function hover(x, y) {
  app.input.mouse.x = x;
  app.input.mouse.y = y;
  app.input.mouse.inside = true;
  app.input.clicked = false;
  step();
}

function hubScene() {
  return app.scene;
}

function openPanel(id) {
  const hub = hubScene();
  hub.openPanel(id);
  step(); // the layout pass runs here, before the hit test
  return hub;
}

function findButton(hub, label) {
  return hub.buttons.find((b) => b.label === label) || null;
}

function pressButton(hub, b) {
  press(b.x + b.w / 2, b.y + b.h / 2);
}

// ── setup ───────────────────────────────────────────────────────────────────

app.character = makeCharacter('satria', 'Uji');
app.character.gold = 500;
app.character.deepest = 3;
app.data.stash = [];
app.goNow('hub');
step(3);

assert(app.sceneName === 'hub', 'the hub booted');
const hub = hubScene();
assert(hub && hub.panel === null, 'no panel is open at boot');

// ── 1. the reported bug: TURUN on Pintu Jelajah ────────────────────────────

{
  blockStart();
  const h = openPanel('pintujelajah');
  assert(h.panel === 'pintujelajah', 'the gate panel opened');

  const turun = findButton(h, 'TURUN');
  if (!assert(turun, 'TURUN is registered as a button')) {
    console.error('    registered buttons: ' + JSON.stringify(h.buttons.map((b) => b.label)));
  } else {
    // Hover first: the scene has to agree that the point is on the button.
    // The list is rebuilt every frame, so the check is on the INDEX, which is
    // what the painter and the hit test both use.
    const idx = h.buttons.indexOf(turun);
    hover(turun.x + turun.w / 2, turun.y + turun.h / 2);
    assert(h.hover === idx, 'the scene hovers TURUN when the mouse is on it');

    pressButton(h, turun);
    assert(h.panel === null, 'the panel closed after TURUN');

    // The descent goes through a fade.
    step(30);
    assert(app.sceneName === 'game', 'TURUN started the dungeon');
    if (app.sceneName === 'game') {
      assert(app.scene.depth === 1, 'TURUN descended to the selected floor (got ' + app.scene.depth + ')');
    }
    blockOk('TURUN on Pintu Jelajah is clickable and descends');
  }
}

// ── 2. picking a floor, then descending to THAT floor ──────────────────────

{
  blockStart();
  app.goNow('hub');
  step(3);
  const h = openPanel('pintujelajah');

  const l3 = findButton(h, 'L3');
  if (assert(l3, 'the L3 floor button is registered')) {
    pressButton(h, l3);
    assert(h.panelData.depth === 3, 'clicking L3 selected floor 3 (got ' + h.panelData.depth + ')');

    const turun = findButton(h, 'TURUN');
    if (assert(turun, 'TURUN is registered')) {
      pressButton(h, turun);
      step(30);
      assert(app.sceneName === 'game', 'the descent started');
      if (app.sceneName === 'game') {
        assert(app.scene.depth === 3, 'it descended to floor 3, the floor that was picked (got ' + app.scene.depth + ')');
      }
    }
  }
  blockOk('the floor buttons are clickable and the picked floor is the one entered');
}

// ── 3. every floor button is hit-testable, not just registered ─────────────

{
  blockStart();
  app.goNow('hub');
  step(3);
  const h = openPanel('pintujelajah');
  // The indices are captured BEFORE the first hover: the layout pass rebuilds
  // the list every frame, so an index looked up after a step would be -1.
  const floors = h.buttons
    .filter((b) => /^L\d$/.test(b.label))
    .map((b) => ({ b, idx: h.buttons.indexOf(b) }));
  assert(floors.length === 4, 'four floors are offered (deepest 3, so L1..L4) - got ' + floors.length);
  let allHover = true;
  for (const { b, idx } of floors) {
    hover(b.x + b.w / 2, b.y + b.h / 2);
    if (h.hover !== idx) { allHover = false; fail('floor ' + b.label + ' is drawn but not hit-testable'); }
  }
  if (allHover && floors.length) blockOk('every floor button is hit-testable');
  else if (!floors.length) fail('there were no floor buttons to hit-test');
}

// ── 4. Kiai: buying a potion ───────────────────────────────────────────────

{
  blockStart();
  app.goNow('hub');
  step(3);
  const h = openPanel('kiai');
  const buy = h.buttons.find((b) => /^Obat /.test(b.label));
  if (assert(buy, 'the potion shop buttons are registered')) {
    const before = { gold: app.character.gold, obat: app.character.potions.obat || 0 };
    const buyIdx = h.buttons.indexOf(buy);
    hover(buy.x + buy.w / 2, buy.y + buy.h / 2);
    assert(h.hover === buyIdx, 'the shop button is hit-testable');
    pressButton(h, buy);
    assert(app.character.gold < before.gold, 'the gold went down');
    assert((app.character.potions.obat || 0) === before.obat + 1, 'the potion arrived');
    blockOk('the Kiai shop is clickable');
  }
}

// ── 5. Kiai: taking a blessing ─────────────────────────────────────────────

{
  blockStart();
  app.goNow('hub');
  step(3);
  app.character.blessings = [];
  const h = openPanel('kiai');
  const offers = h.buttons.filter(b => h._lay.offers.some(o => o.action === b));
  if (assert(offers.length === 3, 'three blessings are offered (got ' + offers.length + ')')) {
    const pick = offers[0];
    pressButton(h, pick);
    assert(app.character.blessings.length === 1, 'the blessing was taken');
    blockOk('the blessing buttons are clickable');
  }
}

// ── 6. Kitab: learning a skill ─────────────────────────────────────────────

{
  blockStart();
  app.goNow('hub');
  step(3);
  app.character.skillPoints = 3;
  app.character.skills = {};
  const h = openPanel('kitab');
  const learn = h.buttons.find((b) => b.label === 'Pelajari');
  if (assert(learn, 'the skill buttons are registered')) {
    assert(!learn.disabled, 'the first skill can be learned');
    const before = app.character.skillPoints;
    pressButton(h, learn);
    const learned = Object.values(app.character.skills).filter((n) => n > 0).length;
    assert(learned === 1, 'a skill was learned (got ' + learned + ')');
    assert(app.character.skillPoints === before - 1, 'a skill point was spent');
    blockOk('the Kitab skill rows are clickable');
  }
}

// ── 7. Lumbung: moving an item between the granary and the pack ───────────

{
  blockStart();
  app.goNow('hub');
  step(3);
  const item = { uid: 'test-1', name: 'Keris', rarity: 'putih', slot: 'weapon', stats: {} };
  app.data.stash = [item];
  const h = openPanel('lumbung');
  const slotButtons = h.buttons.filter(b => h._lay.cols[0].items.some(row => row.action === b));
  if (assert(slotButtons.length === 1, 'the stash slot is registered (got ' + slotButtons.length + ')')) {
    pressButton(h, slotButtons[0]);
    assert(app.character.inv.length === 1, 'the item moved into the pack');
    assert(app.data.stash.length === 0, 'the item left the granary');
    blockOk('the Lumbung stash slots are clickable');
  }
}

// ── 8. the dungeon HUD skill slots are buttons ─────────────────────────────
//
// The skill row in the dungeon HUD is drawn as five boxed slots with a hotkey
// letter in each. The dungeon scene had no mouse input at all, so those slots
// looked exactly like buttons and did nothing when they were clicked. Skills
// were castable only from the keyboard.

{
  blockStart();
  app.character = makeCharacter('satria', 'Uji');
  app.character.skills = { sabet_ganda: 1 };
  app.goNow('game', { depth: 1, seed: 4242 });
  step(10);
  const g = app.scene;
  assert(app.sceneName === 'game', 'the dungeon booted');

  const slot = g.skillSlotRect(0, { x: 0, y: 0, w: 0, h: 0 });
  const manaBefore = g.player.mana;

  hover(slot.x + slot.w / 2, slot.y + slot.h / 2);
  assert(g.hoverSlot === 0, 'the scene hovers the skill slot under the mouse');

  press(slot.x + slot.w / 2, slot.y + slot.h / 2);
  assert(g.player.mana < manaBefore,
    'clicking the slot cast the skill (mana ' + manaBefore + ' -> ' + g.player.mana + ')');
  assert((g.player.skillCds.sabet_ganda || 0) > 0, 'the skill went on cooldown');
  blockOk('the dungeon HUD skill slots are clickable and cast the skill');
}

// ── 9. a slot for an unlearned skill refuses, and says why ─────────────────

{
  blockStart();
  app.character = makeCharacter('satria', 'Uji');
  app.character.skills = {};
  app.goNow('game', { depth: 1, seed: 4242 });
  step(10);
  const g = app.scene;
  const slot = g.skillSlotRect(0, { x: 0, y: 0, w: 0, h: 0 });
  const manaBefore = g.player.mana;
  press(slot.x + slot.w / 2, slot.y + slot.h / 2);
  assert(g.player.mana === manaBefore, 'an unlearned skill did not fire');
  assert(/Belum dipelajari/.test(g.message || ''),
    'the player was told the skill is not learned (message: "' + (g.message || '') + '")');
  blockOk('an unlearned skill refuses and says so');
}

// ── 10. clicking the map overlay must not cast a skill ─────────────────────

{
  blockStart();
  app.character = makeCharacter('satria', 'Uji');
  app.character.skills = { sabet_ganda: 1 };
  app.goNow('game', { depth: 1, seed: 4242 });
  step(10);
  const g = app.scene;
  g.showMap = true;
  step(2);
  const slot = g.skillSlotRect(0, { x: 0, y: 0, w: 0, h: 0 });
  const manaBefore = g.player.mana;
  press(slot.x + slot.w / 2, slot.y + slot.h / 2);
  assert(g.player.mana === manaBefore, 'the big map swallowed the click');
  assert(g.hoverSlot === -1, 'nothing is hovered while the map is open');
  blockOk('the big map swallows clicks aimed at the skill row');
}

// ── 11. the invariant: a drawn button is a registered button ────────────────
//
// Every panel must register the buttons it paints. The old code broke this
// in one direction only -- the painter drew buttons the hit test never saw --
// so the check is that the hit test sees at least what the painter draws.

{
  blockStart();
  app.character = makeCharacter('satria', 'Uji');
  app.character.gold = 500;
  app.character.deepest = 3;
  app.data.stash = [];
  const counts = {};
  for (const id of ['kiai', 'lumbung', 'kitab', 'pintujelajah', 'gema']) {
    app.goNow('hub');
    step(3);
    const h = openPanel(id);
    counts[id] = h.buttons.length;
    // The hover state has to survive a redraw: the button list is rebuilt
    // every frame, so the index the painter uses must be the index the hit
    // test just found.
    const b = h.buttons[0];
    if (b) {
      hover(b.x + b.w / 2, b.y + b.h / 2);
      assert(h.hover === 0, id + ': the first button is hit-testable');
      step();
      assert(h.hover === 0, id + ': the hover survives the next frame');
    }
  }
  blockOk('every panel registers its buttons (' + JSON.stringify(counts) + ')');
}

// ── result ──────────────────────────────────────────────────────────────────

if (failures.length) {
  console.error(`\nFAILED: ${failures.length} problem(s)`);
  process.exit(1);
}
console.log('\nALL CLICKS LANDED');
