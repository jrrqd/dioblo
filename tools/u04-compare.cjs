// Native-size crops of the browser captures. Keep both images at equal scale.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const page=await b.newPage({viewport:{width:1400,height:1080}});
  await page.goto(pathToFileURL(process.cwd()+'/docs/u04/index.html').href);
  for(const [mode,scene,w,crops] of [
    ['desktop','large',616,[[332,0,105],[332,570,150]]],
    ['mobile','floor',400,[[222,0,65],[444,263,127]]],
    ['small','large',568,[[0,0,320]]],
    ['mobile','boss',400,[[222,0,65]]]
  ]){
    await page.evaluate(async({mode,scene,w,crops})=>{
      const el=document.createElement('canvas');
      el.width=w*2+12;el.height=44+crops.reduce((a,c)=>a+c[2]+6,0);
      const g=el.getContext('2d');
      g.fillStyle='#131414';g.fillRect(0,0,el.width,el.height);
      for(const [i,stage] of ['before','after'].entries()){
        const img=new Image();img.src=mode+'-'+scene+'-'+stage+'.png';await img.decode();
        const x=i*(w+12);
        g.font='bold 19px Georgia';g.fillStyle=i?'#f6ca80':'#e1d4c1';g.fillText(i?'Sesudah':'Sebelum',x+12,28);
        g.textAlign='right';g.font='14px system-ui';g.fillText(img.width+' × '+img.height,x+w-12,27);g.textAlign='left';
        let dy=44;
        for(const [sx,sy,h] of crops){g.drawImage(img,sx,sy,w,h,x,dy,w,h);dy+=h+6}
      }
      document.body.replaceChildren(el);
    },{mode,scene,w,crops});
    await page.locator('canvas').screenshot({path:'docs/u04/'+mode+'-'+scene+'.png'});
  }
 }finally{await b.close()}
})();
