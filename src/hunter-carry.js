// Pose-space offsets only. No frame clock or mutable character state so
// stepping, pausing, mirroring and replay use the same cached silhouette.
const stride=[0,-1,.35,1,-.35];
export function carryPose(s){
  const {row,col,set,x,y}=s;
  // A wrist crossing the belt during wind-up isn't a change of hands.
  const sign=row===4&&x<0?-1:1;
  const step=set==='travel'?stride[col]:0;
  const dash=set==='evade'&&col<3&&!s.fallen;
  const hit=set==='evade'&&col===3;
  const cast=set==='cast'?[0,-.5,-1,.5,0][col]:0;
  let turn;
  if(s.fallen){
    // Let the lower limb settle just above the floor, still in the hand.
    turn=Math.acos(Math.max(0,Math.min(.94,(-y-6)/24)))*180/Math.PI;
  }else if(dash){
    // The lower tip must clear the floor even at maximum compression.
    const clearance=Math.max(0,Math.min(1,(-y-6)/25));
    turn=Math.max([43,52,58][col],Math.acos(clearance)*180/Math.PI);
  }else if(hit)turn=26;
  else if(set==='battle')turn=col===3?[61,40,19,-26,-56][row]:
    [32,28,20,21,24][row];
  else turn=[15,23,32,28,21][row]+step*7+cast*8;
  // Horizontal shafts start on +X, unlike a bow aligned to Y.
  // Reflect about the vertical axis, preserving upward pitch.
  const pitch=s.fallen?Math.asin(Math.max(0,Math.min(.9,(-y-11)/23)))*180/Math.PI:dash?-18:hit?-31:set==='cast'?-32+cast*11:
    set==='battle'?(col===0?-29:-38):-52+step*8;
  return {turn:turn*sign,side:sign,step,dash,hit,cast,
    shaft:sign<0?-180-pitch:pitch,
    depth:s.fallen?.91:dash?.78:row===2?.93:.88};
}

export function backMount(s,pose){
  const {headX,hipX,headY,hipY,row}=s;
  const tilt=Math.atan2(headX-hipX,hipY-headY);
  const swing=pose.step*.8+pose.cast*.45;
  const dx=[-10,-11.5,-12,-5,3][row]+swing;
  const dy=-3.6-Math.abs(swing)-(pose.dash?2:0)+(s.fallen?2:0);
  return {mountX:dx,mountY:dy,x:hipX+dx*Math.cos(tilt)-dy*Math.sin(tilt),
    y:hipY+dx*Math.sin(tilt)+dy*Math.cos(tilt),angle:tilt*180/Math.PI+swing*4,
    behind:row<2,aspect:[.82,.73,.48,.81,.98][row]};
}

function wood(g,x,y,w,h){
  const color=g.createLinearGradient(0,y,0,y+h);
  for(const [t,c] of [[0,'#231612'],[.22,'#c18c52'],[.45,'#865332'],[.82,'#482818'],[1,'#1a100e']])color.addColorStop(t,c);
  g.fillStyle=color;g.fillRect(x,y,w,h);
}
function band(g,x,r){
  g.fillStyle='#332011';g.fillRect(x-1,-r,2,2*r);
  g.fillStyle='#bf8d49';g.fillRect(x-.7,-r,1.2,2*r-.6);
  g.fillStyle='#f7dc92';g.fillRect(x-.7,-r,1.2,1);
}
export function handTool(g,club,tube,projection){
  g.scale(projection,1);
  const r=club?1.65:1.25;
  const start=tube?-tube/projection:-7;
  wood(g,start,-r,club?31:31-start,2*r);
  if(tube)band(g,start+1,r+.2);
  for(const x of [-6,5,club?18:25])band(g,x,r+.45);
  g.strokeStyle='#392217';g.lineWidth=.65;
  for(let i=-5;i<4;i+=1.4){
    g.beginPath();g.moveTo(i,-r);g.lineTo(i+1.2,r);g.stroke();
  }
  if(!club){
    band(g,29,r+.35);g.fillStyle='#1f1410';g.fillRect(30,-.8,1.3,1.6);return;
  }
  // Foreshortening shortens the handle, not the spherical mace head.
  g.translate(26,0);g.scale(1/projection,1);g.translate(-26,0);
  const metal=g.createRadialGradient(24,-3,0,26,0,8.6);
  for(const [t,c] of [[0,'#efd3a0'],[.29,'#bb874e'],[.63,'#68482b'],[1,'#231813']])metal.addColorStop(t,c);
  g.fillStyle=metal;g.strokeStyle='#2e2017';g.lineWidth=1;
  g.beginPath();g.ellipse(26,0,8.4,7.5,0,0,Math.PI*2);g.fill();g.stroke();
  for(const y of [-6,-2,2,6]){
    g.beginPath();g.moveTo(19,0);g.quadraticCurveTo(26,y*2,34,0);
    g.strokeStyle='#352313';g.lineWidth=1.7;g.stroke();
    g.strokeStyle=y<0?'#e3ba76':'#996737';g.lineWidth=.75;g.stroke();
  }
  band(g,20,4.8);band(g,33,3);
  g.fillStyle='#402810';g.beginPath();g.arc(26,0,2.6,0,Math.PI*2);g.fill();
  g.fillStyle='#d7ab64';g.beginPath();g.arc(25.8,-.2,1.8,0,Math.PI*2);g.fill();
  g.fillStyle='#fff0bb';g.beginPath();g.arc(25.3,-.8,.65,0,Math.PI*2);g.fill();
}

// The tube runs from the lips through the gripping hand. Solve the arm
// independently so the shot still follows the exact projected octant.
export function aimTube(part,s){
  const {row,x,y,angle}=part;
  const shoulder=row===0||row===4?3:7;
  const mouthX=(s.female?[2,4,7,5,2]:[-3,-3,2,2,1])[row];
  const mouthY=(s.female?[-63,-63,-64,-65,-66]:[-63,-63,-63,-64,-66])[row];
  const theta=angle*Math.PI/180;
  const grip=[17,20,23,20,16][row];
  part.x=mouthX+grip*Math.cos(theta);
  part.y=mouthY+grip*Math.sin(theta);
  const dx=part.x-shoulder,dy=part.y-y;
  part.arm={shoulder,x,y,reach:Math.hypot(dx,dy),rotation:Math.atan2(dy,dx)-theta};
  part.tube=grip;
}

// Limit the projected reach during recovery, when the wrist is already
// near the floor. A shaft is measured along +X before its rotation.
export function toolProjection(part){
  const depth=part.active?[.68,.88,1,.88,.68][part.row]:part.pose.depth;
  const down=Math.sin(part.angle*Math.PI/180);
  if(down<=0)return depth;
  const free=-part.y-(part.club?10:3);
  return Math.min(depth,Math.max(.3,free/((part.club?26:31)*down)));
}

// Local coordinates in the tilted torso frame, shared by the strap and shield.
export function drawHarness(g,s,mount){
  const back=s.row>=2;
  const ax=back?(s.row===2?-4:6):-6;
  const ay=-Math.min(19,Math.hypot(s.headX-s.hipX,s.headY-s.hipY)-11);
  const bx=back?mount.mountX:-9;
  const by=back?mount.mountY:-6;
  const cx=back?(ax+bx)*.5-2:-9;
  const cy=(ay+by)*.5;
  g.save();
  g.lineCap='round';
  g.beginPath();g.moveTo(ax,ay);g.quadraticCurveTo(cx,cy,bx,by);
  for(const [width,color] of [[2.6,'#160f09c9'],[1.8,'#6e4226'],[.55,'#bc8e59']]){
    g.lineWidth=width;g.strokeStyle=color;g.stroke();
  }
  g.translate(.64*ax+.32*cx+.04*bx,.64*ay+.32*cy+.04*by);
  g.rotate(Math.atan2(by-ay,bx-ax));
  g.lineWidth=.68;g.strokeStyle='#dbad69';g.strokeRect(-.9,-1.35,1.8,2.7);
  g.restore();
}
