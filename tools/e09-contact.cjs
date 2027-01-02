// Inspect posed endpoints in the same 80-unit space used by equipLayer.
const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
for(const suffix of ['','-alt','-bow','-relic']){
  const read=stage=>JSON.parse(fs.readFileSync('output/e09/'+stage+suffix+'/checks.json'));
  const signature=({gender,gear,checks})=>[gender,gear,checks.map(({d,action,f})=>[d,action,f])];
  assert.deepEqual(read('after').map(signature),read('before').map(signature));
}
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage();
  await p.goto(new URL('docs/e09/index.html',process.env.BASE_URL).href);
  const result=await p.evaluate(async()=>{
    const {heroFrame,warmHero}=await import('/src/hero-motion.js');
    const {attackGrip}=await import('/src/hunter-weapon-base.js');
    const {hunterSockets,alignRearGrip}=await import('/src/hunter-sockets.js');
    const {toolProjection}=await import('/src/hunter-carry.js');
    const {loadout}=await import('/src/held-gear.js');
    const {plainItem}=await import('/src/plain-item.js');
    const {rollLegendary}=await import('/src/legendaries.js');
    const items=['sumpit','gada','panah','panah_rimba'].map(id=>plainItem(id));
    items.push(rollLegendary('busur_alas_purwo'));
    const {paintedFrame}=await import('/src/painted.js');
    const counts={rear:0,realigned:0,dashDeath:0,poses:0,clearance:0,aim:0,minClearance:Infinity};
    for(const gender of ['male','female']){
      await warmHero('pemburu',gender);
      const char={cls:'pemburu',gender,equipped:{offhand:plainItem('tameng')}};
      for(let d=0;d<8;d++){
        const angle=d*Math.PI/4,x=Math.cos(angle),y=Math.sin(angle)/2;
        const face={x:x+y,y:x-y};
        for(const [state,n] of Object.entries({idle:1,walk:4,attack:5,cast:5,dash:3,hurt:1,dead:1})){
          for(let f=0;f<n;f++)for(const item of items){
            char.equipped.weapon=item;
            const actor={char,poseSteady:true,animT:4*f,stride:f,dashT:state==='dash'?[13,7,2][f]:0,dashX:face.x,dashY:face.y};
            const frame=heroFrame('pemburu',state,f,face,actor);
            const s=hunterSockets(frame,char);
            if(state==='attack')attackGrip(s,char,frame);
            s.fallen=state==='dead';
            const pose=alignRearGrip(s,frame);
            const [part,shield]=loadout(pose,char,s);
            const fail=msg=>{throw Error([msg,gender,d,state,f,item.base].join(' '))};
            if(!Number.isFinite(part.x+part.y+part.angle+shield.x+shield.y))fail('anchor');
            if(!part.arm&&(part.x!==s.x||part.y!==s.y))fail('grip');
            if(s.row===4){
              counts.rear++;
              if(s.x<0)fail('rear hand');
              if(frame!==pose){
                if(Math.abs(pose.pivotX+frame.pivotX-1)>1e-6)fail('rear anchor');
                counts.realigned++;
              }
            }
            if(state==='dead'){
              const draw=(action,t)=>paintedFrame('pemburu',action,0,false,face,null,
                {...actor,dashT:t,dashX:face.x,dashY:face.y}).sheet;
              const dash=draw('dash',2),dead=draw('dead',0);
              if(dash===dead||dash!==draw('dash',2)||dead!==draw('dead',0))fail('cache alias');
              counts.dashDeath++;
            }
            const a=part.angle*Math.PI/180;
            if(part.tool){
              const k=toolProjection(part);
              const bottom=part.y+k*(part.club?26:31)*Math.sin(a)+(part.club?9:2);
              if(!(k>0&&k<=1&&bottom<=0))fail('floor '+bottom);
              if(s.row===4&&s.x<0)fail('rear');
              counts.minClearance=Math.min(counts.minClearance,-bottom);
              counts.clearance++;
            }
            if(state==='attack'&&f===2){
              if(Math.abs(Math.cos(a)*(frame.mirror?-1:1)-Math.sin(angle))>1e-6||
                 Math.abs(Math.sin(a)-Math.cos(angle))>1e-6)fail('aim');
              counts.aim++;
            }
            counts.poses++;
          }
        }
      }
    }
    return counts;
  });
  console.log(result);
  assert.equal(result.poses,1600);
 }finally{await b.close()}
})();
