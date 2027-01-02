// Read-only pose audit. Serve repo root, run with Playwright and BASE_URL set.
const {chromium}=require('playwright'),fs=require('node:fs');
const capture=process.argv.find(a=>/^--e0[6789]=/.test(a));
const pair=capture?.split('=')[1];
const edition=capture?.slice(2,5);
const e05=!!pair||process.argv.includes('--e05');
const e04=e05||process.argv.includes('--e04');
const hunterOnly=process.argv.includes('--verify-bows')||e04||process.argv.includes('--e03');
const stage=process.argv.includes('--before')?'before':'after';
const out=pair?'output/'+edition+'/'+stage+(pair==='rimba'?'':'-'+pair):process.argv.includes('--verify-bows')?'output/e04/bows':e04?(e05?'output/e05/':'output/e04/')+(process.argv.includes('--before')?'before':'after'):hunterOnly?'output/e03':'output/e01';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage();
 page.on('pageerror',e=>console.error(e));
 await page.goto(new URL('?shot=1&scene=game&class=satria&frames=2&seed=10',process.env.BASE_URL||'http://127.0.0.1:8931/').href);
 await page.locator('#shot-report').waitFor({state:'attached',timeout:90000});
 const results=[];
 for(const cls of hunterOnly?['pemburu']:['satria','pemburu','dukun','pesilat'])for(const gender of ['male','female']){
 const h=results.length+(hunterOnly?2:0);
 const result=await page.evaluate(async({cls,gender,hunterOnly,e04,e05,pair})=>{
  const {warmHero}=await import('./src/hero-motion.js');
  const {drawPainted,paintedFrame}=await import('./src/painted.js');
  const {plainItem}=await import('./src/plain-item.js');
  const {canEquip}=await import('./src/items.js');
  const sockets=hunterOnly?(await import('./src/hunter-sockets.js')).hunterSockets:null;
  await warmHero(cls,gender);
  if(e05&&!(await import('./src/rimba.js')).rimbaReady())throw Error('Missing E02 atlas');
  const base={cls,gender,equipped:{}};
  const equipped={};
  const weapon={satria:'keris_gelap',pemburu:'panah_rimba',dukun:'tongkat_ro'}[cls];
  for(const id of [weapon,'tameng','topi',cls==='pemburu'?'baju_rimba':cls==='satria'?'baju_gelap':'baju',e05?'sandal_rimba':'celana','kalung','cincin']){
    if(!id)continue;
    const it=plainItem(id);
    if(canEquip(base,it))equipped[it.slot]=it;
  }
  const outfit=ids=>{
    const items={};
    for(const id of ids.split(' ')){
      const item=plainItem(id);
      if(!canEquip(base,item))throw Error(id);
      items[item.slot]=item;
    }
    return {cls,gender,equipped:items};
  };
  const relic=async()=>{
    const {rollLegendary}=await import('./src/legendaries.js');
    const hero=outfit('topi baju_rimba sandal_rimba kalung cincin');
    for(const id of ['busur_alas_purwo','tameng_garuda']){
      const item=rollLegendary(id);
      if(!canEquip(base,item))throw Error(id);
      hero.equipped[item.slot]=item;
    }
    return hero;
  };
  const chars=pair==='relic'?[await relic(),outfit('panah tameng topi baju_gelap celana kalung_gelap cincin')]:pair==='alt'?[
    outfit('sumpit tameng topi baju sandal jimat cincin'),
    outfit('gada tameng topi baju_gelap celana kalung_gelap cincin')
  ]:pair==='bow'?[
    outfit('panah tameng topi baju celana kalung_ro cincin'),
    outfit('panah_rimba tameng topi baju_rimba sandal_rimba jimat_ro cincin')
  ]:e05?[{cls,gender,equipped},{cls,gender,equipped:{...equipped,offhand:null}}]:e04?['sumpit','gada'].map(id=>({cls,gender,equipped:{...equipped,weapon:plainItem(id)}})):[base,{cls,gender,equipped}];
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
        if(sockets&&!v&&!e04){
          // Transform the same pre-mirror anchors as drawPainted. A grip
          // in transparent space cannot hold a weapon. Allow 2 pose units
          // around each marker for antialiasing and the painted outline.
          const s=sockets(p,char);
          const contact=(name,u,v)=>{
            const dx=(p.mirror?-1:1)*.4*(u-p.lean*v/p.dh);
            const dy=.4*v+p.bob;
            const alpha=c.getImageData(x+160+Math.round(dx*4)-3,y+204+Math.round(dy*4)-3,7,7).data;
            if(!alpha.some((value,k)=>k%4===3&&value>50))detached.push(name);
          };
          contact('grip',s.x,s.y);contact('head',s.headX,s.headY);contact('belt',s.hipX,s.hipY);
          for(let t=0;t<s.legs.length;t+=2)contact('foot'+t,s.legs[t],s.legs[t+1]);
        }
        if(!e04&&j===0 && !f && !v){
          const acc={...base,equipped:{ring:equipped.ring,amulet:equipped.amulet}};
          if(paintedFrame(cls,action,frame,false,face,null,{...actor,char:acc}).sheet===p.sheet)accessoryMatches++;
        }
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
      if(e04&&!e05&&!raw.some((v,k)=>Math.abs(v-gear[k])>8))throw Error("Weapons indistinguishable "+[gender,d,action,f]);
      if(!area||e05&&!gear.some((v,k)=>k%4===3&&v>50))throw Error('Blank frame');
      checks.push({d,action,f:f+1,lost,added,area,edge,detached});
    }
    sheets.push(sheet.toDataURL('image/webp',.94).split(',')[1]);
  }
  return {cls,gender,gear:e04?chars.map(ch=>Object.values(ch.equipped).filter(Boolean).map(it=>it.legendary||it.base)):Object.values(equipped).map(it=>it.base),accessoryMatches,checks,sheets};
 },{cls,gender,hunterOnly,e04,e05,pair});
 result.sheets.forEach((data,d)=>fs.writeFileSync(out+'/'+h+'-'+d+'.webp',Buffer.from(data,'base64')));
 delete result.sheets;results.push(result);
 console.log(cls,gender,result.checks.length,'edge',result.checks.filter(x=>x.edge).length,pair||e05?pair||'rimba + optional shield':e04?'sumpit + gada':'accessory '+result.accessoryMatches);
 fs.writeFileSync(out+'/checks.json',JSON.stringify(results));
 }
 if(hunterOnly){
   const assert=require('node:assert/strict');
   for(const hero of results){
     assert.equal(hero.checks.length,192);
     assert.equal(hero.accessoryMatches,0);
     assert.deepEqual(hero.checks.filter(c=>c.edge||!e04&&(c.lost||c.detached.length)),[]);
     if(!e04)console.log(hero.gender,'peak lost pixels',Math.max(...hero.checks.map(c=>c.lost)));
   }
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
