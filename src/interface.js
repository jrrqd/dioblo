import { t, getLanguage, setLanguage } from './i18n.js';
import { CODEX } from './data/lore.js';
import { MONSTERS } from './data/monsters.js';
import { drawPainted } from './painted.js';
import { drawCell } from './art.js';
import { navigationIcon } from './navigation-icons.js';
import { itemName, charStats } from './items.js';
import { CLASSES, makeCharacter } from './classes.js';
import { offers, grantUpgrade } from './run-upgrades.js';
import { assets, loadAllAssets } from './painted.js';

const node = (tag, text, cls) => {
  const el = document.createElement(tag);
  if (text !== undefined) { el.textContent = t(text); el.dataset.i18n = text; }
  if (cls) el.className = cls;
  return el;
};
const button = (label, fn) => {
  const el = node('button', label); el.type = 'button';
  el.addEventListener('click', fn); return el;
};
export class Interface {
  constructor(app) {
    this.app = app;
    this.available = typeof document.querySelector === 'function';
    if (!this.available) return;
    this.root = node('div', undefined, 'game-interface'); document.body.appendChild(this.root);
    this.tools = node('nav', undefined, 'game-tools'); this.tools.setAttribute('aria-label', 'Navigasi permainan'); this.root.appendChild(this.tools);
    for (const [label, action] of [['Tas', 'inventory'], ['Peta', 'map'], ['Kraton', 'menu']]) {
      this.tools.appendChild(this.navigationButton(label, action, () => app.input.justPressed.add(action), {inventory:'I',map:'M',menu:'Esc'}[action]));
    }
    this.recoverButton = button('Ambil barang (F)', () => app.input.justPressed.add('interact'));
    this.tools.appendChild(this.navigationButton('Pengaturan', 'settings', () => { this.settingsOpen = !this.settingsOpen; this.signature = ''; app.input.reset(); }));
    this.tools.appendChild(this.recoverButton);
    this.panel = node('section', undefined, 'game-panel'); this.panel.setAttribute('role', 'dialog'); this.panel.setAttribute('aria-modal', 'true'); this.root.appendChild(this.panel);
    this.controls = node('div', undefined, 'touch-controls'); this.root.appendChild(this.controls);
    for (const [label, action] of [['Serang', 'attack'], ['Dash', 'dash'], ['Obat', 'potion'], ['Roh', 'belt2'], ['Peta', 'map'], ['I', 'skill1'], ['II', 'skill2'], ['III', 'skill3'], ['IV', 'skill4'], ['V', 'skill5']]) {
      const el = node('button', label); el.type = 'button'; el.dataset.action = action;
      el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { /* Pointer was cancelled. */ } app.input.pressPointer(e.pointerId, action); });
      for (const event of ['pointerup','pointercancel','lostpointercapture']) el.addEventListener(event, e => app.input.releasePointer(e.pointerId));
      this.controls.appendChild(el);
    }
    this.hint = node('div', undefined, 'tutorial-hint'); this.root.appendChild(this.hint);
    this.rotate = node('div', 'Putar perangkat ke posisi landscape untuk menjelajah Kadhaton.', 'rotate-hint'); this.root.appendChild(this.rotate);
    this.assetNotice = node('div', undefined, 'asset-notice'); this.root.appendChild(this.assetNotice);
  }
  navigationButton(label, key, action, shortcut) {
    const el = button('', action); delete el.dataset.i18n; el.className = 'nav-medallion';
    el.dataset.label = label; el.dataset.shortcut = shortcut || ''; el.setAttribute('aria-label', t(label)); el.title = t(label) + (shortcut ? ' (' + shortcut + ')' : '');
    const icon = node('img'); icon.src = navigationIcon(key); icon.alt = ''; icon.setAttribute('aria-hidden', 'true');
    icon.width = 32; icon.height = 32; icon.draggable = false;
    el.append(icon, node('span', label === 'Pengaturan' ? 'Setelan' : label, 'nav-label'));
    return el;
  }
  get blocking() { return !!this.settingsOpen; }
  update() {
    if (!this.available) return;
    const a = this.app, g = a.scene, game = a.sceneName === 'game';
    const touch = a.input.isTouch || window.matchMedia('(pointer: coarse)').matches;
    const dead = game && !!g.deathSummary;
    const bestiary = a.sceneName === 'hub' && g.panel === 'gema';
    const mode = this.settingsOpen ? 'settings' : bestiary ? 'bestiary' : dead ? 'death' : game && g.char.pendingUpgrade ? 'upgrade' : game && g.showInv ? 'inventory' : '';
    this.tools.hidden = !game || !!mode;
    this.controls.hidden = !game || !!mode || g.showMap || !touch;
    this.recoverButton.hidden = !game || !g.nearbyDroppedItem();
    this.panel.hidden = !mode;
    this.panel.classList.toggle('primbon', mode === 'bestiary');
    a.input.gameplay = game && !mode && !g.showMap && !g.player.dead;
    if(this.language !== getLanguage()) {
      this.language = getLanguage();this.signature='';this.tutorialIndex=-1;this.assetState='';
      for(const el of this.root.querySelectorAll('[data-i18n]'))el.textContent=t(el.dataset.i18n);
      for(const el of this.tools.querySelectorAll('[data-label]')) {el.setAttribute('aria-label',t(el.dataset.label));el.title=t(el.dataset.label)+(el.dataset.shortcut?' ('+el.dataset.shortcut+')':'');}
      this.tools.setAttribute('aria-label',t('Navigasi permainan'));
    }
    const sig = mode + ':' + this.language + ':' + (this.bestiaryId || '') + ':' + (g.char?.inv || []).map(x=>x.uid).join(',') + ':' + JSON.stringify(g.char?.equipped || {}) + ':' + (g.char?.pendingUpgrade || false);
    if (sig !== this.signature) {
      this.signature = sig; if(mode) a.input.reset(); this.panel.replaceChildren();
      if (mode === 'inventory') this.inventory(g);
      if (mode === 'death') this.death(g);
      if (mode === 'upgrade') this.upgrade(g);
      if (mode === 'settings') this.settings();
      if (mode === 'bestiary') this.bestiary(g);
    }
    if(mode === 'bestiary') this.drawBestiary(g);
    this.assetNotice.hidden = !assets.error && assets.ready;
    if (!this.assetNotice.hidden && this.assetState !== assets.status) {
      this.assetState = assets.status; this.assetNotice.replaceChildren(node('span', assets.error ? 'Aset painted gagal dimuat. Mode klasik aktif. ' : `Memuat aset painted ${assets.completed}/${assets.total}... `));
      if (assets.error) this.assetNotice.appendChild(button('Coba lagi', () => loadAllAssets()));
    }
    const tutorial = game && g.depth === 1 && !a.data.settings.tutorialDone && !mode;
    this.hint.hidden = !tutorial;
    if (tutorial) {
      const ch = g.char; ch.tutorial ||= {};
      const t = ch.tutorial;
      const steps = [t.move, t.attack, t.dash, t.skill, t.equip];
      const i = steps.findIndex(x => !x);
      if (i === -1) { a.data.settings.tutorialDone = true; a.persist(); return; }
      const lines = touch ? ['Geser sisi kiri untuk bergerak.', 'Tahan Serang untuk menyerang.', 'Ketuk Dash untuk menghindar.', 'Pelajari jurus di Kitab, lalu ketuk I-V.', 'Ambil loot, buka Tas, lalu Pasang.'] : ['WASD untuk bergerak.', 'Tahan J / Spasi / mouse untuk menyerang.', 'Shift untuk dash.', 'Pelajari jurus di Kitab, lalu tekan Z-X-C-V-B.', 'Ambil loot, tekan I, lalu Pasang.'];
      if (this.tutorialIndex !== i || this.tutorialTouch !== touch) {
        this.tutorialIndex = i; this.tutorialTouch = touch;
        this.hint.replaceChildren(node('span', `${i + 1}/5 - ${lines[i]}`), button('Lewati', () => { a.data.settings.tutorialDone = true; a.persist(); }));
      }
    }
    if (!this.controls.hidden) for (const el of this.controls.children) {
      const idx = Number(el.dataset.action.replace('skill','')) - 1;
      if (el.dataset.action.startsWith('skill') && game) {
        const id = CLASSES[g.char.cls].skills[idx]; const cd = g.player.skillCds[id] || 0;
        const label=`${idx+1}${cd > 0 ? ' / '+Math.ceil(cd)+'s' : ''}`;
        if(el.textContent!==label)el.textContent=label;
        el.disabled = !(g.char.skills[id] > 0) || cd > 0;
      }
    }
  }
  heading(title, detail) { this.panel.appendChild(node('h2', title)); if (detail) this.panel.appendChild(node('p', detail, 'muted')); }
  inventory(g) {
    this.heading('Lumbung Bawaan', `${g.char.inv.length}/20 barang - ${g.char.gold} koin`);
    this.panel.appendChild(button('Tutup', () => { g.showInv = false; this.app.input.reset(); }));
    const list = node('div', undefined, 'inventory-list'); this.panel.appendChild(list);
    const before = charStats(g.char);
    for (const item of g.char.inv) {
      const row = node('article', undefined, 'item-row'); row.dataset.rarity = item.rarity;
      row.appendChild(node('h3', itemName(item)));
      row.appendChild(node('p', `${item.rarity} / level ${item.ilvl} / ${{weapon:'Senjata',offhand:'Tangan kiri',chest:'Baju',legs:'Celana',helm:'Kepala',amulet:'Kalung',ring:'Cincin'}[item.slot]||item.slot}`));
      const wearable = Object.hasOwn(g.char.equipped, item.slot);
      if (wearable) {
        const equipped = g.char.equipped[item.slot];
        row.appendChild(node('p', 'Terpasang: ' + (equipped ? itemName(equipped) : 'Kosong'), 'muted'));
        const after = charStats({ ...g.char, equipped: { ...g.char.equipped, [item.slot]: item } });
        for (const [key, name] of [['dmgMin','Damage min'],['dmgMax','Damage max'],['dmgPct','Damage %'],['armor','Armor'],['maxHp','HP'],['maxMana','Roh'],['critChance','Kritis %']]) {
          const delta = Math.round((after[key]-before[key])*10)/10;
          if (delta) row.appendChild(node('span', `${name} ${delta>0?'+':''}${delta}  `, delta>0?'positive':'negative'));
        }
        row.appendChild(node('div', undefined, 'item-actions'));
        row.appendChild(button('Pasang', () => {
          const i = g.char.inv.indexOf(item); if (i < 0) return;
          g.char.inv.splice(i,1); if (equipped) g.char.inv.push(equipped);
          g.char.equipped[item.slot] = item; g.player.refreshStats();
          g.player.hp = Math.min(g.player.hp,g.player.stats.maxHp); g.player.mana = Math.min(g.player.mana,g.player.stats.maxMana);
          (g.char.tutorial ||= {}).equip = true; this.app.persist(); this.signature = '';
        }));
      }
      row.appendChild(button('Buang ke lantai', () => { g.dropInventory(item); this.signature = ''; }));
      list.appendChild(row);
    }
    if (!g.char.inv.length) list.appendChild(node('p', 'Tas kosong. Cari pusaka di dungeon.'));
  }
  upgrade(g) {
    this.heading('Pilih Warisan Run', 'Satu pilihan. Berlaku sampai karakter gugur. Penguat yang sama dapat ditumpuk.');
    for (const offer of offers(g.char)) this.panel.appendChild(button(`${offer.name} - ${offer.desc}`, () => { grantUpgrade(g, offer.id); this.signature=''; this.app.input.reset(); }));
  }
  death(g) {
    const r = g.deathSummary;
    this.heading('Kisahmu Tercatat', `${r.name} - ${CLASSES[r.cls].name}`);
    this.panel.appendChild(node('p', `Gugur oleh ${r.cause}. Lantai ${r.deepest} / ${r.kills} musuh / ${Math.floor(r.time/60)}m ${Math.floor(r.time%60)}s.`));
    this.panel.appendChild(node('p', 'Warisan: ' + (r.upgrades.map(id=>offers({cls:r.cls}).find(x=>x.id===id)?.name || id).join(', ') || 'Belum ada')));
    this.panel.appendChild(button('Mulai lagi - ' + CLASSES[r.cls].name, () => {
      this.app.character = makeCharacter(r.cls, r.name); this.app.go('hub'); this.app.input.reset();
    }));
    this.panel.appendChild(button('Pilih kelas lain', () => this.app.go('classSelect')));
    this.panel.appendChild(button('Menu utama', () => this.app.go('title')));
  }
  bestiary(g) {
    const masthead=node('header',undefined,'primbon-masthead');
    const title=node('div');title.append(node('span','Arsip Kadhaton','primbon-eyebrow'),node('h2','Gema — Primbon Roh'),node('p','Catatan dari balik batas manusia.'));
    const close=button('Tutup',()=>{g.closePanel();this.signature='';this.app.input.reset();});close.className='primbon-close';masthead.append(title,close);this.panel.appendChild(masthead);
    const ids=Object.keys(MONSTERS); if(!ids.includes(this.bestiaryId))this.bestiaryId=ids[0];
    const layout=node('div',undefined,'bestiary-layout');
    const list=node('nav',undefined,'bestiary-list'); list.setAttribute('aria-label',t('Catatan Hantu'));
    list.appendChild(node('h3','Daftar Roh'));
    for(const [i,id] of ids.entries()) {const b=button('',()=>{this.bestiaryId=id;this.signature='';});delete b.dataset.i18n;b.append(node('span',String(i+1).padStart(2,'0'),'primbon-index'),node('span',MONSTERS[id].name));b.setAttribute('aria-pressed',String(id===this.bestiaryId));list.appendChild(b);}
    const detail=node('article',undefined,'bestiary-detail');const entry=CODEX[this.bestiaryId],monster=MONSTERS[this.bestiaryId];
    const folio=node('div',undefined,'primbon-folio');folio.append(node('span','Catatan Hantu'),node('span',String(ids.indexOf(this.bestiaryId)+1).padStart(2,'0')+' / '+ids.length));detail.append(folio,node('h3',monster.name));
    this.previewCanvas=node('canvas',undefined,'bestiary-preview');this.previewCanvas.width=440;this.previewCanvas.height=320;
    this.previewCanvas.setAttribute('role','img');this.previewCanvas.setAttribute('aria-label',t('Animasi')+': '+monster.name);detail.appendChild(this.previewCanvas);
    const controls=node('div',undefined,'bestiary-animation');
    for(const [state,label] of [['idle','Diam'],['walk','Berjalan'],['attack','Menyerang']]) {const b=button(label,()=>{this.previewState=state;for(const c of controls.children)c.setAttribute('aria-pressed',String(c===b));});b.setAttribute('aria-pressed',String((this.previewState||'walk')===state));controls.appendChild(b);}
    detail.appendChild(controls);detail.appendChild(node('p','Asal: '+(entry?.region||monster.source),'muted'));detail.appendChild(node('p',entry?.lore||'','primbon-lore'));
    const pages=node('footer',undefined,'primbon-pages');const turn=delta=>{this.bestiaryId=ids[(ids.indexOf(this.bestiaryId)+delta+ids.length)%ids.length];this.signature='';};pages.append(button('← Sebelumnya',()=>turn(-1)),node('span','Gema · Loka Kadhaton'),button('Berikutnya →',()=>turn(1)));detail.appendChild(pages);
    layout.append(list,detail);this.panel.appendChild(layout);
    if(this.app.data.cakra?.length){this.panel.appendChild(node('h3','Cakra'));for(const r of this.app.data.cakra.slice(0,6))this.panel.appendChild(node('p',r.name+' · '+CLASSES[r.cls]?.name+' · L'+r.deepest));}
  }
  drawBestiary(g) {
    if(!this.previewCanvas)return;
    const ctx=this.previewCanvas.getContext('2d');ctx.clearRect(0,0,440,320);ctx.save();ctx.scale(2,2);
    const glow=ctx.createRadialGradient(110,100,4,110,100,85);glow.addColorStop(0,'#d8be86');glow.addColorStop(1,'#b69b66');ctx.fillStyle=glow;ctx.fillRect(0,0,220,160);
    ctx.strokeStyle='#79603d';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(110,140,52,12,0,0,Math.PI*2);ctx.stroke();
    const reduced=this.app.data.settings.reducedMotion;const state=reduced?'idle':this.previewState||'walk';const frame=reduced?0:Math.floor(g.t*8)%8;
    if(!drawPainted(ctx,this.bestiaryId,state,frame,110,141,false,null,112)){ctx.translate(110,141);ctx.scale(3,3);drawCell(ctx,this.bestiaryId,state,frame,0,0);}
    ctx.restore();
  }
  settings() {
    this.heading('Pengaturan');
    const s = this.app.data.settings;
    const languageLabel = node('label', undefined, 'language-select');languageLabel.appendChild(node('span','Bahasa'));
    const select = node('select'); select.setAttribute('aria-label','Bahasa / Language');
    for(const [value,label] of [['id','Bahasa Indonesia'],['en','English']]){const option=node('option');option.textContent=label;option.value=value;select.appendChild(option);}
    select.value=getLanguage();select.addEventListener('change',()=>{s.language=select.value;setLanguage(select.value);this.app.persist();this.signature='';});
    languageLabel.appendChild(select);this.panel.appendChild(languageLabel);
    for (const [key,label] of [['reducedMotion','Kurangi guncangan dan kilatan'],['lowQuality','Kualitas ringan'],['muted','Matikan suara']]) {
      const b = button(`${label}: ${s[key]?'Aktif':'Nonaktif'}`, () => { s[key]=!s[key]; this.app.audio.setMuted(!!s.muted); this.app.persist(); this.app.resize(); this.signature=''; }); this.panel.appendChild(b);
    }
    this.panel.appendChild(button('Tutup', () => { this.settingsOpen=false; this.signature=''; this.app.input.reset(); }));
  }
}
