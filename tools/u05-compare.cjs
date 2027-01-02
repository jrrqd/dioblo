const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const page=await b.newPage({viewport:{width:1400,height:1080}});
  await page.goto(pathToFileURL(process.cwd()+'/docs/u05/index.html').href);
  for(const [mode,sx,sy,w,h,k] of [['desktop',360,574,560,138,1],['mobile',600,269,244,62,2],['small',324,200,244,59,2]]){
    await page.evaluate(async({mode,sx,sy,w,h,k})=>{
      const rows=[['solo','Solo'],['trial','Uji Pusaka · tahap 3'],['start','Uji Pusaka · tahap 1 (EN)'],['large','Solo · 140% (EN)'],['ready','Semua siap']];
      const el=document.createElement('canvas');
      el.width=w*k*2+12;el.height=44+rows.length*(h*k+34);
      const g=el.getContext('2d');
      g.fillStyle='#131414';g.fillRect(0,0,el.width,el.height);
      for(const [i,stage] of ['before','after'].entries()){
        const x=i*(w*k+12);
        g.font='bold 21px Georgia';g.fillStyle=i?'#f6ca80':'#e1d4c1';g.fillText(i?'Sesudah':'Sebelum',x+12,28);
        for(const [r,[scene,label]] of rows.entries()){
          const img=new Image();img.src=mode+'-'+scene+'-'+stage+'.png';await img.decode();
          const dy=44+r*(h*k+34);
          g.font='15px system-ui';g.fillText(label,x+12,dy+22);
          if(!r){g.textAlign='right';g.fillText(img.width+' × '+img.height,x+w*k-12,27);g.textAlign='left'}
          g.drawImage(img,sx,sy,w,h,x,dy+34,w*k,h*k);
        }
      }
      document.body.replaceChildren(el);
    },{mode,sx,sy,w,h,k});
    await page.locator('canvas').screenshot({path:'docs/u05/'+mode+'.png'});
  }
 }finally{await b.close()}
})();
