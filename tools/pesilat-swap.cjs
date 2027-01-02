// Exercise the same character cache across equipment changes and mirrors.
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage();
  await p.goto(new URL('?shot=1&scene=game&class=pesilat&frames=2&seed=10',process.env.BASE_URL).href);
  await p.locator('#shot-report').waitFor({state:'attached',timeout:90000});
  console.log(await p.evaluate(async()=>{
    const {warmHero}=await import('./src/hero-motion.js');
    const {paintedFrame}=await import('./src/painted.js');
    const {BASE_ITEMS}=await import('./src/data/items.js');
    const {canEquip}=await import('./src/items.js');
    const {plainItem}=await import('./src/plain-item.js');
    const {pesilatReady}=await import('./src/pesilat-gear.js');
    const char={cls:'pesilat',equipped:{}};
    const items=Object.keys(BASE_ITEMS).map(id=>plainItem(id)).filter(it=>canEquip(char,it));
    const actions={idle:1,walk:4,attack:5,cast:5,dash:3,hurt:1,dead:1};
    let swaps=0,mirrors=0;
    const invisible=[];
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=224;
    const c=canvas.getContext('2d',{willReadFrequently:true});
    function pixels(p){
      c.clearRect(0,0,224,224);
      c.drawImage(p.sheet,p.sourceX,p.sourceY,p.sw,p.sh,0,0,224,224);
      return c.getImageData(0,0,224,224).data;
    }
    for(const gender of ['male','female']){
      char.gender=gender;
      await warmHero(char.cls,gender);
      if(!pesilatReady())throw Error('Pesilat atlas missing');
      for(const [act,count] of Object.entries(actions))for(let f=0;f<count;f++){
        for(let d=0;d<=4;d++){
          const frame=direction=>{
            const a=direction*Math.PI/4,x=Math.cos(a),y=Math.sin(a)/2;
            const face={x:x+y,y:x-y};
            const actor={char,poseSteady:true,animT:f*4,stride:f,dashT:act==='dash'?[13,7,2][f]:0,dashX:face.x,dashY:face.y};
            return paintedFrame(char.cls,act,f,false,face,null,actor);
          };
          const original=frame(d),raw=pixels(original);
          for(const it of items){
            char.equipped[it.slot]=it;
            const dressed=frame(d);
            const err=[gender,act,f,d,it.legendary||it.base].join(' ');
            if(!Number.isFinite(dressed.pivotX+dressed.pivot+dressed.dw+dressed.dh)||
               original.sheet===dressed.sheet||dressed.sheet!==frame(d).sheet)throw Error('cache '+err);
            const dressedPixels=pixels(dressed);
            if(!dressedPixels.some((v,i)=>i%4!==3&&dressedPixels[i-i%4+3]>64&&Math.abs(v-raw[i])>12))invisible.push(err);
            if(d>0&&d<4){
              const other=frame(8-d);
              if(!other.mirror||dressed.mirror||other.sheet!==dressed.sheet||
                other.pivotX!==dressed.pivotX||other.pivot!==dressed.pivot)throw Error('mirror '+err);
              mirrors++;
            }
            delete char.equipped[it.slot];
            if(frame(d).sheet!==original.sheet)throw Error('unequip '+err);
            swaps++;
          }
        }
      }
    }
    if(invisible.length)throw Error(invisible.join(', '));
    return {items:items.length,swaps,mirrors};
  }));
 }finally{await b.close()}
})();
