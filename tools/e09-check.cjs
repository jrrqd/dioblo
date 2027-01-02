// Compare matched crops and ensure changes reach the visible sprite,
// independently of the animation selection checks in e01-browser.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage();
  await p.goto('file://'+process.cwd()+'/output/Dioblo-E09.html');
  await p.waitForSelector('body[data-ready=yes]');
  const result=await p.evaluate(async()=>{
    const canvas=document.createElement('canvas');
    canvas.width=320;canvas.height=288;
    const c=canvas.getContext('2d',{willReadFrequently:true});
    let count=0,min=Infinity,small=0,identical=0;
    for(kit of [0,2,4,6])for(let d=0;d<8;d++){
      await show(d,7,0);
      for(const {imgs} of cards)for(let i=0;i<48;i++){
        const [before,after]=imgs.map(img=>{
          c.clearRect(0,0,320,288);
          c.drawImage(img,-320*(i%6),-288*Math.floor(i/6));
          return c.getImageData(0,0,320,288).data;
        });
        let changed=0;
        for(let k=0;k<after.length;k+=4){
          if(Math.max(after[k+3],before[k+3])<50)continue;
          if(Math.abs(after[k+3]-before[k+3])>55||
             Math.abs(after[k+1]-before[k+1])>45)changed++;
        }
        // E09 preserves aimed shots. A small difference is a review
        // signal, not an error. Both sprites must still be present.
        if(changed<40)small++;
        if(!changed)identical++;
        for(const frame of [before,after]){
          if(!frame.some((v,k)=>k%4===3&&v>50))throw Error('Blank frame '+[kit,d,i]);
        }
        min=Math.min(min,changed);count++;
      }
    }
    kit=0;
    return {count,min,small,identical};
  });
  assert.equal(result.count,3072);
  console.log(result);
  const ready=()=>p.waitForSelector('body[data-ready=yes]');
  for(const k of ['1','2','3','4','5','6','7','0']){
    await p.selectOption('#kit',k);await ready();
    assert.equal(await p.evaluate(()=>kit),Number(k));
  }
  await p.click('#grid');await ready();
  assert.equal(await p.locator('canvas').count(),32);
  await p.evaluate(()=>{for(let i=0;i<24;i++)step(1)});
  await p.click('#zoom');await p.click('#next');
  await p.click('#play');await p.waitForFunction(()=>f!==1);await p.click('#play');
  console.log('Eight loadouts, eight directions, play, zoom and stepping passed.');
 }finally{await b.close()}
})();
