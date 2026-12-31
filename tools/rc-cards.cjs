// Exercise trial choices on a narrow phone using the real bilingual panel.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage({viewport:{width:568,height:320},isMobile:true,hasTouch:true});
    await p.goto(new URL('?shot=1&scene=game&seed=17&frames=1',process.env.BASE_URL).href);
    await p.locator('#shot-report').waitFor({state:'attached'});
    const report=await p.evaluate(async()=>{
      const {app}=await import('./src/main.js');
      const {newTrial}=await import('./src/trial.js');
      const {setLanguage}=await import('./src/i18n.js');
      const {classBlessingPool}=await import('./src/data/blessings-v2.js');
      const {showTrial}=await import('./src/trial-view.js');
      const ui=app.interface,panel=ui.panel;
      let screens=0,scroll=0,horizontal=0,missing=0,unreachable=0;
      const seen=new Set();
      for(const cls of ['satria','pemburu','dukun','pesilat']){
        app.goNow('game',{trial:newTrial({cls,name:'QA'},17)});
        app.draw();
        const g=app.scene;
        for(const lang of ['id','en']){
          setLanguage(lang);
          for(let seed=1;seed<=120;seed++){
            g.trial.seed=seed;
            g.trial.phase=seed<=110?'draft':seed===111?'route':'event';
            g.char.gold=100;
            panel.replaceChildren();
            showTrial(ui,g);
            const choices=[...panel.querySelectorAll('[data-pick]')];
            screens++;
            if(panel.scrollHeight>panel.clientHeight+1)scroll++;
            if(panel.scrollWidth>panel.clientWidth+1)horizontal++;
            if(!choices.length)throw Error('No choices');
            for(const b of choices){
              seen.add(b.dataset.pick);
              if(!b.querySelector('i').style.backgroundImage || !b.innerText || b.innerText.includes('undefined'))missing++;
              if(b.scrollHeight>b.clientHeight+2 || !b.clientWidth || !b.clientHeight)unreachable++;
            }
          }
        }
      }
      return {screens,scroll,horizontal,missing,unreachable,unique:seen.size,
        absent:[...new Set(['satria','pemburu','dukun','pesilat'].flatMap(classBlessingPool))].filter(id=>!seen.has(id))};
    });
    console.log(report);
    assert.equal(report.missing+report.unreachable+report.horizontal,0);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
