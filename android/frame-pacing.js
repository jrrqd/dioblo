// The simulation stays at 60 Hz. Request high refresh only during active play,
// then use the actual WebView callback intervals to decide whether to blend.
function playing(a) {
  const s=a.scene;
  return !a.orientationPaused && !document.hidden && !a.pending && !a.fade &&
    !a.interface.blocking && (a.sceneName==='hub' ? !s.panel :
      a.sceneName==='game' && !s.showInv && !s.showMap && !s.char.pendingUpgrade && !s.player.dead);
}

export class FramePacing {
  constructor(display=globalThis.DiobloDisplay) {
    this.display=display;
    this.rows=[];
    this.active=false;
    this.reset();
  }

  reset() {
    this.scene=this.floor=null;
    this.rows.length=0;
    this.samples=this.quick=this.slow=this.good=this.late=0;
    this.period=1000/60;
    this.smooth=false;
    this.count=0;
  }

  begin(a,dt) {
    const active=playing(a);
    if(active!==this.active) {
      this.active=active;
      this.reset();
      try { this.display?.active(active); } catch { /* The window may be gone. */ }
    }
    if(!active)return;
    if(dt<=0 || dt>=100){this.reset();return;}
    // Require repeated short intervals. One late callback must not toggle
    // interpolation or cause a large GPU allocation.
    if(dt<13.6) {
      this.quick++;
      this.slow=0;
      if(dt<9.7)this.samples++;
      if(this.quick>=6) {
        this.smooth=true;
        this.period=this.samples>=4?1000/120:1000/90;
        this.quick=this.samples=0;
      }
    } else {
      if(++this.slow===20) {
        this.smooth=false;
        this.rows.length=0;
        this.scene=this.floor=null;
        this.period=1000/60;
        this.quick=this.samples=0;
      }
    }
    if(a.data.settings.lowQuality)return;
    // Keep the HUD at native resolution. Downshift under sustained misses,
    // recover one level only after several seconds of stable delivery.
    const late=dt>this.period*1.35;
    this.late=late?this.late+2:Math.max(0,this.late-1);
    this.good=dt<this.period*1.12?this.good+dt:0;
    if(this.late>=16) {
      a.worldScale=Math.max(1,a.worldScale-.5);
      this.late=this.good=0;
    } else if(this.good>=5000 && a.worldScale<a.maxWorldScale) {
      a.worldScale=Math.min(a.maxWorldScale,a.worldScale+.5);
      this.good=0;
    }
  }

  track(body,x='x',y='y') {
    if(!body || body.dead)return;
    const row=this.rows[this.count] ||= {};
    this.count++;
    row.body=body;
    row.x=x; row.y=y;
    row.fromX=body[x]; row.fromY=body[y];
  }

  capture(a) {
    if(!this.smooth || !playing(a)){this.scene=null;return;}
    const s=a.scene;
    const hub=a.sceneName==='hub';
    this.scene=s;
    this.floor=s.floor;
    this.clock=hub?'t':'floorT';
    this.time=s[this.clock];
    this.count=0;
    this.track(s.cam);
    if(hub)this.track(s,'px','py');
    else {
      this.track(s.player);
      for(const actor of s.enemies) {
        if(Math.abs(actor.x-s.player.x)<20 && Math.abs(actor.y-s.player.y)<20)this.track(actor);
      }
      for(const ally of s.allies)this.track(ally);
      for(const shot of s.projectiles)this.track(shot);
    }
    // Never retain removed actors or a previous dungeon in the pool.
    for(let i=this.count;i<this.rows.length && this.rows[i].body;i++)this.rows[i].body=null;
  }

  canBlend(a) {
    return this.smooth && this.scene===a.scene && this.floor===a.scene.floor && playing(a);
  }

  draw(a,alpha,steps) {
    const s=this.scene, now=s[this.clock];
    // Only interpolate between completed ticks. Snap teleports and new
    // spawns. Restore authoritative values before input, saving or AI.
    let used=0;
    try {
      for(;used<this.count;used++) {
        const r=this.rows[used], b=r.body;
        r.toX=b[r.x]; r.toY=b[r.y];
        const dx=r.toX-r.fromX,dy=r.toY-r.fromY;
        if(!b.dead && dx*dx+dy*dy<1) {
          b[r.x]=r.fromX+dx*alpha;
          b[r.y]=r.fromY+dy*alpha;
        }
      }
      s[this.clock]=this.time+(now-this.time)*alpha;
      a.draw(false);
    } finally {
      s[this.clock]=now;
      while(used) {
        const r=this.rows[--used];
        r.body[r.x]=r.toX;
        r.body[r.y]=r.toY;
      }
    }
    if(steps)a.interface.update();
  }
}
