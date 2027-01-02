// Pemburu only. All measurements are in 80-unit pose space, before mirroring.
let art=null,loading;
export function warmRimba(){
  if(typeof document==='undefined'||typeof Image==='undefined')return Promise.resolve(false);
  if(!loading)loading=new Promise(resolve=>{
    const img=new Image();
    img.onload=()=>{if(img.width===512&&img.height===512)art=img;resolve(!!art)};
    img.onerror=()=>resolve(false);
    img.src=new URL('../assets/painted/rimba.webp',import.meta.url).href;
  });
  return loading;
}
export function rimbaReady(){return !!art}
export function rimbaBow(item){
  return !!art && ['panah','panah_rimba'].includes(item?.base);
}
function patch(g,src,x,y,w,h){
  g.drawImage(art,...src,x,y,w,h);
}
const batik=[392,204,56,83],flower=[392,390,55,53];
function panel(g,path,src,...rect){
  g.save();g.clip(new Path2D(path));patch(g,src,...rect);g.restore();
}
export function rimbaCoat(g,s,female,length){
  const {row,set,col,legs,hipX}=s;
  const rear=row>=3;
  const stride=set==='travel'?[0,-1,.3,1,-.3][col]:0;
  const sway=set==='battle'?[0,-.12,.18,.1,0][col]:set==='cast'?[0,.06,.1,.05,0][col]:0;
  // Let the painted shading show through the leather.
  g.save();g.globalAlpha=row===2?.63:.89;
  const h=Math.max(9,length);
  g.save();
  g.scale(1,h/20);
  if(!rear){
    // Leave the drawn forearm above the breastplate.
    const top=set==='battle'&&s.shot?-13:set==='cast'&&col===0?-12:-19;
    g.save();g.beginPath();g.rect(-12,top,24,20);g.clip();
    panel(g,'M-9 -19 Q0 -16 9 -19 L6 -2 L0 0 L-7 -2Z',
      female?[279,245,93,84]:[135,257,113,82],-9,-19,18,18);
    g.restore();
    if(top===-19){
      g.save();if(female)g.scale(-1,1);
      panel(g,'M-12 -16 Q-10 -24 3 -19 L7 -19 Q-2 -17 -12 -13Z',[272,396,84,47],-12,-22,20,10);
      patch(g,flower,3,-21,5,5);g.restore();
    }
  }else{
    panel(g,'M-8 -13 L8 -20 L10 -15 L-7 -9Z',[272,396,84,47],-9,-20,20,12);
  }
  g.restore();
  g.restore();
  // Fan each half of the split cloth toward its own leg.
  for(const side of [-1,1]){
    g.save();g.scale(side,1);
    const foot=legs.length===4?legs[side===1?2:0]:hipX;
    const spread=Math.min(.44,Math.max(-.1,side*(foot-hipX)*.024));
    const trail=s.fallen?0:set==='evade'?[.32,.48,.25,-.18][col]:stride*.14+sway;
    g.rotate(-spread+side*trail);
    g.globalAlpha=.86;
    g.fillStyle='#160f0bbb';
    g.fill(new Path2D('M1 0 L7 0 L9 11 L3 15Z'));
    panel(g,'M1 0 L7 -1 L8 10 L3 14Z',batik,1,-1,7,15);
    g.restore();
  }
  patch(g,[116,396,146,49],-8,-3,16,4.8);
}
export function rimbaSandal(g){
  panel(g,'M-3 4 L2 3 L4 6 L-3 7Z',[432,48,76,50],-3,3,7,4);
  panel(g,'M-2.9 -2 L2.8 -1 L2.4 3 L-2.5 2Z',[432,48,76,50],-3,-2,6,5);
  g.strokeStyle='#e5bd70';g.lineWidth=.58;
  g.beginPath();g.moveTo(-2.5,1);g.lineTo(2.4,-1.5);g.stroke();
}
export function rimbaPendant(g,v,item,s){
  const swing=s.fallen?0:({travel:[0,-1,0,1,0],battle:[0,-.6,.65,.4,0],
    cast:[0,.25,.55,-.25,0],evade:[.9,1.35,.7,-.7]})[s.set][s.col];
  const amulet=item.base.startsWith('jimat');
  g.save();
  g.translate(0,v-5);g.rotate(swing*.19);g.translate(0,5-v);
  g.beginPath();g.moveTo(-4,v-5);g.quadraticCurveTo(-3,v-1,0,v);
  g.quadraticCurveTo(3,v-1,4,v-5);
  g.strokeStyle='#2b190f';g.lineWidth=1.25;g.stroke();
  g.strokeStyle='#d5ad6d';g.lineWidth=.6;g.stroke();
  g.fillStyle='#170d09b0';g.beginPath();g.ellipse(.45,v+2,1.8,2.6,0,0,Math.PI*2);g.fill();
  if(amulet)patch(g,flower,-2,v-1,4,4);
  else patch(g,[352,0,70,96],-1.7,v-1,3.4,4.8);
  if(item.base.includes('_')){
    g.fillStyle=item.base.endsWith('_ro')?'#8fc1bd':'#ac4b32';
    g.beginPath();g.arc(0,v+1,.95,0,Math.PI*2);g.fill();
  }
  g.restore();
}
export function rimbaRing(g){
  g.fillStyle='#261506';g.beginPath();g.ellipse(0,.25,1.8,1,0,0,Math.PI*2);g.fill();
  patch(g,[432,0,76,34],-1.6,-.8,3.2,1.6);
  g.fillStyle='#fff0bd';g.fillRect(-.94,-.7,.8,.68);
}
export function rimbaHeld(g,part){
  if(part.buckler){
    // Side views show the leather rim and strap, not a paper-thin disc.
    const edge=part.aspect<.6?3:1;
    g.fillStyle='#2b1a0e';g.beginPath();g.ellipse(edge,1,8.6,8.5,0,0,Math.PI*2);g.fill();
    g.fillStyle='#765131';g.beginPath();g.ellipse(edge,.2,8,8.1,0,0,Math.PI*2);g.fill();
    patch(g,[116,0,196,196],-8.6,-8.6,17.2,17.2);
    if(part.item.trialRelic==='garuda'||part.item.legendary==='tameng_garuda'){
      // Keep Garuda's swept feathers inside the hide rim, even in profile.
      for(const side of [-1,1]){
        g.save();g.scale(side,1);
        for(let i=0;i<3;i++){
          g.save();g.translate(0,i*1.6);g.rotate(.1*i);
          const wing=new Path2D('M0 0 Q4 -1 6.6 -5 Q6 -1 1 1.5Z');
          g.lineWidth=.65;g.strokeStyle='#371906';g.stroke(wing);
          g.fillStyle=['#ffdc89','#bf8839','#90602c'][i];g.fill(wing);g.restore();
        }
        g.restore();
      }
      g.fillStyle='#521707';g.fill(new Path2D('M0 -3 L2 0 L0 4 L-2 0Z'));
      g.fillStyle='#ffb752';g.fill(new Path2D('M0 -2 L1 0 L0 2 L-1 0Z'));
    }
    for(const side of [-1,1]){
      g.save();g.rotate(side*.83);patch(g,[432,48,76,50],-1,-8.7,2,2.1);g.restore();
    }
    return;
  }
  // The roots bend inward with tension. Keep the string on the two nocks.
  const {draw,release,row}=part;
  const purwo=part.item.trialRelic==='purwo'||part.item.legendary==='busur_alas_purwo';
  const plain=!purwo&&part.item.base==='panah';
  if(!draw&&!release)g.scale(part.pose.side,part.pose.depth);
  const half=draw?22:25;
  // Register the nock under the drawing fingers on the painted bracer.
  const pull=draw?[12,20,25,18,13][row]:7;
  const notch=draw?[1,-1,-2.6,1,0][row]:0;
  g.save();g.scale(-1,1);
  if(plain){
    g.beginPath();g.moveTo(6.7,-half*.89);g.bezierCurveTo(-7,-half*.65,1,-5,0,0);
    g.bezierCurveTo(1,5,-7,half*.65,6.7,half*.89);
    g.lineWidth=2.3;g.strokeStyle='#351f10';g.stroke();
    g.lineWidth=1.45;g.strokeStyle='#895431';g.stroke();
    g.lineWidth=.48;g.strokeStyle='#d6ab73';g.stroke();
    for(const side of [-1,1]){
      g.save();g.scale(1,side);g.translate(-1.5,half*.47);
      g.rotate(-.28);g.fillStyle='#4a301c';g.fillRect(-1.4,-1.5,2.8,3);
      g.fillStyle='#d3b17c';g.fillRect(-1.3,-1,2.6,.65);g.restore();
    }
  }else patch(g,[0,0,108,480],-6,-half,13.5,half*2);
  if(purwo){
    // The inlay follows the inner curve of the E02 recurve texture.
    for(const sign of [-1,1]){
      g.save();g.scale(1,sign*half/25);
      g.beginPath();g.moveTo(0,3);g.bezierCurveTo(2,7,-5,9,-2,13);
      g.quadraticCurveTo(0,16,4,19);
      g.strokeStyle='#143526';g.lineWidth=2.1;g.stroke();
      g.strokeStyle=draw?'#d1ffa7':'#71d092';g.lineWidth=.88;g.stroke();
      g.translate(-2.5,11);
      g.fillStyle='#b2ff9a';g.fill(new Path2D('M0 -2 L1.5 0 L0 2 L-1.5 0Z'));
      g.restore();
    }
  }
  g.fillStyle='#362219';g.fillRect(-1.15,-3,2.3,6);
  g.fillStyle='#d4a466';for(const y of [-3,2.4])g.fillRect(-1.4,y,2.8,.75);
  g.restore();
  g.beginPath();g.moveTo(-6.75,-half*.885);g.lineTo(-pull,notch);g.lineTo(-6.75,half*.885);
  g.lineWidth=.44;g.strokeStyle=purwo?'#afffc8':draw?'#dfc799':'#ceb994ad';g.stroke();
  if(!draw&&!release)return;
  const tip=release?(row===4?15:24):10;
  g.strokeStyle=purwo?'#c4ffb3':'#a87a48';g.lineWidth=1;
  g.beginPath();g.moveTo(-pull,notch);g.lineTo(tip,0);g.stroke();
  // Barred fletching on the same axis as the shaft.
  g.save();g.translate(-pull,notch);g.rotate(Math.atan2(-notch,tip+pull));
  for(const sign of [-1,1]){
    g.save();g.scale(1,sign);
    g.fillStyle=purwo?'#a3ebbc':'#ead5a0';
    g.fill(new Path2D('M0 0 L-1 1.6 L4 1.6 L7 0Z'));
    g.fillStyle='#65432d';g.fillRect(1,.2,.7,1.4);g.fillRect(3,.2,.55,1.4);
    g.restore();
  }
  g.restore();
  g.translate(tip,0);g.rotate(-Math.PI/2);
  if(plain){
    g.fillStyle='#d8ceab';g.fill(new Path2D('M-1.6 -1 L0 4 L1.6 -1Z'));return;
  }
  if(purwo){
    g.fillStyle='#6df4a351';g.fill(new Path2D('M0 5 L-2 -1 L0 -21 L2 -1Z'));
  }
  const glow=g.createRadialGradient(0,1,0,0,1,5);
  glow.addColorStop(0,'#bbfd6799');glow.addColorStop(1,'#96dd5000');
  g.fillStyle=glow;g.fillRect(-5,-4,10,10);
  patch(g,[321,0,24,84],-1.6,-2,3.2,6);
}

// Move the extended arm with the bow. Source attacks are painted aiming
// right even in the north and south rows. Use the same octants as combat.
export function aimRimba(part){
  const {row,x,y}=part;
  if(row===2)return;
  const shoulder=row===0||row===4?3:7;
  const theta=part.angle*Math.PI/180;
  const reach=Math.max(10,x-shoulder)*(row===0||row===4?.8:1);
  part.arm={shoulder,x,y,reach};
  part.x=shoulder+reach*Math.cos(theta);
  part.y=y+reach*Math.sin(theta);
}

// Split once on a cache miss. Return the limb with its fingers and ring
// intact so the caller can layer it behind the torso on rear-facing shots.
export function splitRimbaArm(body,u,left,top,arm){
  const {shoulder,x,y}=arm;
  const limb=document.createElement('canvas');
  limb.width=Math.ceil((x-shoulder+6)*u);limb.height=Math.ceil(12*u);
  const g=limb.getContext('2d');
  g.drawImage(body,(left-shoulder+2)*u,(top-y+6)*u);
  const c=body.getContext('2d');
  c.save();c.setTransform(u,0,0,u,-left*u,-top*u);
  // Follow the outside of the shoulder down to the taper at the waist.
  const edge=shoulder===3?9:10;
  c.globalCompositeOperation='destination-out';
  c.beginPath();c.moveTo(edge-2,y-11);
  c.bezierCurveTo(edge+4,y-3,edge-3,y+3,edge,y+11);
  c.lineTo(x+8,y+11);c.lineTo(x+8,y-11);c.closePath();c.fill();
  c.restore();
  return limb;
}

// Alternate coats share the Rimba belt and batik scale. Tint only the
// fitted leather so the underpainting still defines limbs and drapery.
export function hunterLeather(g,s,length,dark){
  const rear=s.row>=3;
  const h=Math.max(8,length);
  g.save();
  const collar=s.shot||s.set==='cast'&&s.col===0?.61:.89;
  g.scale(1,h/20);
  g.beginPath();
  g.moveTo(-8,-20*collar);g.quadraticCurveTo(0,-14*collar,8,-20*collar);
  g.lineTo(6,-1);g.lineTo(0,1);g.lineTo(-6,-1);g.closePath();g.clip();
  g.globalAlpha=rear?.55:.85;
  patch(g,[272,396,84,47],-9,-20,18,21);
  const tint=g.createLinearGradient(-7,0,7,0);
  tint.addColorStop(0,'#160f0d');
  tint.addColorStop(.5,dark?'#882d26':'#926537');
  tint.addColorStop(1,'#201611');
  g.globalAlpha=rear?.36:.56;g.fillStyle=tint;g.fillRect(-9,-20,18,22);
  g.globalAlpha=.8;g.lineWidth=.65;g.strokeStyle='#c2975b';
  g.beginPath();g.moveTo(-8,-17);g.lineTo(0,-10);g.lineTo(8,-17);g.stroke();
  g.restore();
  g.save();
  g.globalAlpha=.9;
  patch(g,[116,396,146,49],-8,-3,16,4.8);
  for(const dir of [-1,1]){
    g.save();g.scale(dir,1);
    const trailing=s.fallen?0:s.set==='evade'?[.23,.35,.21,-.14][s.col]:
      s.set==='travel'?[0,-.15,.04,.15,-.04][s.col]:0;
    g.rotate(-.11+trailing*dir);
    const flap=new Path2D('M2 1 L7 0 L9 9 L4 12Z');
    g.clip(flap);patch(g,batik,1,0,9,13);
    g.globalAlpha=.42;g.fillStyle=dark?'#711818':'#643f21';g.fill(flap);
    g.restore();
  }
  g.restore();
}
export function hunterClasp(g,s){
  // Local origin at the crown. Keep the face clear on front views.
  g.save();
  g.translate(s.row===4?1:-1,-4);
  g.beginPath();g.moveTo(-5,1);g.quadraticCurveTo(-1,-2,5,0);
  g.strokeStyle='#301d10';g.lineWidth=1.6;g.stroke();
  g.strokeStyle='#c2985d';g.lineWidth=.57;g.stroke();
  patch(g,flower,-4.5,-2.1,4.2,4.2);
  g.restore();
}
