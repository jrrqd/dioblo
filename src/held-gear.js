import {dukunPose,dukunParts,dukunReady,drawDukun} from './dukun-gear.js';
import {satriaParts,satriaPose,drawSatria} from './satria-gear.js';
import {carryPose,backMount,handTool,aimTube,toolProjection} from './hunter-carry.js';
import {rimbaReady,rimbaBow,rimbaHeld,aimRimba,splitRimbaArm} from './rimba.js';
import {hunterSockets} from './hunter-sockets.js';
// Hand offsets in the painter's 80-unit coordinate system. Rows run from
// facing the viewer to facing away. The renderer mirrors the finished pose.

const rad=Math.PI/180;
const gold='#ba8545',dark='#231619',ivory='#ecc989';
const tints={biru:'#64cbff',kuning:'#ffcb55',merah:'#ff653e'};
function path(g,points,ink,width){
  g.beginPath();
  for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
  if(width){g.lineWidth=width;g.strokeStyle=ink;g.stroke();}
  else {g.closePath();g.fillStyle=ink;g.fill();}
}
function disc(g,x,y,r,color){
  g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=color;g.fill();
}
function shield(g,gear){
  const jewel=tints[gear.rarity]||'#5dc5b9';
  const brass=g.createLinearGradient(-15,-12,13,16);
  for(const [u,c] of [[0,'#572d17'],[.26,ivory],[.48,gold],[.75,'#693214'],[1,gold]])brass.addColorStop(u,c);
  disc(g,0,0,16,dark);disc(g,0,0,15,brass);disc(g,0,0,13,'#221b17');
  disc(g,0,0,11.6,'#57301d');
  for(let i=0;i<12;i++){
    g.rotate(Math.PI/6);
    path(g,[0,-12,2,-7,0,-4,-2,-7],i%2?brass:'#986630');
    disc(g,0,-14,.7,ivory);
  }
  if(gear.trialRelic==='garuda'||gear.legendary==='tameng_garuda'){
    // Swept feathers stay inside the shield bounds even in profile.
    for(const side of [-1,1]){
      g.save();g.scale(side,1);
      for(let i=0;i<4;i++){
        const y=i*2.7-10;
        path(g,[2,3+i,12-i,y,10-i,y+4,3,7+i],i%2?gold:ivory);
      }
      g.restore();
    }
    path(g,[-3,2,0,13,3,2],'#e9a53a');
  }
  disc(g,0,0,6,dark);disc(g,0,0,5,brass);disc(g,0,0,3,'#192931');
  path(g,[0,-3,2.3,0,0,3,-2.3,0],jewel);disc(g,-.7,-1,.7,'#ffffef');
}
function paint(g,item,active){
  const id=item.base;
  const accent=({panah_rimba:'#93ff8e',keris_gelap:'#fa475a',tongkat_ro:'#74ecff'})[id]||tints[item.rarity]||ivory;
  const shaft=(a,b,w=3)=>{
    path(g,[a,0,b,0],dark,w+1.6);
    path(g,[a,0,b,0],'#99522a',w);
    path(g,[a,-w*.24,b,-w*.24],gold,.85);
    for(const x of [a+1,a+3,b-4,b-2])path(g,[x,-w*.54,x,w*.54],ivory,.85);
  };
  g.lineJoin=g.lineCap='round';
  const relic=item.trialRelic||item.legendary;
  if(id==='tameng'){shield(g,item);return;}
  if(relic==='naga'||relic==='keris_naga_sasra'){
    // Keris Naga Sasra: ancient golden serpentine 7-luk blade with ember veins & Naga hilt.
    shaft(-7,5);
    const edge=[5,0,10,-5,15,-1,20,-4,25,0,30,-3,37,-1,28,3,22,1,16,4,11,1,6,5];
    path(g,edge,dark,3.2);path(g,edge,'#a83214');
    path(g,edge.slice(0,14),'#ffe38a',1.7);
    path(g,[5,0,10,-2,15,1,20,-1,25,1,30,-1,36,-1],'#ff9638',1.6);
    path(g,[3,-8,9,-1,4,7,6,0],gold,2.2);
    disc(g,6,0,1.8,'#ff5e28');disc(g,5.5,-.6,.8,ivory);
    return;
  }
  if(relic==='guntur'||relic==='tombak_guntur'){
    // Tombak Guntur: engraved bronze & gold thunder spear with arcing lightning filaments.
    shaft(-24,33,3.2);
    path(g,[50,0,33,-5.5,29,0,33,5.5],dark,2.2);
    path(g,[49,0,33,-4.5,30,0,33,4.5],'#c4923e');
    path(g,[49,0,33,-4.5,30,0],'#ffe89c');
    path(g,[31,-4,26,-8,22,-3,28,0,22,3,26,8,31,4],gold,1.6);
    path(g,[2,3,8,-4,15,3,22,-4,29,2],'#7eefff',1.2);
    path(g,[2,3,8,-4,15,3,22,-4,29,2],'#e8fcff',.55);
    disc(g,31,0,1.9,'#63e6ff');
    return;
  }
  if(relic==='purwo'||relic==='busur_alas_purwo'){
    // Busur Alas Purwo: ancient twisting banyan-root bow with emerald spirit energy.
    const curve=[-10,-26,-6,-20,-1,-17,3,-9,0,0,3,9,-1,17,-6,20,-10,26];
    path(g,[-10,-26,active?-20:-10,0,-10,26],'#b8ffca',.85);
    path(g,curve,dark,4.6);path(g,curve,'#3c5429',3.0);path(g,curve,'#7eff9b',1.2);
    for(const sign of [-1,1]){
      path(g,[-2,sign*6,5,sign*15,-1,sign*13],'#684323',1.6);
      disc(g,1,sign*11,1.6,'#8affab');
    }
    if(active){
      path(g,[-20,0,21,0],dark,2.2);path(g,[-20,0,21,0],'#caffd4',1.1);
      path(g,[26,0,17,-2.6,19,0,17,2.6],'#68ff96');
    }
    return;
  }
  if(relic==='kidul'||relic==='tongkat_nyai_roro_kidul'){
    // Tongkat Nyai Roro Kidul: oceanic royal staff with jade pearl & turquoise wave crown.
    shaft(-40,23,3.1);
    for(const d of [-1,1]){
      path(g,[18,0,25,8*d,35,6*d,40,2*d,35,1*d],gold,2.1);
      path(g,[22,3*d,29,6*d,36,4*d],'#5cf0e4',.95);
    }
    disc(g,31,0,6,'#0c333b');
    disc(g,31,0,4.6,'#38d9cc');
    disc(g,32,-1.2,1.9,'#d6fffa');
    return;
  }
  if(id.startsWith('panah')){
    const curve=[-9,-25,-7,-21,-1,-18,2,-10,0,0,2,10,-1,18,-7,21,-9,25];
    path(g,[-9,-25,active?-19:-9,0,-9,25],'#e6cda6',.65);
    path(g,curve,dark,4);path(g,curve,'#a15a23',2.7);path(g,curve,accent,1);
    for(const sign of [-1,1])path(g,[0,sign*7,6,sign*17,0,sign*14],gold);
    if(active){
      path(g,[-19,0,20,0],dark,2);path(g,[-19,0,20,0],ivory,1);
      path(g,[24,0,17,-2,18,0,17,2],accent);
    }
  }else if(id==='cakra'){
    disc(g,5,0,12,dark);disc(g,5,0,11,gold);disc(g,5,0,7,'#623623');
    g.translate(5,0);
    for(let i=0;i<8;i++){g.rotate(Math.PI/4);path(g,[6,1,12,-2,14,4,10,1],accent);}
    disc(g,0,0,4,gold);disc(g,0,0,2,accent);
  }else if(id==='gada'){
    shaft(-5,23,4);
    disc(g,26,0,9,dark);disc(g,26,0,7,'#87644c');
    for(const sign of [-1,1])path(g,[19,0,23,sign*8,32,sign*6,35,0],gold,2);
    path(g,[18,0,26,-3,37,0,26,3],gold);disc(g,26,0,2,accent);
  }else if(id==='sumpit'){
    shaft(-8,30,2.7);path(g,[28,-2,31,0,28,2],accent);
  }else if(id.startsWith('tongkat')){
    shaft(-40,24);
    for(const d of [-1,1])path(g,[19,0,26,6*d,35,4*d,38,d],gold,2);
    disc(g,30,0,5,'#412839');path(g,[23,0,30,-4,36,0,30,4],accent);disc(g,31,-1,1.5,'#fffbd8');
  }else if(id==='tombak'){
    shaft(-23,33);
    path(g,[48,0,32,-4,29,0,32,4],dark);
    path(g,[47,0,32,-3,31,0,32,3],'#76949c');path(g,[47,0,32,-3,31,0],accent);
    path(g,[30,0,26,6,18,8,23,4],'#b02821');
  }else{
    const blade=id==='belati'?[4,0,8,-3,22,0,8,3]:[4,0,8,-4,12,-1,17,-2,22,0,29,-1,22,2,17,1,12,3,8,2];
    shaft(-6,5);
    path(g,blade,dark,2);path(g,blade,id==='keris_gelap'?'#77263c':'#92adb8');
    path(g,blade.slice(0,id==='belati'?6:12),accent,1.3);
    path(g,[3,-5,6,-2,4,5],gold,2);
  }
}

function hunterGear(s,e){
  const parts=[];
  const {row,x,y,angle,shot}=s;
  const pose=carryPose(s);
  if(e.weapon){
    const bow=e.weapon.base.startsWith('panah');
    // The rear travel painting of the male archer has no visible bow.
    const nativeBow=bow && !s.missingBow;
    const aim=[90,45,0,-45,-90][row];
    const tool=!bow&&['sumpit','gada'].includes(e.weapon.base);
    const club=e.weapon.base==='gada';
    // Keep the recovery outside the torso instead of swinging across the legs.
    const recovery=club?[47,36,23,-12,-41][row]:[42,27,9,-22,-45][row];
    const bearing=!shot?pose.shaft:s.col===3?recovery:club&&s.col===1?aim-32:aim;
    if(rimbaBow(e.weapon)){
      const draw=shot&&s.col===1,release=shot&&s.col===2;
      const turn=draw||release?aim:pose.turn;
      parts.push({item:e.weapon,x,y,angle:turn,behind:row>=3,rimba:true,row,draw,release,pose});
      if(draw||release)aimRimba(parts[0]);
    }else{
      const part={item:e.weapon,x,y,angle:bow?angle:bearing,behind:row>=3,
        active:shot && s.col!==3,nativeBow,tool,club,pose,row};
      if(tool&&shot&&s.col<3){
        if(club)aimRimba(part);
        else aimTube(part,s);
      }
      parts.push(part);
    }
  }
  if(e.offhand){
    const buckler=rimbaReady()&&e.offhand.base==='tameng';
    parts.push({item:e.offhand,...backMount(s,pose),scale:.6,buckler});
  }
  return parts;
}

export function loadout(p,ch,sockets){
  const e=ch.equipped;
  if(ch.cls==='pesilat'||(!e.weapon&&!e.offhand))return [];
  if(ch.cls==='dukun'&&dukunReady())return dukunParts(sockets||dukunPose(p,ch),e);
  if(ch.cls==='satria')return satriaParts(sockets||satriaPose(p,ch),e);
  if(ch.cls==='pemburu')return hunterGear(sockets||hunterSockets(p,ch),e);
  const i=p.index??Number(p.key.split(':')[3])*5,row=Math.floor(i/5),col=i%5;
  const combat=p.key.startsWith('battle-'),cast=p.key.startsWith('cast-');
  const travel=p.key.startsWith('travel-'),female=ch.gender==='female';
  const up=row>=3,side=row===2;
  const parts=[];
  const id=e.weapon?.base;
  if(id){
    let x=female?[-14,-9,2,13,14][row]:[15,14,12,11,14][row];
    let y=-48,angle=-87,behind=row===4,erase;
    if(cast||combat){
      x=up?-17:16;y=-47;
      if(female){x=up?20:-15;y=-53;}
    }
    if(!female && !cast && !combat && !up)erase='staff';
    if((cast||combat) && (up||side)){
      x=up?-10:-8;y=-43;angle=-110;behind=true;
    }
    if(travel && col)angle+=[0,-5,0,5,0][col];
    parts.push({item:e.weapon,x,y,angle,behind,active:false,erase,row,col});
  }
  if(e.offhand){
    const back=cast||id==='gada'||id==='tombak'||id?.startsWith('panah');
    const x=back?[-12,-14,-12,-8,0][row]:[16,16,-11,-13,-14][row];
    parts.push({item:e.offhand,x:!back && (ch.cls==='dukun'&&!female)?-x:x,y:(back?-51:-39)+(travel&&col%2?-2:0),
      angle:0,behind:back?row<3:row>=3,aspect:side?.67:1});
  }
  return parts;
}

// Crop only protruding marks outside the painted hand. Never cut through
// the torso of a front-facing or foreshortened pose.
export function equipLayer(p,body,parts){
  if(parts[0]?.nativeBow)parts=parts.slice(1);
  if(!parts.length)return {sheet:body,sourceX:0,sourceY:0,sw:body.width,sh:body.height};
  const u=body.height*.4/p.dh;
  const left=-body.width*p.pivotX/u,top=-body.height*p.pivot/u;
  let x0=left,x1=left+body.width/u,y0=top,y1=top+body.height/u;
  for(const part of parts){
    const {x,y,angle,item}=part;
    const reach=part.planted?50:item.base==='tombak'?49:item.base.startsWith('tongkat')?43:item.base==='tameng'?17:38;
    const w=item.base.startsWith('panah')?32:item.base==='tameng'?17:Math.abs(Math.cos(angle*rad))*reach+10;
    const h=item.base.startsWith('panah')?32:item.base==='tameng'?17:Math.abs(Math.sin(angle*rad))*reach+10;
    x0=Math.min(x0,x-w);x1=Math.max(x1,x+w);y0=Math.min(y0,y-h);y1=Math.max(y1,y+h);
  }
  const sheet=document.createElement('canvas');
  sheet.width=Math.ceil((x1-x0)*u);sheet.height=Math.ceil((y1-y0)*u);
  const g=sheet.getContext('2d');
  g.setTransform(u,0,0,u,-x0*u,-y0*u);
  const arm=parts[0]?.arm;
  const limb=arm&&splitRimbaArm(body,u,left,top,arm);
  const drawArm=()=>{
    g.save();g.rotate(arm.rotation||0);
    g.drawImage(limb,-arm.reach-2,-6,arm.reach+6,12);g.restore();
  };
  const draw=part=>{
    g.save();g.translate(part.x,part.y);g.rotate(part.angle*rad);g.scale(part.aspect||1,1);
    if(part.dukun&&drawDukun(g,part)){g.restore();return}
    if(part.satria&&drawSatria(g,part)){g.restore();return}
    if(part.arm){
      drawArm();
    }
    if(part.tool){
      handTool(g,part.club,part.tube,toolProjection(part));g.restore();return;
    }
    if(part.buckler||part.rimba){rimbaHeld(g,part);g.restore();return}
    if(part.item.base==='tameng')g.scale(part.scale||.9,part.scale||.9);
    paint(g,part.item,part.active);g.restore();
  };
  for(const part of parts)if(part.behind)draw(part);
  const weapon=parts[0];
  const {x,y,angle,erase,row,col}=weapon;
  if(erase){
    const c=body.getContext('2d');
    c.save();c.setTransform(u,0,0,u,-left*u,-top*u);
    c.globalCompositeOperation='destination-out';c.globalAlpha=1;c.fillStyle='#000';
    if(erase==='side'||erase==='staff'){
      const sign=x<0?-1:1;
      c.scale(sign,1);c.fillRect(Math.max(14,Math.abs(x)+1),-84,25,76);
    }else if(erase==='bow'){
      // Remove the old limbs outside the body, including the upward arc.
      c.beginPath();c.rect(-60,-110,120,140);c.rect(-14,-76,28,82);c.clip('evenodd');
      c.translate(x,y);c.rotate(angle*rad);
      c.fillRect(-11,-28,22,56);
      c.fillRect(0,-3,30,6);
    }
    c.restore();
  }
  // Contact shadows stay within the painted silhouette, including on turns.
  for(const part of parts){
    if(part.behind||!(part.buckler||part.rimba||part.tool))continue;
    const c=body.getContext('2d');
    c.save();c.setTransform(u,0,0,u,-left*u,-top*u);
    c.globalCompositeOperation='source-atop';
    c.translate(part.x+.65,part.y+1.35);c.rotate(part.angle*rad);
    c.scale(part.aspect||1,1);
    const radius=part.buckler?11:4;
    const shade=c.createRadialGradient(0,0,0,0,0,radius);
    shade.addColorStop(0,'#100700ac');shade.addColorStop(.7,'#10070076');
    shade.addColorStop(1,'#10070000');
    c.fillStyle=shade;c.fillRect(-radius,-radius,2*radius,2*radius);
    c.restore();
  }
  g.drawImage(body,left,top,body.width/u,body.height/u);
  for(const part of parts)if(!part.behind)draw(part);
  if(!weapon.behind && weapon.item.base!=='tameng'){
    // Keep painted knuckles in front of the grip, even on a moving arm.
    g.save();
    g.beginPath();g.ellipse(x,y,2.6,2.2,angle*rad,0,Math.PI*2);g.clip();
    if(limb){
      g.translate(x,y);g.rotate(angle*rad);
      drawArm();
    }else g.drawImage(body,left,top,body.width/u,body.height/u);
    g.restore();
  }
  return {sheet,sourceX:0,sourceY:0,sw:sheet.width,sh:sheet.height,
    pivotX:-x0*u/sheet.width,pivot:-y0*u/sheet.height,dw:sheet.width*.4/u,dh:sheet.height*.4/u};
}
