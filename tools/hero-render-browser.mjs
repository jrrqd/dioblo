// Browser-only integration probe. Open a local capture with ?shot=1, then
// run proveHeroRendering(). Practice owns its character and persistence.
import {dress} from '../src/wardrobe.js';
import {drawPainted} from '../src/painted.js';
import {app} from '../src/main.js';
import {Practice} from '../src/practice.js';
import {Hub} from '../src/scenes/hub.js';
import {CLASSES} from '../src/classes.js';
import {heroFrame,warmHero} from '../src/hero-motion.js';
import {templeRenderer} from '../src/temple-renderer.js';

function check(ok,message){if(!ok)throw new Error(message);}

function checkAttacks(cls,gender){
  const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
  ctx.canvas.width=ctx.canvas.height=144;
  ctx.scale(3,3);
  const images=new Set();
  const state=cls==='dukun'?'cast':'attack';
  for(let n=0;n<8;n++){
    const angle=n*Math.PI/4,dx=Math.sin(angle),dy=Math.cos(angle);
    const face={x:dy+dx/2,y:dy-dx/2};
    const retreat={x:-face.x,y:-face.y};
    const actor={char:{gender},animT:9,swingFace:face,poseSteady:true};
    if(state==='cast')actor.heroCast={face,released:true,age:0};
    const render=(animation,a)=>{
      ctx.clearRect(0,0,48,48);
      check(drawPainted(ctx,cls,animation,0,24,40.8,false,retreat,null,a),cls+' missing attack');
      return ctx.canvas.toDataURL();
    };
    const local=render('attack',actor);
    images.add(local);
    const pose=heroFrame(cls,'attack',0,retreat,actor);
    if(cls==='pesilat')check(pose.dh/48<.85 && pose.dh/48>.75,'Pesilat atlas proportion');
    // The release arrowhead must actually reach the aimed octant.
    if(cls==='pemburu'){
      const vertical=n===0||n===4,sign=n>4?-1:1;
      const reach=n===0?28:n===4?36:35;
      const scale=1.2*pose.dh/48;
      const x=72+scale*((vertical?1:n===2||n===6?10:6)*sign+dx*reach);
      const y=122.4+scale*((n===2||n===6?-59:dy<0?-56:-57)+dy*reach);
      const pixels=ctx.getImageData(Math.round(x)-3,Math.round(y)-3,7,7).data;
      check(pixels.some((v,i)=>i%4===1 && v>210 && pixels[i+2]>95),gender+' arrow '+n);
    }
    const online=render('walk',{char:{gender},poseSteady:true,networkPose:{state,tick:9,...face}});
    check(local===online,cls+' '+gender+' online attack '+n);
  }
  check(images.size===8,cls+' '+gender+' repeated release');
}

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
    checkAttacks(cls,gender);
    const g=new Practice(app,{cls,gender,id:'pocong',returnTo:'title'});
    const p=g.player,face={x:p.faceX,y:p.faceY};
    const idle=dress(heroFrame(cls,'idle',0,face,p),p.char);
    const hub={char:p.char,cam:g.cam,px:p.x,py:p.y,anim:'idle',animT:0,faceX:face.x,faceY:face.y};
    observed=null;Hub.prototype.drawPlayer.call(hub,ctx);
    check(observed?.[0]===idle.sheet,cls+' '+gender+' wrong hub idle');
    check(p.useSkill(0),cls+' first skill refused');
    const pose=dress(heroFrame(cls,'cast',p.frame,{x:p.faceX,y:p.faceY},p),p.char);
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
