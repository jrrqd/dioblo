const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const page=await b.newPage({viewport:{width:1300,height:1550}});
  await page.goto(pathToFileURL(process.cwd()+'/docs/u06/index.html').href);
  for(const mode of ['desktop','mobile','small']){
    await page.evaluate(async mode=>{
      const scene=mode==='small'?'pintujelajah':'kitab';
      const el=document.createElement('canvas'),g=el.getContext('2d');
      for(const [i,stage] of ['before','after'].entries()){
        const img=new Image();img.src=mode+'-'+scene+'-'+stage+'.png';await img.decode();
        if(!i){el.width=img.width;el.height=(img.height+40)*2}
        const y=i*(img.height+40);
        g.fillStyle='#131414';g.fillRect(0,y,img.width,40);
        g.font='bold 20px Georgia';g.fillStyle=i?'#f6ca80':'#e1d4c1';g.fillText(i?'Sesudah':'Sebelum',14,y+27);
        g.textAlign='right';g.font='14px system-ui';g.fillText(img.width+' × '+img.height,img.width-14,y+26);g.textAlign='left';
        g.drawImage(img,0,y+40);
      }
      document.body.replaceChildren(el);
    },mode);
    await page.locator('canvas').screenshot({path:'docs/u06/'+mode+'.png'});
  }
 }finally{await b.close()}
})();
