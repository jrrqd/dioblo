import { needsIntro } from '../intro-manifest.js';
import { getLanguage } from '../i18n.js';
import { COURT, GATE, GOLD, IVORY, backdrop, diamond, lettering, logo, painting, torchlight } from './menu-art.js';

// The GPU path uses the painted atlases directly. Fallback tiles and procedural
// characters already cache on first use, so avoid baking 200 unused tiles here.
export class Loading {
  constructor(app) {
    this.app=app;
    this.t=0;
    this.leaving=false;
    this.progress=0;
    this.destination=needsIntro(app.data.settings)?'intro':'title';
    painting(COURT);
    if(this.destination==='title')painting(GATE);
    this.app.audio.setMusic('title',0);
  }

  update() {
    this.t+=1/60;
    const ready=Boolean(painting(this.destination==='intro'?COURT:GATE));
    this.progress=ready?1:Math.min(.9,this.progress+(.9-this.progress)*.035);
    if(!this.leaving && ((this.t>=.35 && ready) || this.t>=1)) {
      this.leaving=true;
      this.app.go(this.destination);
    }
  }

  draw(ctx) {
    backdrop(ctx,COURT,.45);
    const still=this.app.data.settings.reducedMotion;
    for(const x of [219,293])torchlight(ctx,x,159,this.t,still);
    logo(ctx,88);
    const progress=this.progress;
    ctx.fillStyle='rgba(220,197,154,.4)';
    ctx.fillRect(146,212,188,.7);
    ctx.fillStyle=GOLD;
    ctx.fillRect(146,212,188*progress,.7);
    diamond(ctx,146+188*progress,212,2.5);
    const label=getLanguage()==='en'?'Entering the Kraton':'Memasuki Kraton';
    lettering(ctx,label,240,228,8.5,IVORY);
  }
}
