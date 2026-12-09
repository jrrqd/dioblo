// Render the game's own cinematic and title typography for link previews.
// Run with tools/serve.py on 8931 and Playwright's Chrome channel available.
const {chromium}=require('playwright');
const fs=require('node:fs');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    const page=await browser.newPage();
    await page.goto('http://127.0.0.1:8931/about.html');
    const jpeg=await page.evaluate(async()=>{
      const {logo,rule}=await import('./src/scenes/menu-art.js');
      const image=new Image();
      image.src='./assets/cinematic/04-heroes.webp';
      await image.decode();
      const canvas=document.createElement('canvas');
      canvas.width=1200;canvas.height=630;
      const ctx=canvas.getContext('2d');
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(image,0,0,1200,1200*image.height/image.width);
      const veil=ctx.createLinearGradient(0,0,0,630);
      veil.addColorStop(0,'rgba(6,5,12,.49)');
      veil.addColorStop(.19,'rgba(7,4,8,.73)');
      veil.addColorStop(.45,'rgba(12,5,4,.08)');
      veil.addColorStop(.8,'rgba(12,5,4,0)');
      veil.addColorStop(1,'rgba(8,3,4,.29)');
      ctx.fillStyle=veil;ctx.fillRect(0,0,1200,630);
      ctx.translate(600,124);ctx.scale(3.72,3.72);ctx.translate(-240,0);
      logo(ctx,0);rule(ctx,177,30,126);
      return canvas.toDataURL('image/jpeg',.89).split(',')[1];
    });
    fs.writeFileSync('assets/dioblo-15-share.jpg',Buffer.from(jpeg,'base64'));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
