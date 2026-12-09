// Check all eight art crops and their accessible controls on the released gallery.
const {chromium}=require('playwright'), assert=require('node:assert/strict');
const base=process.env.BASE_URL||'http://127.0.0.1:8931/';
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  for(const [width,height] of [[1280,720],[667,375],[390,844]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:width<700});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(new URL('about.html#heroes',base).href);
   const first=p.locator('#heroes .portrait-open').first();await first.click();
   const dialog=p.locator('#portrait-dialog');await dialog.waitFor();
   for(const name of ['Satria','Pemburu','Dukun','Pesilat']){
    assert.equal(await dialog.locator('h2').textContent(),name);
    await dialog.locator('.portrait-crop.is-paired').waitFor();
    for(const appearance of ['male','female']){
     await dialog.locator('input[value="'+appearance+'"]').check();
     const state=await dialog.evaluate(d=>{
      const img=d.querySelector('#portrait-image'),box=d.getBoundingClientRect();
      return {src:img.src,alt:img.alt,chosen:d.querySelector('input:checked').value,
       inside:box.top>=-1 && box.left>=-1 && box.right<=innerWidth+1 && box.bottom<=innerHeight+1};
     });
     assert.ok(state.src.endsWith('epic-'+name.toLowerCase()+'.webp'));
     assert.equal(state.chosen,appearance);assert.ok(state.alt.includes(appearance));assert.ok(state.inside);
    }
    await dialog.getByRole('button',{name:'Next class'}).click();
   }
   await p.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
   assert.ok(await first.evaluate(e=>document.activeElement===e));
   assert.deepEqual(errors,[]);
   console.log('All 8 gallery portraits, keyboard focus return, '+width+'x'+height+' passed');
   await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
