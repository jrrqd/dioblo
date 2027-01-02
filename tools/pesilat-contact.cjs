// Measure wrist proximity before gear composition, in 80-unit pose space.
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage();
    await page.goto(process.env.BASE_URL+'?shot=1&scene=game&class=pesilat&frames=2&seed=10');
    await page.locator('#shot-report').waitFor({state:'attached',timeout:90000});
    const results=await page.evaluate(async()=>{
      const {warmHero,heroFrame}=await import('./src/hero-motion.js');
      const {pesilatPose,pesilatReady}=await import('./src/pesilat-gear.js');
      const canvas=document.createElement('canvas');
      canvas.width=240;canvas.height=240;
      const c=canvas.getContext('2d',{willReadFrequently:true});
      let checked=0;
      const gaps=[];
      for(const gender of ['male','female']){
        await warmHero('pesilat',gender);
        if(!pesilatReady())throw Error('Atlas unavailable');
        const char={cls:'pesilat',gender,equipped:{}};
        for(let d=0;d<8;d++){
          const a=d*Math.PI/4,x=Math.cos(a),y=Math.sin(a)/2,face={x:x+y,y:x-y};
          for(const [act,n] of Object.entries({idle:1,walk:4,attack:5,cast:5,dash:3,hurt:1})){
            for(let f=0;f<n;f++){
              const actor={char,poseSteady:true,animT:f*4,stride:f,dashT:act==='dash'?[13,7,2][f]:0,dashX:face.x,dashY:face.y};
              const p=heroFrame('pesilat',act,f,face,actor);
              const {u,v}=pesilatPose(p,char);
              c.clearRect(0,0,240,240);
              c.drawImage(p.sheet,p.sourceX,p.sourceY,p.sw,p.sh,120-p.dw*p.pivotX*5,200-p.dh*p.pivot*5,p.dw*5,p.dh*5);
              const pixels=c.getImageData(120+u*2-4,200+v*2-4,9,9).data;
              if(!pixels.some((value,i)=>i%4===3&&value>100))gaps.push([gender,d,act,f,u,v]);
              checked++;
            }
          }
        }
      }
      return {checked,gaps};
    });
    console.log(results);
    if(results.checked!==304||results.gaps.length)process.exitCode=1;
  }finally{await browser.close()}
})();
