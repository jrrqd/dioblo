// Browser-only integration probe. Open a local capture with ?shot=1, then
// run proveHeroRendering(). Practice owns its character and persistence.
import {app} from '../src/main.js';
import {Practice} from '../src/practice.js';
import {Hub} from '../src/scenes/hub.js';
import {CLASSES} from '../src/classes.js';
import {heroFrame,warmHero} from '../src/hero-motion.js';
import {templeRenderer} from '../src/temple-renderer.js';

function check(ok,message){if(!ok)throw new Error(message);}

export async function proveHeroRendering(){
  const renderer=templeRenderer();
  check(renderer,'WebGL context required for this integration probe');
  const ctx=document.createElement('canvas').getContext('2d');
  ctx.canvas.width=480;ctx.canvas.height=270;
  const drawImage=ctx.drawImage.bind(ctx);
  const receiver={simple:true,steady:true,contact(){},outline:[],hiddenHero:new Map()};
  let observed;
  ctx.drawImage=(...args)=>{if(args.length===9)observed=args;return drawImage(...args);};
  const rows=[];
  for(const cls of Object.keys(CLASSES))for(const gender of ['male','female']){
    const pages=await warmHero(cls,gender);
    check(pages.length===4&&pages.every(Boolean),cls+' '+gender+' loading');
    const g=new Practice(app,{cls,gender,id:'pocong',returnTo:'title'});
    const p=g.player,face={x:p.faceX,y:p.faceY};
    const idle=heroFrame(cls,'idle',0,face,p);
    const hub={char:p.char,cam:g.cam,px:p.x,py:p.y,anim:'idle',animT:0,faceX:face.x,faceY:face.y};
    observed=null;Hub.prototype.drawPlayer.call(hub,ctx);
    check(observed?.[0]===idle.sheet,cls+' '+gender+' wrong hub idle');
    check(p.useSkill(0),cls+' first skill refused');
    const pose=heroFrame(cls,'cast',p.frame,{x:p.faceX,y:p.faceY},p);
    check(pose.key.startsWith('cast-'+cls+(gender==='female'?'-female':'')+':'),pose.key);
    observed=null;p.draw(ctx,g.cam);
    check(observed?.[0]===pose.sheet && observed[1]===pose.sourceX && observed[2]===pose.sourceY,pose.key+' Canvas rectangle');
    const batches=new Map();
    receiver.outline.length=0;receiver.hiddenHero.clear();
    renderer.addCharacter.call(receiver,[],batches,p,cls,0,true);
    const geometry=batches.get(pose.sheet);
    check(geometry?.length===60,pose.key+' WebGL actor geometry');
    check(Math.abs(geometry[3]-(pose.sourceX+.5)/pose.sheet.width)<1e-8,pose.key+' WebGL U coordinate');
    check(Math.abs(geometry[4]-(pose.sourceY+.5)/pose.sheet.height)<1e-8,pose.key+' WebGL V coordinate');
    rows.push({cls,gender,frame:pose.index});
  }
  return rows;
}
