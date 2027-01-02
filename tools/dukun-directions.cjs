// Contact sheet from the same captures as the interactive viewer.
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:990}});
    await page.goto(process.env.BASE_URL+'docs/dukun/index.html');
    await page.waitForSelector('body[data-ready=yes]');
    await page.evaluate(async()=>{
      grid=true;kit=1;zoom=false;
      await show(0,1,2);
      const sheet=document.createElement('canvas');
      sheet.width=1440;sheet.height=990;
      const g=sheet.getContext('2d');
      g.fillStyle='#111617';g.fillRect(0,0,1440,990);
      g.fillStyle='#f6d390';g.font='30px Georgia';
      g.fillText('Dukun    /    Tongkat Roh & Tameng',30,44);
      g.font='18px system-ui';g.fillText('Jalan    ·    frame 3 / 4',1204,42);
      for(let d=0;d<8;d++){
        const x=148+d*160;
        g.textAlign='center';g.fillStyle='#eadcc5';g.font='15px system-ui';
        g.fillText(dirs[d],x+79,88);
        for(let row=0;row<4;row++){
          const y=105+row*216+(row>=2?12:0),v=row%2;
          g.fillStyle=v?'#1b2828':'#272526';g.fillRect(x,y,157,211);
          g.drawImage(cards[d*2+(row>>1)].views[v],81,14,158,210,x,y,157,210);
          if(!d){
            g.textAlign='left';g.font='23px Georgia';g.fillStyle='#f4daac';
            g.fillText(row<2?'Pria':'Wanita',24,y+90);
            g.font='16px system-ui';g.fillText(v?'Sesudah':'Sebelum',24,y+118);
          }
        }
      }
      sheet.id='review';document.body.prepend(sheet);
    });
    await page.locator('#review').screenshot({path:'docs/dukun/delapan-arah.png'});
  }finally{await browser.close()}
})();
