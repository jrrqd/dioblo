// Read-only pose audit. Serve repo root, run with Playwright and BASE_URL set.
const {chromium}=require('playwright'),fs=require('node:fs');
const out='output/e04';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage();
 page.on('pageerror',e=>console.error(e));
 await page.goto(new URL('?shot=1&scene=game&class=satria&frames=2&seed=10',process.env.BASE_URL||'http://127.0.0.1:8931/').href);
 await page.locator('#shot-report').waitFor({state:'attached',timeout:90000});
for(const gender of ['male','female'])for(const state of ['travel','battle','cast','evade']){
const data=await page.evaluate(async([gender,state])=>{
 const {heroFrame,warmHero}=await import('./src/hero-motion.js'),{plainItem}=await import('./src/plain-item.js');
 const char={cls:'pemburu',gender,equipped:{}};
 char.equipped.weapon=plainItem('sumpit');
 await warmHero('pemburu',gender);
 const canvas=document.createElement('canvas');canvas.width=1000;canvas.height=1000;
 const c=canvas.getContext('2d');c.fillStyle='#44454a';c.fillRect(0,0,1000,1000);
 for(let d=0;d<5;d++)for(let f=0;f<(state==='evade'?4:5);f++){
 const a=d*Math.PI/4,s=Math.sin(a)/2,b=Math.cos(a),face={x:b+s,y:b-s};
 const action={travel:f?'walk':'idle',battle:'attack',cast:'cast',evade:f===3?'hurt':'dash'}[state];
 const actor={char,poseSteady:true,animT:state==='battle'?[0,4,8,12,16][f]:4*f,stride:f-1,dashT:state==='evade'?[13,7,2,0][f]:0,dashX:face.x,dashY:face.y};
 const p=heroFrame('pemburu',action,f,face,actor);
 if(p.index!==d*5+f || !p.key.startsWith(state+'-'))throw Error([gender,state,d,f,p.key,p.index].join(' '));
 const {cleanHunterBase}=await import('./src/hunter-weapon-base.js');
 const {hunterSockets}=await import('./src/hunter-sockets.js');
 const body=document.createElement('canvas');body.width=Math.round(p.sw);body.height=Math.round(p.sh);
 const g=body.getContext('2d',{willReadFrequently:true});g.drawImage(p.sheet,p.sourceX,p.sourceY,p.sw,p.sh,0,0,body.width,body.height);
 cleanHunterBase(g,body,p,char,hunterSockets(p,char));
 const mask=g.getImageData(0,0,body.width,body.height).data;
 // Eight-connected islands, ignoring subpixel antialiasing.
 const seen=new Uint8Array(mask.length/4);
 let regions=0;
 for(let i=0;i<seen.length;i++){
   if(mask[i*4+3]<45||seen[i])continue;
   const q=[i];
   seen[i]=1;
   let count=0;
   while(q.length){
     const v=q.pop();
     count++;
     for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++){
       if(v%body.width+x<0||v%body.width+x>=body.width)continue;
       const u=v+x+y*body.width;
       if(!seen[u]&&mask[u*4+3]>=45){q.push(u);seen[u]=1}
     }
   }
   if(count>=3)regions++;
 }
 if(regions!==1)throw Error([gender,state,d,f,regions,'regions'].join(' '));
 p.sourceX=p.sourceY=0;p.sheet=body;
 c.save();c.translate(200*f+100,200*d+180);c.scale(2,2);
 c.drawImage(p.sheet,p.sourceX,p.sourceY,p.sw,p.sh,-p.dw*p.pivotX*2.5,-p.dh*p.pivot*2.5,p.dw*2.5,p.dh*2.5);
 c.restore();
 }
 return canvas.toDataURL().split(',')[1];
},[gender,state]);
fs.writeFileSync('output/e04/'+'base-'+state+gender+'.png',Buffer.from(data,'base64'));
}
console.log('190 source poses checked for detached fragments');}finally{await browser.close()}})()
