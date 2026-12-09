// These moves reuse the existing circle and lane warnings. The same record
// sets the pack's readiness budget and the attack's actual windup.
import { Projectile } from './entities/projectile.js';
import { clearLane } from './creature-tactics.js';

const swipe={kind:'swipe',origin:true,radius:1.5,windup:.39,color:'#ffc080'};
const bite={kind:'bite',origin:true,radius:1.4,windup:.36,color:'#ff9aa5',drain:.4};
const stone={kind:'stone',range:5.1,radius:1.16,windup:1.06,color:'#ffb974',rest:5.5};
const roll={kind:'roll',range:3.9,width:.76,travel:.9,speed:6.75,windup:1.02,color:'#ffd779',rest:4.4};
const shadow={kind:'shadow',range:2.42,radius:1.04,windup:.81,color:'#eda9ff',rest:4};
const snare={kind:'snatch',origin:true,radius:1.9,windup:.84,color:'#9fdedb'};

export function creatureSpecial(e,distance) {
  const ready=!(e.altReady>e.game.floorT);
  switch(e.type) {
    case 'tuyul':return swipe;
    case 'jenglot':return bite;
    case 'genderuwo':return ready && distance>1.85 ? stone : null;
    case 'keong_emas':return ready && distance>1.55 ? roll : null;
    case 'sintren':return ready ? shadow : null;
    case 'wewe_gombel':return snare;
    default:return null;
  }
}

// The two spectral shots leave on separate beats, each following a line
// already shown at the start of the cast. No real-time timers survive pause.
export class EchoShot extends Projectile {
  constructor(game,options) {
    super(game,options);
    this.delay=.19;
  }
  update(dt) {
    const waiting=Math.min(this.delay,dt);
    this.delay-=waiting;
    if(dt>waiting)super.update(dt-waiting);
  }
}

// Pull only on a successful hit. Stop short of the enemy and never cross a
// corner. No hidden stun or post-hit lockout prevents the hero from dodging.
export function drawCloser(e) {
  const g=e.game,p=g.player;
  const dx=e.x-p.x,dy=e.y-p.y;
  const d=Math.sqrt(dx*dx+dy*dy);
  const length=Math.min(.62,d-.64);
  if(length<=0 || !clearLane(g.floor,e.x,e.y,p.x,p.y))return;
  const steps=Math.ceil(length/.12);
  for(let i=0;i<steps;i++)g.moveEntity(p,dx*length/(steps*d),dy*length/(steps*d));
  g.combatVfx.emit('bolt',e.x,e.y,{to:p,color:'#9fdedb',life:.21});
}

export function stoneFlight(e) {
  const c=e.cast;
  if(e.wind>.28 || c.inFlight || !c.marks.length)return;
  const target=c.marks[0];
  c.inFlight=true;
  e.game.combatVfx.emit('wake',e.x,e.y,{
    angle:Math.atan2(c.dy,c.dx),radius:Math.hypot(target.x-e.x,target.y-e.y),
    color:c.color,life:.28,
  });
}
