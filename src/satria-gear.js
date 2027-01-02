// Coordinates relative to the foot pivot, in the same 80 units as held-gear.
// Five painted views. Mirror once, after compositing the entire outfit.
let atlas,loading;
export const satriaReady=()=>!!atlas;
export function warmSatria(){
  if(typeof document==='undefined'||typeof Image==='undefined')return Promise.resolve(false);
  return loading??=new Promise(resolve=>{
    const img=new Image();
    img.onload=()=>{if(img.width===1254&&img.height===1254)atlas=img;resolve(!!atlas)};
    img.onerror=()=>resolve(false);
    img.src=new URL('../assets/painted/satria-gear.webp',import.meta.url).href;
  });
}
const crops=[
 [144,7,141,401],[582,4,94,404],[955,6,194,401],
 [29,428,361,346],[450,429,356,344],[985,420,126,353],
 [56,800,310,448],[449,812,357,430],[910,797,270,445]
];
function stamp(g,id,x,y,w,h){
  if(atlas)g.drawImage(atlas,...crops[id],x,y,w,h);
}
// Fingers, trajectory and exposed length of the blade in the attack painting.
// Foreshortened thrusts have no exposed tip at the front.
const strikes=[
 [
 [[-17,-35,141,26],[-11,-69,-21,23],[-6,-50,85,0],[4,-28,31,26,14],[-18,-34,117,26]],
 [[-17,-36,146,23],[-11,-72,-15,28],[16,-48,36,27],[8,-29,35,28,10],[-16,-35,116,25]],
 [[-8,-37,139,26],[-6,-72,-18,24],[21,-57,-8,27],[16,-31,33,26],[-5,-33,102,24,16]],
 [[-4,-37,122,26,12],[19,-73,191,28],[17,-67,-53,27],[22,-31,26,24],[12,-34,61,24]],
 [[20,-34,49,25],[19,-71,192,32],[-1,-65,-96,24,15],[20,-31,23,17],[18,-34,63,23]]
 ],[
 [[-19,-34,124,25],[-20,-73,-16,26],[11,-50,45,0],[2,-28,42,26,24],[-17,-34,78,24,23]],
 [[-17,-35,128,27],[-16,-72,-21,23],[20,-50,39,26],[11,-31,31,29,14],[-13,-34,66,26,24]],
 [[-12,-35,128,26],[-10,-72,-22,23],[23,-61,-6,26],[24,-32,34,24],[-5,-34,55,26,23]],
 [[-6,-35,119,31],[-5,-77,174,24],[17,-73,-52,25],[27,-35,29,22],[10,-34,49,28]],
 [[8,-34,78,24,21],[5,-80,173,36],[-4,-65,-93,25,13],[26,-34,32,16],[18,-34,55,24]]
 ]];
const hands=[
 [[-14,-37,-14,-38,-12,-42,-8,-42,-15,-36],[-11,-35,-14,-36,-2,-40,-2,-38,-15,-35],[1,-34,-8,-34,9,-37,11,-37,-3,-33],[12,-34,4,-34,17,-43,19,-42,8,-34],[14,-37,12,-41,12,-41,14,-38,14,-36]],
 [[-12,-36,-9,-42,-2,-40,-3,-38,-4,-39],[-6,-35,5,-37,6,-40,9,-40,10,-41],[1,-35,14,-37,19,-39,16,-40,11,-37],[14,-37,20,-38,21,-39,21,-37,19,-41],[15,-36,17,-40,14,-39,17,-37,12,-40]]
];
// Skull and waist centers. The dash, recoil and attack poses lean independently.
const battle=[
 [[10,-70,9,-39],[-1,-68,2,-39],[9,-68,8,-40],[7,-62,5,-36],[5,-70,7,-39]],
 [[12,-70,10,-38],[10,-65,8,-36],[11,-68,10,-38],[13,-60,7,-34],[6,-70,8,-38]],
 [[12,-69,8,-38],[11,-65,10,-37],[6,-67,4,-38],[12,-59,8,-34],[3,-69,4,-38]],
 [[8,-69,4,-38],[9,-67,6,-38],[7,-67,4,-38],[12,-58,6,-34],[2,-69,3,-38]],
 [[-2,-69,0,-39],[1,-66,1,-37],[-3,-67,-3,-38],[3,-61,3,-36],[-4,-69,-1,-39]]
];
const evade=[
 [
 [[2,-51,1,-29],[7,-49,0,-31],[-2,-51,0,-30],[-9,-63,2,-35]],
 [[15,-47,4,-30],[18,-45,6,-32],[4,-52,0,-30],[-6,-64,5,-35]],
 [[21,-48,4,-33],[22,-47,3,-34],[6,-52,0,-30],[-8,-64,6,-36]],
 [[15,-48,0,-32],[20,-51,1,-36],[6,-52,1,-30],[-12,-62,4,-34]],
 [[1,-51,0,-29],[6,-54,0,-32],[3,-51,0,-31],[ -9,-61,1,-33]]
 ],[
 [[3,-46,2,-28],[4,-45,1,-29],[-1,-43,1,-29],[-7,-62,4,-35]],
 [[13,-44,1,-31],[15,-45,4,-33],[9,-41,1,-27],[-7,-61,3,-35]],
 [[20,-42,2,-33],[23,-46,4,-34],[15,-40,2,-28],[-10,-61,4,-35]],
 [[20,-42,3,-31],[21,-46,6,-34],[13,-42,2,-28],[-13,-63,2,-36]],
 [[7,-50,1,-31],[8,-54,2,-34],[5,-47,0,-29],[-11,-62,1,-35]]
 ]];
export function satriaPose(p,ch){
  const i=p.index??0,r=Math.floor(i/5),f=i%5,F=+(ch.gender==='female');
  const attack=p.key.startsWith('battle-'),dodge=p.key.startsWith('evade-'),cast=p.key.startsWith('cast-');
  const [hx,hy,x,y]=attack?battle[r][f]:dodge?evade[F][r][Math.min(f,3)]:
    [[1,5,5,6,0][r]+(!cast&&f?2:0),-73,[1,3,2,1,0][r],-41];
  const pair=hands[F][r],a=attack?strikes[F][r][f]:[pair[f*2],pair[f*2+1]];
  return {hx,hy,x,y,r,f,F,attack,dodge,cast,a,back:r>=3,fallen:dodge&&p.motion===false};
}
export function satriaParts(s,e){
  const {r,f,x,y,a,attack,dodge,cast,back,fallen}=s;
  const id=e.weapon?.base,carry=dodge||cast;
  const parts=[];
  if(id){
    let [u,v,angle]=a;
    const long=id==='tombak'||id==='gada';
    if(carry){
      u=x+(back?9:-9);v=y-5;angle=back?-50:-130;
      if(fallen){u=x+12;v=-5;angle=-5}
    }else if(!attack){
      angle=(long?[-112,-57,-55,-60,-70]:[132,132,43,45,53])[r]+[0,-5,-8,2,6][f];
    }
    parts.push({satria:true,item:e.weapon,x:u,y:v,angle,behind:carry&&!back&&!fallen||attack&&r===4&&f===2,
      active:attack,short:attack&&r===0&&f===2,held:!carry,ring:e.ring});
  }
  if(e.offhand){
    const mount=carry||id==='tombak'||id==='gada';
    const u=mount?x+[0,-8,-11,-7,0][r]:attack?x+[7,8,9,-10,-12][r]:[15,15,9,-10,-13][r];
    const v=mount?y-12:attack?y-10:-42+(f%2?-2:0);
    parts.push({satria:true,item:e.offhand,x:u,y:v,angle:0,behind:mount?!back:r>=2,
      aspect:[1,.86,.49,.82,1][r]});
  }
  return parts;
}
function gem(g,x,y,r,ink){
  g.fillStyle=ink;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
}
const finishes={baju_gelap:'#8f153a',baju_rimba:'#116243',sandal_rimba:'#24744e',sandal:'#713421',celana:'#21274a',baju:'#24355c'};
function panel(g,item,id,x,y,w,h){
  stamp(g,id,x,y,w,h);
  g.save();g.globalAlpha=.43;g.globalCompositeOperation='overlay';
  g.fillStyle=finishes[item.base]||'#845434';g.fillRect(x,y,w,h);g.restore();
}
export function fitSatria(g,s,e){
  const {a,hx,hy,x,y,r,F,attack,back,dodge,f}=s;
  const [u,v,angle,len,start=4]=a;
  if(attack&&e.weapon&&len){
    // Only erase exposed steel. The hilt and fingers stay in the painting.
    g.save();g.globalCompositeOperation='destination-out';g.translate(u,v);
    g.rotate(angle*Math.PI/180);
    // A blade crossing the skirt needs cloth under it. Sample adjacent
    // fabric from the same pose before cutting the free end outside it.
    if(start>4&&!(r===4&&f===2)){
      g.save();g.beginPath();g.rect(3,-2.4,start-3,4.8);g.clip();
      g.globalCompositeOperation='source-atop';
      const m=g.getTransform();g.translate(0,-4.6);const inv=m.inverse();
      g.transform(inv.a,inv.b,inv.c,inv.d,inv.e,inv.f);
      g.drawImage(g.canvas,0,0);g.restore();
    }
    g.fillRect(start,-3.4,len-start+1,6.8);g.restore();
  }
  g.save();g.globalCompositeOperation='source-atop';
  const w=(F?19:22)*[1,.9,.65,.87,1][r];
  g.save();g.translate(x,y);
  g.rotate(Math.atan2(hx-x,y-hy)*.8);
  const h=Math.min(20,(y-hy)*.71);
  if(e.chest)panel(g,e.chest,6,-w/2,-h,w,h+1);
  if(e.amulet){
    const id=e.amulet.base,j=id.startsWith('jimat');
    const ax=j?-w*.31:0,ay=j?-4:-h*.63;
    stamp(g,8,ax-3.5,ay-4,7,9);
    gem(g,ax,ay,1.35,id.endsWith('_ro')?'#83fff3':id.endsWith('_gelap')?'#fa4361':'#fff1a1');
  }
  g.restore();
  if(e.legs){
    g.save();g.translate(x,y);
    g.transform(1,0,(r>0&&r<4?-.17:0)+(f%2?.08:0),1,0,0);
    panel(g,e.legs,7,-w*.52,-2,w*1.04,dodge?13:21);g.restore();
    // Tint only the boot band, preserving the actual stride silhouette.
    g.globalAlpha=.36;g.fillStyle=finishes[e.legs.base]||'#753714';g.fillRect(-40,-9,80,6);g.globalAlpha=1;
  }
  if(e.helm){
    stamp(g,8,hx-4,hy-7,8,7);
    gem(g,hx,hy-3,1.1,'#ffd58b');
  }
  if(e.ring&&(!e.weapon||dodge||s.cast)){
    gem(g,x-w*.32,y,2,'#d99c41');gem(g,x-w*.32,y,1,'#99faf2');
  }
  g.restore();
}
const shapes={keris:[0,12,35,.82],keris_gelap:[0,13,38,.82],tombak:[1,11,68,.66],
  gada:[2,17,37,.73],belati:[5,9,25,.83]};
export function drawSatria(g,p){
  if(!atlas)return false;
  const id=p.item.base,relic=p.item.legendary||p.item.trialRelic;
  const glow=relic?({tombak:'#7edcff',tameng:'#ffdf81',keris:'#ff6126'}[id]):id==='keris_gelap'?'#f53752':null;
  if(glow){g.shadowBlur=5;g.shadowColor=glow}
  if(id==='tameng'){
    stamp(g,3,-14,-14,28,28);
    if(relic)stamp(g,8,-4,-6,8,13);
    return true;
  }
  if(p.short)g.scale(.55,1);
  if(id==='cakra'){
    stamp(g,4,-2,-10,20,20);
  }else{
    const shape=shapes[id];
    if(!shape)return false;
    const [cell,w,h,t]=shape;
    g.save();g.rotate(Math.PI/2);
    stamp(g,cell,-w/2,-h*t,w,h);
    if(glow)gem(g,0,-h*t*.32,1.8,glow);
    g.restore();
  }
  if(p.held){
    g.shadowBlur=0;
    for(let i=-1;i<=1;i++)gem(g,i*1.42,0,1.48,i===0?'#996044':'#78442e');
    if(p.ring){gem(g,0,-.8,1.36,'#ffd074');gem(g,0,-1,.74,'#89f3de')}
  }
  return true;
}
