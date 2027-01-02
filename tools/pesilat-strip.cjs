// Review actual transition samples side by side, preserving the foot line.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({viewport:{width:1220,height:500}});
  await p.goto(process.env.BASE_URL+'docs/pesilat/index.html');
  await p.waitForSelector('body[data-ready=yes]');
  await p.evaluate(async()=>{
    const panel=document.createElement('canvas');
    panel.width=1220;panel.height=500;
    const ctx=panel.getContext('2d');ctx.fillStyle='#121516';ctx.fillRect(0,0,1220,500);
    ctx.fillStyle='#eed19a';ctx.font='24px Georgia';ctx.fillText('Pesilat    /    Baju Gelap · Kalung Gelap',25,34);
    ctx.font='16px system-ui';ctx.fillText('Tampak belakang',1040,32);
    kit=3;zoom=false;const frames=[0,2,7,13,17,19];
    const names=['Diam','Jalan','Serang','Mantra','Dash','Terkena hit'];
    for(const [j,t] of frames.entries()){
      await show(4,8,t);
      const x=134+j*179;
      ctx.textAlign='center';ctx.font='16px system-ui';ctx.fillStyle='#e4d3b0';ctx.fillText(names[j],x+88,68);
      for(let k=0;k<2;k++){
        const y=80+k*207;
        ctx.fillStyle=k?'#202a29':'#292829';ctx.fillRect(x,y,176,202);
        ctx.drawImage(cards[1].views[k],60,27,200,210,x,y+6,176,185);
      }
    }
    ctx.textAlign='left';
    for(let i=0;i<2;i++){
      ctx.fillStyle=i?'#f1c878':'#ded2bc';ctx.font='22px Georgia';
      ctx.fillText(i?'Pesilat':'Lama',24,174+i*207);
      ctx.font='15px system-ui';ctx.fillText(i?'Sesudah':'Sebelum',24,197+i*207);
    }
    panel.id='strip';document.body.prepend(panel);
  });
  await p.locator('#strip').screenshot({path:'docs/pesilat/transisi.png'});
  await p.evaluate(async()=>{await show(4,8,0);for(let i=0;i<22;i++)step(1)});
  assert.equal(await p.evaluate(()=>f),0);
 }finally{await b.close()}
})();
