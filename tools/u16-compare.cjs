const out='docs/u16/';
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const page=await b.newPage({viewport:{width:1750,height:1600}});
  await page.goto(pathToFileURL(process.cwd()+'/'+out+'index.html').href);
  const count=await page.evaluate(async()=>{
    let n=0;
    for(const mode of document.querySelector('#mode').options){
      document.querySelector('#mode').value=mode.value;
      for(const opt of document.querySelector('#scene').options){
        document.querySelector('#scene').value=opt.value;show();
        const [a,b]=document.querySelectorAll('main:first-of-type img');
        await Promise.all([a.decode(),b.decode()]);
        if(a.naturalWidth!==b.naturalWidth||a.naturalHeight!==b.naturalHeight||
           [a.naturalWidth,a.naturalHeight].join(' × ')!==mode.textContent)throw Error(a.src);
        n++;
      }
    }
    return n;
  });
  console.log(count,'native pairs');
  for(const [mode,w,h] of [['desktop',800,450],['mobile',844,390],['small',568,320]]){
    await page.evaluate(async({mode,w,h})=>{
      const el=document.createElement('canvas'),g=el.getContext('2d');
      el.width=w*2+10;el.height=(h+38)*4;
      g.fillStyle='#131414';g.fillRect(0,0,el.width,el.height);
      g.imageSmoothingQuality='high';
      for(const [j,scene] of ['pintujelajah-id','meditasi-id','hud','skills'].entries()){
        for(const [i,stage] of ['before','after'].entries()){
          const img=new Image();img.src=mode+'-'+scene+'-'+stage+'.png';await img.decode();
          const x=i*(w+10),y=j*(h+38);
          g.font='bold 20px Georgia';g.fillStyle=i?'#f6ca80':'#e1d4c1';
          g.fillText((i?'Sesudah':'Sebelum')+'   ·   '+['PINTU JELAJAH','MEDITASI','HUD','JURUS'][j],x+13,y+26);
          g.textAlign='right';g.font='14px system-ui';g.fillText(img.width+' × '+img.height,x+w-14,y+25);g.textAlign='left';
          g.drawImage(img,x,y+38,w,h);
        }
      }
      document.body.replaceChildren(el);
    },{mode,w,h});
    await page.locator('canvas').screenshot({path:out+mode+'.png'});
    const rect=await page.locator('canvas').boundingBox();
    await page.screenshot({path:out+mode+'-preview.png',clip:{...rect,height:2*(h+38)}});
    if(mode==='small'){
      await page.locator('canvas').evaluate(el=>el.style.filter='grayscale(1)');
      await page.locator('canvas').screenshot({path:out+'grayscale.png'});
    }
  }
 }finally{await b.close()}
})();
