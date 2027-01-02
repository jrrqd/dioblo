// Coordinates relative to the foot pivot, in the same 80 units as held-gear.
// Five painted views. Mirror once, after compositing the entire outfit.
let atlas,loading;
export const dukunReady=()=>!!atlas;
export function warmDukun(){
  if(typeof document==='undefined'||typeof Image==='undefined')return Promise.resolve(false);
  return loading??=new Promise(resolve=>{
    const img=new Image();
    img.onload=()=>{if(img.width===1254&&img.height===1254)atlas=img;resolve(!!atlas)};
    img.onerror=()=>resolve(false);
    img.src=new URL('../assets/painted/dukun-gear.webp',import.meta.url).href;
  });
}
const crops=[
 [175,4,93,413],[553,0,149,417],[947,7,220,408],
 [32,428,366,370],[447,428,362,370],[949,418,210,404],
 [72,834,285,406],[462,832,334,408],[915,833,270,408]
];
function stamp(g,i,x,y,w,h){g.drawImage(atlas,...crops[i],x,y,w,h)}

// Male staff: grip x/y, tip x/y, foot x/y. Measurements in the
// unmirrored painting. A negative x puts the staff on the far wrist.
const travel=[
 [[15,-49,17,-76,15,-1],[16,-49,18,-76,15,-1],[15,-49,17,-76,15,-1],[14,-49,15,-75,11,-2],[16,-49,17,-76,13,-1]],
 [[17,-50,19,-76,16,-1],[17,-49,19,-74,14,-1],[16,-49,17,-74,14,-1],[16,-49,18,-74,13,-1],[16,-49,18,-74,14,-1]],
 [[14,-50,16,-77,11,-2],[15,-50,18,-76,7,-3],[11,-50,13,-76,9,-2],[13,-50,15,-76,9,-3],[13,-50,16,-77,10,-2]],
 [[14,-51,15,-74,14,-5],[14,-51,18,-74,6,-4],[12,-51,14,-74,8,-2],[15,-50,17,-74,11,-3],[14,-51,16,-74,9,-2]],
 [[14,-49,14,-73,15,-2],[17,-49,18,-73,17,-3],[13,-49,14,-73,12,-3],[15,-49,16,-73,14,-2],[12,-49,13,-73,10,-3]]
];
const battle=[
 [[18,-46,21,-73,18,-2],[20,-46,22,-74,19,-2],[21,-44,23,-71,19,-2],[21,-44,23,-71,19,-2],[18,-44,20,-71,16,-2]],
 [[20,-45,24,-71,16,-3],[20,-45,24,-70,17,-3],[22,-44,26,-70,18,-3],[19,-44,24,-70,14,-3],[18,-44,22,-70,14,-3]],
 [[20,-47,23,-72,17,-6],[18,-45,20,-61,15,-6],[17,-42,20,-56,14,-6],[16,-44,19,-64,10,-5],[18,-44,20,-67,14,-6]],
 [[23,-45,26,-71,16,-9],[-9,-46,-9,-64,-10,-6],[-13,-45,-16,-62,-7,-6],[-10,-45,-12,-62,-6,-6],[18,-45,20,-69,14,-6]],
 [[-12,-46,-13,-65,-13,-4],[-14,-46,-14,-67,-15,-4],[-17,-46,-18,-67,-16,-4],[-15,-46,-15,-67,-15,-4],[-19,-46,-20,-67,-16,-4]]
];
const cast=[
 [13,-47,15,-70,11,-3],[13,-47,15,-69,11,-3],[10,-47,12,-63,8,-4],
 [-11,-49,-12,-67,-8,-5],[-13,-49,-15,-68,-13,-3]
];
const evade=[
 [[18,-37,18,-63,15,-2],[16,-39,21,-64,8,-3],[21,-35,22,-63,19,-2],[20,-40,26,-66,12,-1]],
 [[21,-36,21,-61,17,-2],[17,-40,22,-65,9,-3],[21,-36,22,-61,17,-3],[18,-41,19,-65,18,-2]],
 [[21,-39,26,-65,16,-5],[20,-41,22,-63,12,-4],[20,-38,24,-63,14,-4],[16,-41,16,-65,21,-3]],
 [[22,-38,27,-63,14,-3],[20,-42,23,-55,15,-5],[20,-38,24,-61,14,-3],[13,-42,7,-65,28,-4]],
 [[16,-39,17,-61,12,-5],[16,-40,14,-57,21,-3],[18,-37,20,-60,14,-4],[13,-39,10,-58,26,-4]]
];
// Female bell hand, independently keyed so the weapon follows the raised
// hand during chanting and stays clear of the spell in the opposite hand.
const bell={
 travel:[[-12,-37,-13,-38,-12,-38,-13,-34,-10,-39],[-6,-36,-5,-37,-7,-38,-8,-37,-4,-38],[7,-34,4,-36,6,-35,4,-34,8,-36],[15,-39,18,-39,19,-39,19,-39,16,-39],[17,-37,19,-38,19,-37,18,-38,17,-38]],
 battle:[[-21,-31,-12,-73,-8,-53,-10,-37,-19,-31],[-9,-33,-6,-75,9,-54,0,-37,-13,-33],[5,-33,2,-77,18,-53,14,-37,2,-34],[15,-34,10,-76,28,-56,22,-38,12,-35],[24,-36,15,-78,32,-61,27,-41,25,-36]],
 cast:[[1,-43,-5,-56,-13,-61,-10,-55,2,-42],[6,-46,2,-60,-5,-62,-2,-54,6,-43],[10,-49,12,-61,12,-59,13,-55,10,-44],[11,-56,19,-65,28,-67,18,-57,12,-46],[11,-49,17,-67,24,-65,15,-60,11,-48]],
 evade:[[-16,-31,-20,-37,-19,-35,-19,-44],[-5,-30,-11,-38,-8,-37,-7,-48],[7,-27,-3,-36,2,-36,3,-49],[19,-26,10,-37,14,-37,16,-48],[24,-27,21,-36,22,-33,25,-50]]
};
export function dukunPose(p,ch){
  const i=p.index??0,r=Math.floor(i/5),female=ch.gender==='female';
  const set=p.key.startsWith('battle-')?'battle':p.key.startsWith('cast-')?'cast':p.key.startsWith('evade-')?'evade':'travel';
  const dash=set==='evade',f=Math.min(i%5,dash?3:4),attack=set==='battle',chant=set==='cast';
  const a=female?bell[set][r].slice(2*f,2*f+2):attack?battle[r][f]:chant?cast[r]:dash?evade[r][f]:travel[r][f];
  const hx=dash?[[3,2,3,6],[14,16,10,1],[19,22,14,-8],[14,17,10,-12],[2,4,4,-13]][r][f]:
    (female?[1,4,2,0,-1]:[4,7,7,5,0])[r]+(attack&&f===3?4:0);
  const hy=dash?[ -51,-51,-52,-64][f]:attack?[-71,-73,-69,-64,-71][f]:-72;
  const x=dash?hx*.32:hx*.58,y=dash?(f===3?-36:-30):attack&&f===3?-36:-40;
  return {a,x,y,hx,hy,r,f,female,attack,chant,dash,fallen:dash&&p.motion===false};
}
export function dukunParts(s,e){
  const {a,r,f,x,y,female,attack,chant,dash,fallen}=s,parts=[];
  if(e.weapon){
    let [u,v]=a;
    const mace=e.weapon.base==='gada',side=u<0?-1:1;
    let angle=female?-90+side*(attack?[18,35,55,32,16][f]:chant?[12,23,40,28,11][f]:dash?38:10):
      -90+Math.atan2(a[2]-a[4],a[5]-a[3])*180/Math.PI;
    // Keep the finial outside the profile as the near hand swings back.
    if(female&&!attack&&!chant&&!dash&&r===2)angle=-60;
    if(mace)angle+=side*(attack||chant?18:12);
    if(fallen){u=side*12;v=-5;angle=side>0?-4:184}
    parts.push({dukun:true,item:e.weapon,x:u,y:v,angle,mace,fallen,ring:e.ring,
      planted:!female&&!attack&&!chant&&!dash&&f===0,active:(attack||chant)&&f===2,behind:!female&&!fallen&&r>=3&&a[0]<0});
  }
  if(e.offhand){
    const mount=attack||chant||dash||r>=2;
    parts.push({dukun:true,item:e.offhand,x:mount?x+[0,-8,-11,-8,0][r]:(female?16:-14),
      y:mount?y-10:-42+(f%2?-2:0),angle:0,aspect:[1,.82,.49,.83,1][r],behind:mount&&r<3});
  }
  return parts;
}
// Remove baked props outside the sleeve. Keep the fingers and the adjacent
// cloth intact. The rear attack paintings also include a second staff.
function clean(g,s){
  const {a,r,f,female,attack,chant,dash}=s;
  g.save();g.globalCompositeOperation='destination-out';
  const cut=(x,y,w,h)=>g.fillRect(x,y,w,h);
  if(female){
    const [x,y]=a;
    const exposed=dash ? r===4||r===0||r===3&&f===3 :attack ? r===4||r===3||r===2&&[2,3].includes(f)||r===0&&[0,4].includes(f)
      :chant ? r>=3&&[1,2].includes(f)||r===2&&[1,2,3].includes(f)
      :Math.abs(x)>=15;
    if(exposed){
      g.save();g.translate(x,y);const tilt=dash?(r===4&&f===3?-.21:r===0&&f===2?.18:0):attack?(f===1?-.63:f===2?-.41:f===3?-.27:r===4&&f===0?-.18:0):0;
      g.rotate(tilt);
      cut(-4.8,2,9.6,11);cut(-4,13,8,11);g.restore();
    }
  }else{
    const [x,y,tx,ty,bx,by]=a;
    const line=(u,v,toX,toY,width)=>{
      g.beginPath();g.moveTo(u,v);g.lineTo(toX,toY);g.lineWidth=width;g.stroke();
    };
    if(!(attack&&r===2&&(f===1||f===2))&&!(dash&&f===1&&r>1)){
      const side=Math.sign(tx);
      const inner=side*Math.max(9,Math.abs(tx)-5);
      cut(side<0?inner-11:inner,ty-2,11,17);
      line(tx,ty+13,x,y-2,3.5);
    }
    const walking=!attack&&!chant&&!dash&&f>0;
    if(walking&&r>=2){
      // The shaft crosses the forward boot. Preserve its alpha and
      // borrow adjacent leather instead of punching a hole in the foot.
      g.save();g.beginPath();g.rect(bx-1.6,by-12,3.2,14);g.clip();
      g.globalCompositeOperation='source-atop';
      const m=g.getTransform(),inv=m.inverse();
      g.translate(-3.5,0);g.transform(inv.a,inv.b,inv.c,inv.d,inv.e,inv.f);
      g.drawImage(g.canvas,0,0);g.restore();
    }else if(Math.abs(bx)>10&&!(r===3&&x<0)){
      const start=r>=3||dash?-.32:-.7;
      line(bx+(bx-x)*start,by+(by-y)*start,bx,by+2,3.3);
    }
    if(attack&&r===1)cut(14,-6,8,6);
    if(attack&&r>=3){
      if(r===4&&f===0)cut(19,-74,10,22);
      if(r===4&&f===4)cut(12,-73,10,17);
      if(r===3&&[0,4].includes(f))cut(-18,-66,12,17);
    }
  }
  g.restore();
}
function dot(g,x,y,r,color){
  g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
}
function fabric(g,item,id,w,h){
  stamp(g,id,-w/2,0,w,h);
  const color=item.base.endsWith('_rimba')?'#16714f':item.base.endsWith('_gelap')?'#47152c':item.base==='sandal'?'#864820':'#5d3483';
  g.save();g.globalAlpha=.53;g.globalCompositeOperation='overlay';g.fillStyle=color;g.fillRect(-w/2,0,w,h);g.restore();
}
export function fitDukun(g,s,e){
  if(!atlas)return;
  const {x,y,hx,hy,r,f,female,dash,attack,chant}=s;
  if(e.weapon)clean(g,s);
  const w=(female?18:21)*[1,.87,.66,.81,1][r];
  const h=Math.min(20,(y-hy)*.68);
  g.save();g.globalCompositeOperation='source-atop';
  g.save();g.translate(x,y);g.rotate(Math.atan2(hx-x,y-hy)*.76);
  g.translate(0,-h);
  if(e.chest)fabric(g,e.chest,6,w,h+1);
  if(e.amulet){
    const id=e.amulet.base,j=id.startsWith('jimat');
    const ax=j?-w*.32:0,ay=j?h-4:h*.42;
    stamp(g,8,ax-3.6,ay-5,7.2,10);
    dot(g,ax,ay,1.5,id.endsWith('_ro')?'#78fff2':id.endsWith('_gelap')?'#ee535f':'#ffc363');
  }
  g.restore();
  if(e.legs){
    g.save();g.translate(x,y-2);g.transform(1,0,(r&&r<4?-.21:0)+(f%2?.08:0),1,0,0);
    fabric(g,e.legs,7,w*1.1,dash?13:21);g.restore();
    g.save();g.globalAlpha=.4;g.fillStyle=e.legs.base==='sandal_rimba'?'#448664':'#a86e39';
    g.fillRect(-28,-8,56,4);g.restore();
  }
  if(e.helm){
    stamp(g,8,hx-3.7,hy-7,7.4,7);dot(g,hx,hy-3,1,'#7effdf');
  }
  if(e.ring&&(!e.weapon||s.fallen||(!female&&r>=3&&(attack||chant)))){
    dot(g,x+w*.32,y,2,'#e8af5c');dot(g,x+w*.32,y,1,e.ring.base==='cincin_ro'?'#64ffe7':'#7e2022');
  }
  g.restore();
}
export function drawDukun(g,p){
  if(!atlas)return false;
  const id=p.item.base,legend=p.item.legendary||p.item.trialRelic;
  if(id==='tameng'){
    stamp(g,legend?4:3,-13,-13,26,26);return true;
  }
  g.rotate(Math.PI/2);
  const accent=legend||id==='tongkat_ro'?'#56ffdf':'#ffb944';
  if(p.active||legend){
    const y=p.mace?-21:-29;
    const glow=g.createRadialGradient(0,y,0,0,y,13);
    glow.addColorStop(0,accent+'ae');glow.addColorStop(1,accent+'00');
    dot(g,0,y,13,glow);
  }
  if(p.mace)stamp(g,2,-8,-28,16,37);
  else{
    const tail=p.fallen?40:Math.min(p.planted?50:40,-p.y/Math.max(.2,Math.abs(Math.sin(p.angle*Math.PI/180))));
    // Extend only the plain wooden shaft. Preserve the carved finial's scale.
    g.fillStyle='#291619';g.fillRect(-1.55,-15,3.1,tail+15);
    g.fillStyle='#976031';g.fillRect(-.94,-15,1.2,tail+15);
    for(const y of [-11,-6,5,tail-4,tail-2]){g.fillStyle='#d1a253';g.fillRect(-1.65,y,3.3,.94)}
    const w=legend?14:id==='tongkat_ro'?13:10;
    stamp(g,legend?5:id==='tongkat_ro'?1:0,-w/2,-35,w,36);
  }
  if(!p.fallen){
    for(let i=-1;i<=1;i++)dot(g,0,i*1.35,1.6,i?'#885439':'#bd8350');
    if(p.ring){dot(g,0,0,1.48,'#ffcf7a');dot(g,0,0,.91,p.ring.base==='cincin_ro'?'#58fce1':'#8d1c27')}
  }
  return true;
}
