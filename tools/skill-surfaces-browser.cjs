// Render every active spell through the normal UI. The independent slot
// expectations catch an old sheet, wrong class row or off-by-one summon.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.BASE_URL || 'http://127.0.0.1:8931/';
const classes=['satria','pemburu','dukun','pesilat'];
function expected(id) {
  const silat=id==='pesilat';
  return Array.from({length:5},(_,i)=>[
    silat?'silat-icons.webp':'kraton-skills-v2.webp',
    silat?i%3:i,silat?Math.floor(i/3):classes.indexOf(id),
  ]);
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(new URL('?shot=1&scene=classSelect&frames=1',base).href);
    await page.locator('#shot-report').waitFor({state:'attached',timeout:90000});
    const painted=await page.evaluate(async ids=>{
      const {app}=await import('./src/main.js');
      const {makeCharacter}=await import('./src/classes.js');
      const {loadSkillArt}=await import('./src/painted.js');
      if(!await loadSkillArt())throw Error('Missing spell atlas');
      const canvas=document.createElement('canvas');canvas.width=480;canvas.height=270;
      const ctx=canvas.getContext('2d'),draw=ctx.drawImage.bind(ctx);
      let calls=[];
      ctx.drawImage=(sheet,...args)=>{
        if(sheet.src && /(?:skills|silat-icons)[^/]*\.webp(?:[?#].*)?$/.test(sheet.src) && args.length===8) {
          calls.push([new URL(sheet.src).pathname.split('/').pop(),args[0]/args[2],args[1]/args[3]]);
        }
        draw(sheet,...args);
      };
      function capture(fn){calls=[];fn();return calls.slice();}
      function styleTile(el,pseudo) {
        const css=getComputedStyle(el,pseudo);
        const file=css.backgroundImage.split('/').at(-1).split('"')[0];
        const [w,h]=css.backgroundSize.split(' ').map(parseFloat);
        const [x,y]=css.backgroundPosition.split(' ').map(parseFloat);
        return [file,Math.round(x*(w/100-1)/100),Math.round(y*(h/100-1)/100)];
      }
      const results={};
      for(const id of ids) {
        app.character=makeCharacter(id,'Uji');
        app.goNow('classSelect');
        const chooser=app.scene;
        chooser.setSelection(id,'female');
        const selection=capture(()=>chooser.drawDetails(ctx,true));
        app.goNow('hub');const hub=app.scene;
        hub.openPanel('kitab');hub.layoutPanel();
        const kitab=capture(()=>hub.drawKitab(ctx));
        app.goNow('game',{depth:1,seed:8220});
        const g=app.scene;app.interface.update();
        const touch=[...app.interface.controls.querySelectorAll('[data-action^=skill]')].map(el=>styleTile(el,'::before'));
        app.interface.controls.hidden=true;
        const combat=capture(()=>g.hud.draw(ctx,g));
        g.showInv=true;app.interface.update();
        app.interface.panel.querySelector('[data-focus-key=skills]').click();app.interface.update();
        const buttons=[...app.interface.panel.querySelectorAll('.spell-slots button')];
        const bag=buttons.map(el=>styleTile(el.querySelector('.pack-spell-icon')));
        const inspected=buttons.map(el=>{
          el.click();return styleTile(app.interface.panel.querySelector('.pack-spell>.pack-spell-icon'));
        });
        results[id]={selection,kitab,combat,touch,bag,inspected};
      }
      return results;
    },classes);
    for(const cls of classes)for(const [surface,crops] of Object.entries(painted[cls]))assert.deepEqual(crops,expected(cls),cls+' '+surface);
    await page.goto(new URL('about.html#heroes',base).href);
    for(const cls of classes){
      const card=page.locator('#heroes article').filter({has:page.locator('[data-class="'+cls+'"]')});
      await card.locator('summary').click();
      const crops=await card.locator('.gallery-skill-icon').evaluateAll(icons=>icons.map(el=>{
        const css=getComputedStyle(el),[w,h]=css.backgroundSize.split(' ').map(parseFloat);
        const [x,y]=css.backgroundPosition.split(' ').map(parseFloat);
        return [css.backgroundImage.split('/').at(-1).split('"')[0],Math.round(x*(w/100-1)/100),Math.round(y*(h/100-1)/100)];
      }));
      assert.deepEqual(crops,expected(cls),cls+' gallery');
      if(cls==='pemburu')assert.equal(await card.locator('.gallery-skills li').last().innerText(),'Kawanan Kera');
    }
    assert.deepEqual(errors,[]);
    console.log('20 active spell crops matched across the chooser, Kitab, combat HUD, touch buttons, bag strip, inspected detail and public class cards.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
