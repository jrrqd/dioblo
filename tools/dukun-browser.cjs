// Read-only pose audit. Serve repo root, run with Playwright and BASE_URL set.
const {chromium}=require('playwright'),fs=require('node:fs');
const pair=process.argv[2];
const stage=process.argv.includes('--before')?'before':'after';
const out='output/dukun/'+stage+(pair==='rimba'?'':'-'+pair);
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage();
 page.on('pageerror',e=>console.error(e));
 await page.goto(new URL('?shot=1&scene=game&class=dukun&frames=2&seed=10',process.env.BASE_URL||'http://127.0.0.1:8931/').href);
 await page.locator('#shot-report').waitFor({state:'attached',timeout:90000});
 const results=[];
 for(const cls of ['dukun'])for(const gender of ['male','female']){
 const h=results.length+2;
 const result=await page.evaluate(async({cls,gender,pair})=>{
  const {warmHero}=await import('./src/hero-motion.js');
  const {drawPainted,paintedFrame}=await import('./src/painted.js');
  const {plainItem}=await import('./src/plain-item.js');
  const {canEquip}=await import('./src/items.js');
  await warmHero(cls,gender);
  const base={cls,gender,equipped:{}};
  const outfit=ids=>{
    const items={};
    for(const id of ids.split(' ')){
      const item=plainItem(id);
      if(!canEquip(base,item))throw Error(id);
      items[item.slot]=item;
    }
    return {cls,gender,equipped:items};
  };
  const relic=async(idWeapon)=>{
    const {rollLegendary}=await import('./src/legendaries.js');
    const hero=outfit('topi baju_rimba sandal_rimba kalung cincin');
    for(const id of [idWeapon,'tameng_garuda']){
      const item=rollLegendary(id);
      if(!canEquip(base,item))throw Error(id);
      hero.equipped[item.slot]=item;
    }
    return hero;
  };
  const chars=pair==='relic'?[await relic('tongkat_nyai_roro_kidul'),outfit('topi baju_rimba sandal_rimba jimat_ro cincin_ro')]:pair==='alt'?[
    outfit('gada topi baju sandal jimat cincin'),
    outfit('gada tameng topi baju_gelap celana kalung_gelap cincin_ro')
  ]:pair==='bow'?[
    outfit('tongkat topi baju celana kalung_ro cincin'),
    outfit('tongkat_ro topi baju_rimba sandal_rimba jimat_ro cincin')
  ]:[outfit('tongkat tameng topi baju celana kalung cincin'),outfit('tongkat_ro tameng topi baju_gelap sandal kalung_gelap cincin_ro')];
  const sheet=document.createElement('canvas'),w=320,H=288;
  sheet.width=w*6;sheet.height=H*8;
  const c=sheet.getContext('2d',{willReadFrequently:true});
  const sheets=[],checks=[],actions=['idle','walk','attack','cast','dash','hurt','dead'];
  let accessoryMatches=0;
  for(let d=0;d<8;d++){
    c.clearRect(0,0,sheet.width,sheet.height);
    const a=d*Math.PI/4,s=Math.sin(a)/2,b=Math.cos(a),face={x:b+s,y:b-s};
    let i=0;
    for(const [j,n] of [4,4,5,5,3,1,2].entries())for(let f=0;f<n;f++,i++){
      const action=actions[j],frame=j===6?f*5:f;
      const actor={poseTime:f*.48,animT:j===2?[0,4,8,12,16][f]:4*f,stride:f,dashT:j===4?[13,7,2][f]:0,dashX:face.x,dashY:face.y};
      const col=[0,f+1,f,f,f,3,2][j],row=Math.min(d,8-d);
      const expected=['travel','travel','battle','cast','evade','evade','evade'][j];
      let detached=[];
      for(const [v,char] of chars.entries()){
        actor.char=char;
        const p=paintedFrame(cls,action,frame,false,face,null,actor);
        if(!p.key.startsWith(expected+'-')||p.index!==row*5+col||!!p.mirror!==(d>4))throw Error([cls,gender,d,action,f,p.key,p.index,p.mirror].join(' '));
        const x=i%6*w,y=(Math.floor(i/6)+v*4)*H;
        c.save();c.beginPath();c.rect(x,y,w,H);c.clip();c.translate(x+160,y+204);c.scale(4,4);
        drawPainted(c,cls,action,frame,0,0,false,face,null,actor);
        c.restore();
      }
      const x=i%6*w,y=Math.floor(i/6)*H;
      const raw=c.getImageData(x,y,w,H).data,gear=c.getImageData(x,y+4*H,w,H).data;
      let lost=0,added=0,area=0,edge=0;
      for(let k=3;k<raw.length;k+=4){
        if(raw[k]>50)area++;
        if(raw[k]>180 && gear[k]<25)lost++;
        if(gear[k]>180 && raw[k]<25)added++;
        if((raw[k]>40||gear[k]>40)&&(k<4*w||k>raw.length-4*w||k%(4*w)===3||k%(4*w)===4*w-1))edge++;
      }
      if(!raw.some((v,k)=>Math.abs(v-gear[k])>8))throw Error("Weapons indistinguishable "+[gender,d,action,f]);
      if(!area||!gear.some((v,k)=>k%4===3&&v>50))throw Error('Blank frame');
      checks.push({d,action,f:f+1,lost,added,area,edge,detached});
    }
    sheets.push(sheet.toDataURL('image/webp',.94).split(',')[1]);
  }
  return {cls,gender,gear:chars.map(ch=>Object.values(ch.equipped).filter(Boolean).map(it=>it.legendary||it.base)),accessoryMatches,checks,sheets};
 },{cls,gender,pair});
 result.sheets.forEach((data,d)=>fs.writeFileSync(out+'/'+h+'-'+d+'.webp',Buffer.from(data,'base64')));
 delete result.sheets;results.push(result);
 console.log(cls,gender,result.checks.length,'edge',result.checks.filter(x=>x.edge).length,pair);
 fs.writeFileSync(out+'/checks.json',JSON.stringify(results));
 if(stage==='after'&&result.checks.some(c=>c.edge))throw Error('clipping');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
