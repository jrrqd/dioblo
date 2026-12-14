import { aimVector } from './precision-aim.js';
// W3C standard layout. Menus use the same actions as keyboard or pointer input.
const COMBAT = [
  'attack', 'dash', 'interact', 'skill5', 'skill1', 'skill2', 'skill3', 'skill4',
  'menu', 'settings', null, null, 'potion', 'belt2', 'inventory', 'map',
];
const DPAD = ['up','down','left','right'];
const BUTTON = {confirm:1, back:2, interact:4, start:1<<9, inventory:1<<14};

let policyBlocked = false;
function standardController() {
  if (policyBlocked || !globalThis.navigator?.getGamepads) return null;
  try {
    for (const pad of navigator.getGamepads()) {
      if (pad?.connected && pad.mapping==='standard') return pad;
    }
  } catch (error) {
    // A blocked frame cannot gain access until its document is reloaded.
    if (error.name==='SecurityError') policyBlocked=true;
  }
  return null;
}

function direction(mask,x,y) {
  for (let i=0;i<4;i++) if (mask & (1<<(12+i))) return DPAD[i];
  if (Math.max(Math.abs(x),Math.abs(y))<.52) return '';
  if (Math.abs(x)>Math.abs(y)) return x<0 ? 'left' : 'right';
  return y<0 ? 'up' : 'down';
}

const delta = dir => !dir ? 0 : dir==='up'||dir==='left' ? -1 : 1;

export class Controller {
  constructor() {
    this.held = new Set();
    this.move = {x:0,y:0,strength:0};
    this.mask = 0;
    this.index = null;
    this.mode = '';
    this.active = false;
    this.selected = 0;
    this.direction = '';
    this.repeat = 0;
  }

  reset() {
    // Keep the last sampled mask. A held confirm must never choose the first
    // item in a newly opened dialog or turn into an attack after it closes.
    this.held.clear();
    this.aim=null;
    this.move.x=this.move.y=this.move.strength=0;
  }

  relinquish() {
    this.active=false;
    this.clearFocus();
  }

  clearFocus() {
    if (this.focused) {
      this.focused.style.outline=this.oldOutline;
      this.focused.blur();
      this.focused=null;
    }
  }

  disconnect(input) {
    this.relinquish();
    this.index=null;
    this.mask=0;
    this.direction='';
    this.mode='';
    for (const action of this.held) if (!input.hasLocalAction(action)) input.justReleased.add(action);
    this.reset();
    this.lastPlayer=null;
  }

  update(app,input) {
    const pad=standardController();
    if (!pad) {
      if (this.index!==null) this.disconnect(input);
      return;
    }
    if (this.index!==pad.index) {
      this.disconnect(input);
      this.index=pad.index;
    }

    let mask=0;
    for (let i=0;i<16;i++) if (pad.buttons[i]?.pressed) mask|=1<<i;
    const taps=mask & ~this.mask;
    const released=this.mask & ~mask;
    this.mask=mask;
    for (let i=0;i<16;i++) {
      const action=COMBAT[i];
      if (released & (1<<i) && this.held.delete(action) && !input.hasLocalAction(action)) {
        input.justReleased.add(action);
      }
    }

    const x=pad.axes[0]||0, y=pad.axes[1]||0;
    const length=Math.hypot(x,y);
    const rx=pad.axes[2]||0,ry=pad.axes[3]||0;
    const aiming=Math.hypot(rx,ry)>.28;
    if (taps || length>.22 || aiming) {
      if (!this.active) {
        app.audio?.unlock?.();
        this.active=true;
        input.isTouch=false;
      }
      input.mouse.inside=false;
      input.anyPressed=true;
    }
    if (!this.active || !app.scene || app.pending) return;

    const scene=app.scene, ui=app.interface;
    const dialog=ui?.panel && !ui.panel.hidden && ui.signature;
    const hubPanel=app.sceneName==='hub' && scene.panel;
    const party=app.sceneName==='online' && scene.controls?.party.open;
    const mode=dialog ? 'dialog:'+ui.signature.split(':')[0] :
      hubPanel ? 'station:'+hubPanel : scene.showMap ? 'map' : party?'party':app.sceneName;
    if (mode!==this.mode) {
      this.mode=mode;
      this.clearFocus();
      this.selected=0;
      // D-pad right also opens the map. Ignore that held direction until
      // release so a single press never selects an objective by accident.
      this.waitForNeutral=Boolean((mode==='map' || mode==='party' || (dialog && !taps)) && direction(mask,x,y));
      this.reset();
    }
    this.rumble(pad,scene,app.data.settings);
    const navigating=mode!=='game' && mode!=='hub' && mode!=='online';
    const dir=navigating ? direction(mask,x,y) : '';
    if (!dir) this.waitForNeutral=false;
    const changed=dir!==this.direction;
    this.direction=dir;
    const step=dir && !this.waitForNeutral && (changed || --this.repeat<=0) ? dir : '';
    if (step) this.repeat=changed?22:8;

    if (mode==='dialog:tree') {
      if(taps & (BUTTON.back | (1<<10)))ui.tree.close();
      else if(step)ui.tree.move(step);
      else if(taps & BUTTON.confirm)ui.tree.confirm();
      return;
    }
    if (dialog) {
      this.dialog(ui.panel,taps,step,mode);
      return;
    }
    if (hubPanel) {
      this.station(scene,input,taps,step);
      return;
    }
    if (mode==='party') {
      // Browsing the roster must not consume a potion or drop the ward.
      if(taps & (BUTTON.back|BUTTON.inventory))scene.controls.party.open=false;
      else this.dialog(scene.controls.roster,taps,step,mode);
      return;
    }
    if (mode==='map') {
      if(step==='left'||step==='right')input.justPressed.add(step);
      if (taps & (BUTTON.back|BUTTON.confirm)) input.justPressed.add('map');
      return;
    }
    if (navigating) {
      if (mode==='classSelect') {
        // Keep confirmation modals on the normal A/B path. Start only
        // requests a new run and can never approve a replacement.
        if (!scene.confirming && !scene.editor) {
          if (taps & BUTTON.start) input.justPressed.add('beginRun');
          if (taps & BUTTON.interact) input.justPressed.add('randomName');
          if (taps & (1<<3)) input.justPressed.add('toggleGender');
          if (taps & (1<<4)) input.justPressed.add('previousClass');
          if (taps & (1<<5)) input.justPressed.add('nextClass');
        }
      }
      if (step) input.justPressed.add(step);
      if (taps & BUTTON.confirm) input.justPressed.add('confirm');
      if (taps & BUTTON.back) input.justPressed.add('menu');
      return;
    }

    const strength=Math.max(0,Math.min(1,(length-.20)/.80));
    this.move.strength=strength;
    this.move.x=length ? x/length*strength : 0;
    this.move.y=length ? y/length*strength : 0;
    if((taps & (1<<10)) && ui?.tree && !ui.tree.button.hidden){
      ui.tree.open();return;
    }
    if (mode==='hub') {
      if (taps & (BUTTON.confirm|BUTTON.interact)) input.justPressed.add('interact');
      return;
    }
    if(mode==='online' && scene.watching){
      if(taps & (BUTTON.start|BUTTON.back))input.justPressed.add('menu');
      if(taps & (1<<14))input.justPressed.add('left');
      if(taps & (1<<15))input.justPressed.add('right');
      return;
    }
    if(mode==='online' && (taps & (BUTTON.start|BUTTON.back)) && scene.player?.dead)input.justPressed.add('menu');
    this.aim=aiming?aimVector(rx,ry):null;
    if (scene.char?.pendingUpgrade || scene.player?.dead || scene.showInv) return;
    if(mode==='online' && taps&BUTTON.start){input.justPressed.add('menu');return;}
    if (taps & BUTTON.start && ui.available) {
      ui.settingsOpen=true;
      ui.signature='';
      input.reset();
      return;
    }
    for (let i=0;i<COMBAT.length;i++) {
      const action=COMBAT[i];
      if (!action || action==='settings' || !(taps & (1<<i))) continue;
      if (!input.isDown(action)) input.justPressed.add(action);
      this.held.add(action);
    }
  }

  dialog(panel,taps,step,mode) {
    const guide=mode==='dialog:bestiary';
    const layoutChanged=guide && (this.guideW!==window.innerWidth || this.guideH!==window.innerHeight);
    if (mode==='party' || !this.focused?.isConnected || layoutChanged || (guide && this.controls?.some(el=>!el.isConnected || el.disabled || el.tabIndex<0))) {
      const selector='button:not(:disabled), select:not(:disabled), input[type=range]:not(:disabled)';
      this.controls=Array.from(panel.querySelectorAll(guide?selector+', summary':selector));
      if(guide) {
        // The creature index roves as one stop. Compact layouts use a native
        // select; the hidden counterpart must never receive controller focus.
        this.controls=this.controls.filter(el=>el.tabIndex>=0 && el.getClientRects().length);
        this.guideW=window.innerWidth;
        this.guideH=window.innerHeight;
        const active=this.controls.indexOf(document.activeElement);
        if(active>=0)this.selected=active;
      }
    }
    const controls=this.controls;
    if (!controls.length) return;
    if ((taps & BUTTON.back) || (mode==='dialog:inventory' && taps & BUTTON.inventory) ||
        (mode==='dialog:settings' && taps & BUTTON.start)) {
      controls.find(el=>el.dataset.i18n==='Tutup')?.click();
      return;
    }
    this.selected=Math.min(this.selected,controls.length-1);
    const current=controls[this.selected];
    if(guide && current.closest('.bestiary-list') && (step==='left'||step==='right')) {
      const next=step==='left' ? current.previousElementSibling || current.parentElement.lastElementChild :
        current.nextElementSibling || current.parentElement.firstElementChild;
      next.click();
      this.clearFocus();
      next.focus({preventScroll:true});
      return;
    }
    if(current.type==='range' && (step==='left' || step==='right')) {
      current.value=String(Number(current.value)+5*delta(step));
      current.dispatchEvent(new Event('input',{bubbles:true}));
      return;
    }
    const picker=current.tagName==='SELECT';
    if (picker && (step==='left' || step==='right' || taps & BUTTON.confirm)) {
      const count=current.options.length;
      for(let n=0;n<count;n++){
        current.selectedIndex=(current.selectedIndex+(delta(step)||1)+count)%count;
        if(!current.options[current.selectedIndex].disabled)break;
      }
      current.dispatchEvent(new Event('change',{bubbles:true}));
      return;
    }
    this.selected=(this.selected+delta(step)+controls.length)%controls.length;
    const target=controls[this.selected];
    if (target!==this.focused) {
      this.clearFocus();
      this.focused=target;
      this.oldOutline=target.style.outline;
      target.style.outline='2px solid #ffe4a4';
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'nearest',inline:'nearest'});
    }
    if (taps & BUTTON.confirm) {
      target.click();
      if(guide && (target.closest('.guide-switch') || target!==document.activeElement))this.clearFocus();
    }
  }

  station(scene,input,taps,step) {
    if (taps & (BUTTON.back|BUTTON.interact)) {
      input.justPressed.add('menu');
      return;
    }
    if (!scene.buttons.length) scene.layoutPanel();
    const buttons=scene.buttons.filter(b=>!b.disabled && b.action);
    if (!buttons.length) return;
    this.selected=(this.selected+delta(step)+buttons.length)%buttons.length;
    const button=buttons[this.selected];
    let center=button.y+button.h/2;
    if (button.blessing) {
      const shift=center-Math.min(167,Math.max(105,center));
      scene.blessingScroll+=shift;
      center-=shift;
    }
    input.mouse.x=button.x+button.w/2;
    input.mouse.y=center;
    input.mouse.inside=true;
    if (taps & BUTTON.confirm) input.clicked=true;
  }

  rumble(pad,scene,settings) {
    const player=scene.player;
    const actuator=pad.vibrationActuator;
    if (!player || !actuator?.playEffect || settings.reducedMotion) return;
    const perfect=scene.perfectDodgeT||0;
    const same=this.lastPlayer===player;
    const hurt=same && player.hurtT>this.hurt;
    const dodge=same && perfect>this.perfect;
    const dash=same && player.dashT>this.dash;
    this.hurt=player.hurtT;
    this.perfect=perfect;
    this.dash=player.dashT;
    this.lastPlayer=player;
    if (!hurt && !dodge && !dash) return;
    try {
      actuator.playEffect('dual-rumble',{
        duration:hurt ? 115 : dodge ? 75 : 34,
        strongMagnitude:hurt ? .52 : dodge ? .22 : 0,
        weakMagnitude:dodge ? .62 : .25,
      })?.catch(()=>{});
    } catch { /* Optional actuator support varies by platform. */ }
  }
}
