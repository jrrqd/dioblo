import { aimVector } from './precision-aim.js';
import { Controller } from './gamepad.js';
// DIOBLO — Loka Kadhaton · input.
//
// Keyboard + mouse for desktop, a simple drag/tap scheme for touch. Actions
// are named rather than key-coded so scenes never care about physical keys.

const KEYMAP = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
  Space: 'attack', KeyJ: 'attack',
  KeyZ: 'skill1', KeyX: 'skill2', KeyC: 'skill3', KeyV: 'skill4', KeyB: 'skill5',
  ShiftLeft: 'dash', ShiftRight: 'dash',
  KeyF: 'interact', KeyQ: 'potion',
  KeyI: 'inventory', KeyM: 'map', Tab: 'map',
  Escape: 'menu', KeyP: 'menu',
  Digit1: 'belt1', Digit2: 'belt2', Digit3: 'belt3', Digit4: 'belt4',
  Enter: 'confirm',
};

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.down = new Set();
    this.justPressed = new Set();
    this.justReleased = new Set();
    this.mouse = { x: 0, y: 0, inside: false };
    this.clicked = false;
    this.rightClicked = false;
    this.wheel = 0;
    this.anyPressed = false;
    this.isTouch = false;
    this.touch = { active: false, mx: 0, my: 0, originX: 0, originY: 0, action: false };
    this.enabled = true;
    this.gameplay = false;
    this.pointerActions = new Map();
    this.stickId = null;

    this.pad = new Controller();
    this.focused = true;
    this._bind();
  }

  _bind() {
    window.addEventListener('keydown', (e) => {
      const a = KEYMAP[e.code];
      if (a) this.pad.relinquish();
      // Tab must not move focus; the game uses it for the map.
      if (e.code === 'Tab' || e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
      if (!a) return;
      if (!this.down.has(a)) this.justPressed.add(a);
      this.down.add(a);
      this.anyPressed = true;
    });

    window.addEventListener('keyup', (e) => {
      const a = KEYMAP[e.code];
      if (!a) return;
      this.down.delete(a);
      this.justReleased.add(a);
    });

    // Losing focus must release everything, otherwise the player walks
    // forever into a wall after alt-tabbing.
    window.addEventListener('blur', () => { this.focused=false; this.reset(); });
    window.addEventListener('focus', () => { this.focused=true; });
    window.addEventListener('gamepaddisconnected', e => {
      if (e.gamepad.index===this.pad.index) this.pad.disconnect(this);
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.reset(); });

    const toLocal = (e) => {
      const r = this.canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - r.left) / r.width) * 480,
        y: ((e.clientY - r.top) / r.height) * 270,
      };
    };

    this.canvas.addEventListener('pointermove', (e) => {
      this.pad.relinquish();
      const p = toLocal(e);
      if (e.pointerType === 'touch') {
        this.isTouch = true;
        const stick=this.aimStick;
        if (stick?.id===e.pointerId && this.gameplay) {
          const dx=p.x-stick.x,dy=p.y-stick.y;
          // A touch alone never attacks. Once engaged, a smaller inner
          // dead zone prevents flicker as the thumb changes direction.
          if(Math.hypot(dx,dy)>(stick.vector?5:9)){
            if(!stick.vector){
              if(!this.isDown('attack') && !this.pressed('attack'))stick.trigger={};
              this.pressPointer(e.pointerId,'attack');
            }
            stick.vector=aimVector(dx,dy);
            if(stick.trigger)stick.trigger.vector=stick.vector;
          }else if(stick.vector){
            stick.vector=null;
            this.releaseAction(e.pointerId);
            this.cancelAimPress();
          }
        }
        if (this.touch.active && this.stickId === e.pointerId) {
          this.touch.mx = p.x; this.touch.my = p.y;
          if (Math.hypot(p.x-this.touch.originX,p.y-this.touch.originY)>8) this.hubTap=false;
        }
        return;
      }
      this.isTouch = false;
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.mouse.inside = true;
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      this.pad.relinquish();
      const p = toLocal(e);
      if (e.pointerType === 'touch') {
        this.isTouch = true;
        this.mouse.inside = false;
        e.preventDefault();
        try { this.canvas.setPointerCapture?.(e.pointerId); } catch { /* A cancelled pointer may already be gone. */ }
        if ((this.gameplay || this.hubWalk) && p.x < 180 && this.stickId === null) {
          this.stickId = e.pointerId;
          this.hubTap = !!this.hubWalk;
          Object.assign(this.touch, { active: true, originX: p.x, originY: p.y, mx: p.x, my: p.y });
        } else if (this.gameplay && p.x>=240 && !this.aimStick) {
          this.aimStick={id:e.pointerId,x:p.x,y:p.y,vector:null};
        } else if (!this.gameplay) {
          Object.assign(this.mouse, p, { inside: true });
          this.clicked = true;
        }
        this.anyPressed = true;
        return;
      }
      this.isTouch = false;
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.mouse.inside = true;
      if (e.button === 0) { this.clicked = true; if (this.gameplay && (this.fullWorldInput || p.y < 220)) this.pressPointer(e.pointerId, 'attack'); }
      if (e.button === 2) this.rightClicked = true;
      this.anyPressed = true;
    });

    const release = (e) => {
      if (e.type==='pointerup' && this.hubWalk && this.hubTap && this.stickId===e.pointerId) {
        const p=toLocal(e);
        if (Math.hypot(p.x-this.touch.originX,p.y-this.touch.originY)<=8) {
          Object.assign(this.mouse,p,{inside:true});
          this.clicked=true;
        }
      }
      if(e.type==='pointerup' && this.aimStick?.id===e.pointerId && this.aimStick.trigger && this.pressed('attack'))
        this.flickAim=this.aimStick.vector;
      this.releasePointer(e.pointerId,e.type!=='pointerup');
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    this.canvas.addEventListener('lostpointercapture', release);

    this.canvas.addEventListener('pointerleave', e => {
      // Touch pointers leave immediately on release. Keep that tap available
      // for the next simulation tick, including a quick tap between frames.
      if(e.pointerType!=='touch' || !this.clicked)this.mouse.inside=false;
    });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    this.canvas.addEventListener('wheel', (e) => { this.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
  }

  pressPointer(id, action) {
    if (!this.isDown(action)) this.justPressed.add(action);
    this.pointerActions.set(id, action);
    this.anyPressed = true;
  }

  releaseAction(id) {
    const action = this.pointerActions.get(id);
    this.pointerActions.delete(id);
    if (action && !this.isDown(action)) this.justReleased.add(action);
  }

  cancelAimPress() {
    // The hero may already have buffered this press during recovery.
    // Cancel only this gesture, leaving other held attack controls intact.
    const stick=this.aimStick;
    if(!stick?.trigger)return;
    stick.trigger.cancelled=true;
    stick.trigger=null;
    if(!this.isDown('attack'))this.justPressed.delete('attack');
  }

  releasePointer(id,cancelled=true) {
    this.releaseAction(id);
    if(this.aimStick?.id===id){
      if(cancelled)this.cancelAimPress();
      this.aimStick=null;
    }
    if (this.stickId === id) { this.stickId = null; this.touch.active = false; }
  }

  cancelSticks() {
    if(this.aimStick)this.releasePointer(this.aimStick.id);
    if(this.stickId!==null)this.releasePointer(this.stickId);
    this.flickAim=null;
  }

  get manualAim() {
    return this.aimStick?.vector || this.flickAim || (this.pad.active ? this.pad.aim : null);
  }

  get gamepadActive() { return this.pad.active; }

  update(app) {
    if (app && this.focused && !document.hidden) this.pad.update(app,this);
  }

  reset() {
    this.pad.reset();
    this.cancelSticks();
    this.down.clear(); this.justPressed.clear(); this.justReleased.clear();
    this.pointerActions.clear(); this.touch.active = false; this.stickId = null;
    this.clicked = false; this.rightClicked = false;
  }

  hasLocalAction(a) {
    if (this.down.has(a)) return true;
    for (const action of this.pointerActions.values()) if (action===a) return true;
    return false;
  }
  isDown(a) { return this.pad.held.has(a) || this.hasLocalAction(a); }
  pressed(a) { return this.justPressed.has(a); }
  released(a) { return this.justReleased.has(a); }

  // Movement vector, normalised. Touch uses a virtual stick from the touch
  // origin; the keyboard uses the arrow keys.
  moveVector() {
    let x = 0, y = 0;
    if (this.down.has('left')) x -= 1;
    if (this.down.has('right')) x += 1;
    if (this.down.has('up')) y -= 1;
    if (this.down.has('down')) y += 1;
    if (this.touch.active) {
      const dx = this.touch.mx - this.touch.originX;
      const dy = this.touch.my - this.touch.originY;
      const len = Math.hypot(dx, dy);
      if (len > 8) { x = dx / len; y = dy / len; }
    }
    if (!x && !y && this.pad.active && this.pad.move.strength) return this.pad.move;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { x, y };
  }

  endFrame() {
    this.flickAim=null;
    this.justPressed.clear();
    this.justReleased.clear();
    this.clicked = false;
    this.rightClicked = false;
    this.wheel = 0;
    this.anyPressed = false;
  }
}
