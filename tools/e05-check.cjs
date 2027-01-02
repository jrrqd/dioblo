// Compare matched crops and ensure changes reach the visible sprite,
// independently of the animation selection checks in e01-browser.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage();
  await p.goto('file://'+process.cwd()+'/output/Dioblo-E05.html');
  await p.waitForSelector('body[data-ready=yes]');
  const result=await p.evaluate(async()=>{
    const canvas=document.createElement('canvas');
    canvas.width=320;canvas.height=288;
    const c=canvas.getContext('2d',{willReadFrequently:true});
    let count=0,min=Infinity;
    for(let d=0;d<8;d++){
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
        if(changed<40)throw Error([d,i,changed].join(' '));
        min=Math.min(min,changed);count++;
      }
    }
    return {count,min};
  });
  assert.equal(result.count,768);
  console.log(result);
 }finally{await b.close()}
})();
