// Weathered reliefs fit the existing ground atlas. These are paving only:
// no chest, item, flame or shrine state is painted into the stone.
export const GATE=0, SPRING=1, VAULT=2, DESCENT=3;
const metals=[
  ['#a57c47','#e6c98c'],['#589887','#a0eacc'],
  ['#c48b40','#fbe0a3'],['#bd7848','#ffc98a'],
];

function line(c,dark,light,w){
  c.strokeStyle=dark;c.lineWidth=w+2;c.stroke();
  c.strokeStyle=light;c.lineWidth=w;c.stroke();
}

function carve(c,role,r){
  const [bronze,edge]=metals[role];
  const shade='#160f0de0';
  c.scale(1,.9);
  c.save();
  c.rotate(Math.PI/4);
  c.beginPath();c.rect(-46,-46,92,92);
  c.fillStyle='#221c18a1';c.fill();
  line(c,shade,bronze,1.6);
  c.beginPath();c.rect(-41,-41,82,82);
  line(c,shade,edge,1);
  c.beginPath();c.rect(-45,-45,90,90);c.clip();
  // Vary the patina on each slab. Leave the original stone texture visible.
  for(let i=0;i<4;i++){
    c.rotate(Math.PI/2);
    c.fillStyle=i%2?'#44666252':'#60412752';c.fillRect(-40,-40,40,40);
    c.beginPath();
    c.moveTo(-40,-40);c.lineTo(-17,-40);c.lineTo(-30,-34);
    c.lineTo(-34,-30);c.lineTo(-40,-17);c.closePath();
    c.fillStyle=bronze;c.fill();
    c.fillStyle=edge;c.fillRect(-38,-38,3,3);
    for(let j=-35;j<=35;j+=5)c.fillRect(j,-44,1,2.4);
  }
  for(let i=0;i<240;i++){
    c.fillStyle=r()<.5?'#160e096b':'#fff2d339';
    c.fillRect(r()*90-45,r()*90-45,r()*3+.5,1);
  }
  c.restore();
  // Four joined kawung lobes at the threshold, lotus petals at the spring,
  // an eight-pointed sun in the vault, stepped chevrons at the descent.
  const petals=role===GATE || role===DESCENT?4:8;
  for(let i=0;i<petals;i++){
    c.rotate(Math.PI*2/petals);
    c.beginPath();
    if(role===GATE){
      c.ellipse(0,-22,11.5,15,0,0,Math.PI*2);
    }else if(role===SPRING){
      c.moveTo(0,-7);
      c.quadraticCurveTo(-18,-16,0,-39);
      c.quadraticCurveTo(18,-16,0,-7);
    }else if(role===VAULT){
      c.moveTo(-8,-17);c.lineTo(0,-39);c.lineTo(8,-17);c.lineTo(0,-9);
      c.closePath();
    }else{
      c.moveTo(-18,-23);c.lineTo(0,-39);c.lineTo(18,-23);
      c.lineTo(11,-23);c.lineTo(0,-32);c.lineTo(-11,-23);c.closePath();
    }
    c.fillStyle='#1a25268c';c.fill();
    line(c,shade,bronze,2.1);
    c.beginPath();
    if(role===DESCENT){
      c.moveTo(-10,-15);c.lineTo(0,-24);c.lineTo(10,-15);
    }else{
      c.moveTo(-1,-14);c.lineTo(0,-28);c.lineTo(2,-21);
    }
    line(c,shade,edge,1.25);
  }
  c.beginPath();c.arc(0,0,6,0,Math.PI*2);line(c,shade,edge,2);
  c.fillStyle=bronze;c.fill();
  // Chips and cracks break the edges of the metal inlay.
  for(let i=0;i<110;i++){
    const x=r()*108-54,y=(r()*2-1)*(60-Math.abs(x));
    c.fillStyle='#190f0b94';c.fillRect(x,y,r()*4,r()*1.7);
  }
}

export function paintInlay(c,col,r){
  if(col<4)return carve(c,col,r);
  // Four phases of a broken, foreshortened torch reflection.
  const glow=c.createRadialGradient(0,0,0,0,0,27);
  glow.addColorStop(0,'#ffbb67a8');glow.addColorStop(1,'#ff842700');
  c.fillStyle=glow;c.fillRect(-27,-27,54,54);
  for(let i=0;i<16;i++){
    const y=i*2.2-16;
    const w=(3+r()*19)*(1-Math.abs(y)/24);
    const x=Math.sin(i*3+col)*5;
    c.fillStyle=i%3?'#ffdf93cf':'#ff8a3eeb';
    c.fillRect(x-w,y,w*2,1+r());
    c.fillStyle='#ffedbb';c.fillRect(x-w*.34,y,w*.68,1.2);
  }
}
