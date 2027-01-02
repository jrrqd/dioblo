import {drawHarness} from './hunter-carry.js';
import {hunterLeather,hunterClasp,rimbaReady,rimbaBow,rimbaCoat,rimbaRing,rimbaPendant,rimbaSandal} from './rimba.js';
// Measurements from the actual Pemburu sheets, after poseScale, before mirroring.
// Units are 1/80 standing height, origin at the foot pivot. Five rows from
// front to back. Columns follow heroStage (evade 2 is shared with death).
// Grip x,y and tilt from vertical. These belong to the bow hand, not the
// drawing hand. A short view down the bow is still a two-handed shot.
const grips={
 travel:[
  [[16,-36,9],[16,-37,10],[16,-37,4],[16,-37,6],[16,-36,9]],
  [[17,-36,16],[16,-37,14],[16,-37,15],[15,-37,19],[17,-36,15]],
  [[13,-39,26],[12,-39,32],[14,-42,41],[13,-39,30],[13,-39,28]],
  [[11,-39,24],[15,-39,25],[16,-43,29],[14,-40,20],[12,-39,22]],
  [[15,-36,-10],[16,-36,-12],[15,-42,-8],[16,-39,-10],[15,-37,-10]]
 ],
 battle:[
  [[-2,-33,-37],[1,-42,90],[1,-41,90],[17,-27,68],[5,-28,80]],
  [[9,-34,-43],[19,-47,45],[20,-46,45],[20,-47,35],[11,-28,63]],
  [[22,-43,2],[25,-56,0],[24,-55,0],[25,-30,16],[18,-32,18]],
  [[22,-52,-17],[17,-67,-45],[18,-69,-45],[18,-66,-35],[15,-38,10]],
  [[18,-56,10],[1,-71,-90],[1,-73,-90],[6,-71,-70],[17,-40,10]]
 ],
 cast:[
  [[16,-44,7],[21,-47,3],[18,-47,10],[20,-45,-3],[17,-42,-4]],
  [[19,-43,17],[20,-47,13],[20,-47,16],[22,-45,13],[18,-42,13]],
  [[15,-47,22],[22,-48,18],[18,-45,16],[21,-44,15],[16,-42,16]],
  [[14,-47,19],[19,-50,16],[15,-49,18],[20,-45,16],[14,-42,12]],
  [[-15,-47,-12],[-18,-47,-9],[-18,-47,-7],[-18,-44,-8],[-18,-42,-7]]
 ],
 evade:[
  [[21,-18,13],[18,-20,14],[24,-21,-17],[22,-35,-6]],
  [[20,-18,19],[23,-24,12],[24,-24,-9],[23,-35,15]],
  [[21,-17,9],[28,-33,22],[24,-26,10],[16,-35,32]],
  [[21,-17,9],[25,-41,18],[18,-25,19],[18,-35,26]],
  [[20,-14,-6],[19,-39,-9],[22,-27,0],[16,-34,25]]
 ]
};
const femaleGrips={
 travel:[
  [[15,-35,6],[15,-34,8],[15,-35,9],[15,-35,6],[15,-35,6]],
  [[15,-36,7],[14,-36,7],[15,-36,10],[14,-35,8],[15,-36,10]],
  [[13,-36,6],[12,-36,8],[12,-36,10],[12,-36,9],[13,-36,8]],
  [[12,-37,8],[13,-39,12],[12,-36,10],[13,-41,8],[12,-37,9]],
  [[-14,-35,-5],[-13,-36,-5],[-13,-36,-5],[-14,-35,-6],[-14,-35,-6]]
 ],
 battle:[
  [[12,-32,55],[1,-42,90],[1,-41,90],[14,-42,64],[12,-30,63]],
  [[18,-34,33],[18,-47,45],[19,-46,45],[21,-47,32],[17,-31,40]],
  [[17,-36,18],[25,-56,0],[26,-56,0],[22,-45,15],[18,-32,19]],
  [[17,-35,14],[18,-67,-45],[19,-69,-45],[19,-66,-35],[16,-32,17]],
  [[-11,-31,-60],[1,-71,-90],[1,-73,-90],[5,-71,-70],[17,-32,12]]
 ],
 cast:[
  [[13,-31,12],[14,-30,14],[14,-30,13],[14,-30,13],[14,-30,13]],
  [[14,-32,10],[14,-31,9],[14,-31,11],[13,-31,10],[13,-31,13]],
  [[11,-31,5],[11,-31,6],[10,-31,5],[11,-31,6],[11,-31,5]],
  [[12,-32,-6],[12,-32,-5],[11,-31,-5],[11,-31,-5],[11,-31,-6]],
  [[-14,-32,-8],[-14,-31,-7],[-14,-31,-7],[-14,-31,-8],[-14,-31,-8]]
 ],
 evade:[
  [[20,-24,-8],[20,-37,3],[24,-29,-23],[23,-35,-21]],
  [[22,-23,-9],[27,-36,-15],[21,-29,-20],[21,-36,-12]],
  [[20,-20,0],[27,-32,-15],[20,-28,-14],[14,-36,-9]],
  [[15,-19,12],[24,-39,7],[17,-29,-6],[12,-34,-4]],
  [[-14,-29,22],[14,-42,12],[23,-32,4],[12,-35,-3]]
 ]
};
// Head and pelvis form the local spine. The chest, back strap and pendant
// move in that space, so a crouch never uses standing helmet height.
const evade=[
 [[-3,-45,0,-26],[-3,-47,0,-29],[0,-51,1,-30],[-14,-61,3,-33]],
 [[8,-45,0,-26],[5,-49,1,-31],[4,-53,2,-31],[-11,-63,5,-33]],
 [[18,-45,2,-27],[21,-44,1,-29],[13,-52,1,-31],[-9,-63,6,-35]],
 [[15,-45,2,-28],[17,-54,3,-32],[11,-51,2,-32],[-12,-64,6,-34]],
 [[8,-47,2,-28],[11,-55,3,-33],[7,-51,2,-30],[-10,-64,4,-32]]
];
const femaleEvade=[
 [[4,-46,3,-27],[4,-49,1,-30],[4,-51,1,-32],[-10,-65,3,-35]],
 [[13,-45,3,-26],[16,-51,4,-33],[8,-52,1,-31],[-8,-65,5,-35]],
 [[22,-45,2,-26],[25,-49,5,-31],[10,-54,1,-31],[-9,-65,4,-34]],
 [[19,-46,1,-27],[20,-52,4,-32],[12,-52,3,-31],[-12,-65,4,-34]],
 [[10,-53,0,-31],[7,-60,1,-36],[4,-55,0,-33],[-11,-65,4,-35]]
];
const heads={
 travel:[[0,0,0,1,0],[1,2,3,2,2],[3,4,3,3,3],[5,6,6,5,5],[0,1,1,1,1]],
 battle:[[0,0,0,-3,-2],[-3,-5,-5,-6,-2],[0,-2,-2,-3,1],[1,0,0,0,2],[0,0,0,0,0]],
 cast:[[0,-3,-3,-3,-5],[-2,-2,-4,-4,-3],[4,1,-4,-3,-3],[1,1,-2,-2,-3],[0,0,-1,-2,-1]]
};
const femaleHeads={
 travel:[[2,1,1,0,1],[4,5,5,4,5],[4,2,3,4,3],[4,4,3,5,4],[0,0,0,1,0]],
 battle:[[1,1,1,1,1],[4,1,1,3,4],[4,4,4,4,4],[4,3,3,4,3],[2,1,1,1,1]],
 cast:[[-1,-1,-1,-1,-1],[-1,0,1,2,1],[2,2,2,2,2],[2,1,2,1,2],[1,1,1,1,1]]
};
// Shin positions at the boot cuffs. Hidden legs have no attachment.
const steps=[
 [[-8,-8,10,-8],[-4,-14,4,-8],[-3,-15,4,-8],[-3,-15,4,-8],[-5,-8,5,-9]],
 [[-7,-8,10,-8],[-8,-15,8,-8],[-4,-11,5,-8],[-7,-15,8,-8],[-2,-8,2,-12]],
 [[-1,-8,4,-12],[-12,-13,14,-8],[-10,-13,7,-8],[-15,-13,15,-8],[-7,-13,3,-8]],
 [[-3,-10,6,-8],[-14,-8,11,-12],[-11,-8,5,-12],[-16,-8,13,-12],[-6,-11,4,-8]],
 [[-8,-8,10,-8],[-4,-8,3,-12],[-4,-8,3,-12],[-4,-8,3,-12],[-5,-8,4,-10]]
];
const dashFeet=[
 [[3,-6],[-8,-6],[-16,-6,6,-7],[-13,-7,13,-7]],
 [[0,-7],[-8,-8],[-8,-6,6,-6],[-6,-7,9,-9]],
 [[8,-8],[-18,-7,5,-6],[11,-7],[-4,-7,11,-6]],
 [[-12,-7,7,-8],[-20,-8],[-12,-7,12,-6],[-12,-7,14,-7]],
 [[-14,-7,6,-8],[-7,-8],[-14,-7,16,-7],[-15,-7,20,-8]]
];
const femaleDashFeet=[
 [[8,-9],[-1,-6],[-11,-12,25,-6],[-16,-6,7,-10]],
 [[4,-7],[-8,-13],[-6,-6,24,-5],[-13,-9,5,-10]],
 [[9,-7],[-19,-8,7,-11],[0,-8],[-9,-7,2,-13]],
 [[-9,-6,10,-10],[-14,-10,11,-12],[-8,-6,16,-12],[-5,-7,11,-11]],
 [[-6,-9],[-3,-7],[1,-8,21,-6],[-17,-8,8,-9]]
];
const femaleSteps=[
 [[-4,-8,6,-8],[-3,-8,3,-8],[2,-8],[1,-8],[4,-8]],
 [[-3,-8,6,-8],[3,-8],[3,-8],[2,-8],[3,-8]],
 [[0,-8],[-14,-8,13,-8],[4,-8],[-7,-8,4,-8],[0,-8]],
 [[2,-8],[-10,-8,13,-8],[-5,-8,1,-8],[-2,-8],[-1,-8]],
 [[-3,-8,5,-8],[1,-8],[1,-8],[3,-8],[1,-8]]
];
// Planted cuffs sampled eight units above the ground line.
const cuffs={
 battle:[
  [[-13,13],[-11,14],[-11,14],[-15,12],[-12,13]],
  [[-12,12],[-10,13],[-10,13],[-12,12],[-12,13]],
  [[1],[3],[3],[-3,4],[1]],
  [[1],[4],[4],[3],[3]],
  [[-8,9],[-7,10],[-7,10],[-11,9],[-10,10]]
 ],
 cast:[
  [[-10,11],[-11,9],[-12,8],[-12,7],[-13,7]],
  [[-10,8],[-10,8],[-9,7],[-10,8],[-9,8]],
  [[2],[2],[-1],[1],[0]],
  [[-6,5],[-8,7],[-9,7],[-9,8],[-10,7]],
  [[-8,12],[-10,11],[-10,13],[-11,13],[-10,13]]
 ]
};
const femaleCuffs={
 battle:[
  [[-9,11],[-8,11],[-8,11],[-6,14],[-10,11]],
  [[-5,13],[-7,13],[-7,13],[-7,16],[-7,13]],
  [[-3,9],[-4,9],[-4,10],[-6,12],[-4,9]],
  [[-2,12],[-2,9],[-2,9],[-4,13],[-4,10]],
  [[-4,10],[-3,5],[-3,5],[-6,7],[-10,9]]
 ],
 cast:[
  [[-12,9],[-11,8],[-11,8],[-12,8],[-13,8]],
  [[-10,8],[-9,8],[-8,8],[-9,7],[-10,6]],
  [[-4,5],[-4,3],[-4,4],[-4,4],[-5,2]],
  [[-1],[-1],[-5,3],[-2],[-1]],
  [[-10,13],[-9,12],[-11,12],[-9,12],[-9,12]]
 ]
};
export function hunterSockets(p,ch){
 const female=ch.gender==='female';
 const index=p.index??Number(p.key.split(':')[3])*5;
 const row=Math.floor(index/5),col=index%5;
 const set=p.key.startsWith('battle-')?'battle':p.key.startsWith('cast-')?'cast':p.key.startsWith('evade-')?'evade':'travel';
 const dodge=set==='evade',shot=set==='battle'&&col>0&&col<4;
 const [x,y,angle]=(female?femaleGrips:grips)[set][row][col];
 const hx=(female?femaleHeads:heads)[set]?.[row][col];
 const hy=set==='battle'?(shot&&row!==2?-66:-70):-73;
 const [headX,headY,hipX,hipY]=dodge?(female?femaleEvade:evade)[row][col]:
   [hx,hy,Math.round(hx*.4),set==='battle'?-36:-39];
 const legs=dodge?(female?femaleDashFeet:dashFeet)[row][col]:set==='travel'?(female?femaleSteps:steps)[row][col]:
   (female?femaleCuffs:cuffs)[set][row][col].flatMap(x=>[x,-8]);
 return {female,missingBow:!female&&row===4&&set==='travel',row,col,set,x,y,angle,headX,headY,hipX,hipY,legs,shot};
}

// All passes are restricted to existing alpha. In particular, the bow in
// the source painting is the moving limb, including its release and arrow.
// Attach bindings to that limb instead of clearing a rectangular hole.
export function fitHunter(g,s,e,dye,mount){
 const {row,col,set,x,y,angle,headX,headY,hipX,hipY,legs}=s;
 const tilt=Math.atan2(headX-hipX,hipY-headY);
 const span=Math.hypot(headX-hipX,headY-hipY);
 const width=[1,.83,.52,.76,.9][row];
 const bow=e.weapon?.base.startsWith('panah');
 const facing=row<2;
 const recoil=set==='evade'&&col===3;
 g.save();g.globalCompositeOperation='source-atop';
 if(e.legs){
   for(let i=0;i<legs.length;i+=2){
     g.save();g.translate(legs[i],legs[i+1]);
     // Local -Y points toward the knee. Bound the lean on airborne feet.
     const lean=Math.atan2(hipX-legs[i],legs[i+1]-hipY);
     g.rotate(Math.max(-.65,Math.min(.65,lean*.72)));
     if(rimbaReady()&&e.legs.base==='sandal_rimba'){
       rimbaSandal(g);g.restore();continue;
     }
     if(rimbaReady()&&e.legs.base==='sandal'){
       g.globalAlpha=.65;g.translate(0,.5);rimbaSandal(g);g.restore();continue;
     }
     // Wrap the cuff around the shin rather than stamping a flat rectangle.
     g.globalAlpha=.42;g.fillStyle=dye(e.legs);
     g.beginPath();g.ellipse(0,-1,2.7,3.6,0,0,Math.PI*2);g.fill();
     g.globalAlpha=.85;
     for(const offset of [-3,0]){
       g.beginPath();g.moveTo(-2.8,offset);g.quadraticCurveTo(0,offset+2,2.8,offset-.4);
       g.lineWidth=1.5;g.strokeStyle='#332011';g.stroke();
       g.lineWidth=.63;g.strokeStyle='#c89b58';g.stroke();
     }
     g.restore();
   }
 }
 g.save();g.translate(hipX,hipY);g.rotate(tilt);
 if(e.helm){
   g.save();g.translate(0,-span);g.rotate(-tilt*.72);
   // A temple clasp leaves the eyes visible when the head tips back.
   if(rimbaReady())hunterClasp(g,s);
   else{
     g.translate(recoil?-3.5:-3,recoil?-1:-3.8);
   g.rotate(-.7);
   g.fillStyle='#b58a48';g.beginPath();g.ellipse(0,0,1.35,2.3,0,0,Math.PI*2);g.fill();
   g.fillStyle=dye(e.helm);g.fillRect(-.7,-1,1.4,2);
   g.fillStyle='#ffe4a1';g.fillRect(-.6,-1,.8,.9);
   }
   g.restore();
 }
 // Compress the coat between belt and collar. Leave head and shoulders clear.
 const length=Math.min(21,span-12);
 g.save();g.translate([0,2,3,0,0][row],0);
 g.scale(width,1);
 if(rimbaReady()&&e.chest?.base==='baju_rimba'){
   rimbaCoat(g,s,s.female,length);
 }else if(rimbaReady()&&e.chest){
   hunterLeather(g,s,length,e.chest.base==='baju_gelap');
 }else if(e.chest){
   // Leave the cloak and the raised forearm visible in profile.
   g.save();
   g.globalAlpha=row===2 ? .16 : .25;g.fillStyle=dye(e.chest);
   g.beginPath();g.moveTo(-7,-length+1);g.lineTo(0,-length+3);g.lineTo(7,-length+1);
   g.lineTo(5,-3);g.lineTo(0,0);g.lineTo(-5,-3);g.closePath();g.fill();g.clip();
   g.strokeStyle='#e8b66d';g.lineWidth=.6;
   for(let i=1;i<=3;i++){
     const v=-length*i/4;
     g.beginPath();g.moveTo(-6,v-2);g.lineTo(0,v+1);g.lineTo(6,v-2);g.stroke();
   }
   g.restore();
 }
 if(rimbaReady()&&e.amulet&&facing){
   rimbaPendant(g,-length+5,e.amulet,s);
 }else if(e.amulet && facing){
   const v=-length+3;
   g.globalAlpha=.72;g.strokeStyle='#deb475';g.lineWidth=.68;
   g.beginPath();g.moveTo(-4,v-5);g.lineTo(0,v);g.lineTo(4,v-5);g.stroke();
   g.fillStyle='#e1d6bb';g.beginPath();g.ellipse(0,v,1.25,1.8,0,0,Math.PI*2);g.fill();
 }
 g.restore();
 if(e.offhand&&mount?.item===e.offhand)drawHarness(g,s,mount);
 g.restore();
 g.translate(x,y);g.rotate(angle*Math.PI/180);
 if(bow && !s.missingBow && !rimbaBow(e.weapon)){
   const relic=e.weapon.trialRelic==='purwo'||e.weapon.legendary==='busur_alas_purwo';
   const accent=relic?'#7eff9b':e.weapon.base==='panah_rimba'?'#b4e881':dye(e.weapon);
   g.globalAlpha=.68;
   for(const sign of [-1,1]){
     g.save();g.scale(1,sign);
     g.fillStyle='#ab733c';g.fillRect(-1.25,2,2.5,3);
     g.fillStyle='#ffe5a0';g.fillRect(-1.25,2,2.5,.65);
     g.fillStyle=accent;g.fillRect(-1.25,4,2.5,1.2);
     g.globalAlpha=.58;g.strokeStyle=accent;g.lineWidth=relic?2.2:1.2;
     g.beginPath();g.moveTo(0,5);g.quadraticCurveTo(3,12,-3,18);g.stroke();
     g.restore();
   }
 }
 if(rimbaReady()&&e.ring)rimbaRing(g);
 else if(e.ring){
   g.globalAlpha=.85;g.fillStyle='#ece1ba';g.fillRect(-1.5,-.6,2.5,.85);
 }
 g.restore();
}

// The rear paintings alternate which hand carries the weapon. Normalize
// just those source cells before clothing and the screen mirror. Return
// a reflected pivot so asymmetric crops stay registered to the feet.
export function alignRearGrip(s,p){
  if(s.row!==4||s.x>=0)return p;
  for(const name of ['x','angle','headX','hipX'])s[name]=-s[name];
  // Do not mutate shared measurements. Keep foot pairs in left/right order.
  s.legs=s.legs.map((n,i)=>i%2?n:-n);
  if(s.legs.length===4)s.legs=[...s.legs.slice(2),...s.legs.slice(0,2)];
  return {...p,pivotX:1-p.pivotX};
}
