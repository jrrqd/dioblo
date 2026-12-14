// Run in a local browser with ?shot=1&scene=hub&panel=gema&frames=5.
// await (await import('./tools/primbon-navigation.mjs')).verifyPrimbon()
// The deterministic capture isolates the save and lets us advance the real AI.
function assert(ok,detail) { if(!ok)throw new Error(detail); }

export async function verifyPrimbon({entry='hub',language='id'}={}) {
  assert(new URLSearchParams(location.search).has('shot'),'Open a deterministic shot first.');
  assert(['hub','title'].includes(entry),'Unknown return destination.');
  const {app}=await import('../src/main.js');
  const {BOSS_MOVES}=await import('../src/boss-moves.js');
  const {setLanguage}=await import('../src/i18n.js');
  const ui=app.interface,pad=app.input.pad;
  setLanguage(language);
  app.goNow(entry);
  if(entry==='hub')app.scene.openPanel('gema');
  else app.scene.panel='gema';
  ui.signature='';
  app.draw();
  const snapshot=JSON.stringify(app.data);
  const choose=(select,value)=>{
    select.value=value;select.dispatchEvent(new Event('change',{bubbles:true}));
  };
  const advance=()=>{
    for(let i=0;app.pending && i<15;i++)app.step();
    assert(!app.pending,'Scene transition stalled.');
    app.draw();
  };
  const send=(dir,confirm=false)=>pad.dialog(ui.panel,confirm?1:0,dir,'dialog:bestiary');
  const root=ui.panel;
  const fits=(node,box)=>{
    const r=node.getBoundingClientRect(),p=box.getBoundingClientRect();
    return r.width>0 && r.height>0 && r.top>=p.top-1 && r.bottom<=p.bottom+1 && r.left>=p.left-1 && r.right<=p.right+1;
  };
  let a=ui.archive;
  choose(a.filter,'boss');
  assert(a.ids.length===7 && a.ids.includes('kumbookarno'),'Boss filter lost an entry.');
  let records=0;
  for(const [id,moves] of Object.entries(BOSS_MOVES)) {
    a.select(id);
    if(!a.showMoves)a.openGuide(true);
    for(const move of moves) {
      const row=a.moveButtons.get(move.kind);
      row.click();a.draw(0);a.draw(move.windup+.05);
      assert(a.move===move && row.getAttribute('aria-pressed')==='true','Wrong move selected '+move.kind);
      assert(a.moveLabel.textContent===(language==='en'?move.nameEn:move.name),'Caption '+move.kind);
      assert(fits(row,root.querySelector('.boss-moves')),'Selected move is clipped '+move.kind);
      const c=a.canvas.getBoundingClientRect(),caption=a.caption.getBoundingClientRect();
      assert(c.height>0 && c.bottom<=caption.top+1 && caption.bottom<=a.controls.getBoundingClientRect().top+1,'Caption overlap');
      assert([a.classes,a.study,a.train].every(b=>fits(b,root) && b.offsetHeight>=44),'Practice controls outside panel');
      assert(root.scrollWidth<=root.clientWidth+1 && root.scrollHeight<=root.clientHeight+1,'Overflow');
      records++;
    }
  }
  a.turnButton.click();
  assert(a.back && a.caption.hidden,'Back view not applied.');
  a.turnButton.click();assert(!a.back,'Front view not restored.');
  a.select('nyai_roro_kidul');
  a.moveButtons.get('breakers').click();
  choose(a.classes,'dukun');
  const tab=root.querySelector('.guide-switch button');
  tab.click();pad.clearFocus();send('');
  assert(pad.controls.every(c=>!c.matches('.move-row')),'Hidden move on controller route.');
  a.study.click();
  assert(a.showMoves && a.move.kind==='breakers','Choose a move failed.');
  const passes=[];
  for(let trial=0;trial<2;trial++) {
    if(trial===0)a.study.click();
    else {
      pad.clearFocus();send('');
      assert(document.activeElement===a.study,'Controller focus lost on return.');
      send('',true);
    }
    advance();
    const g=app.scene;
    assert(g.practice && g.drill?.kind==='breakers','Wrong drill payload');
    for(let i=0;i<1000 && !g.practiceResult && g.drill.attempts<3;i++)app.step();
    assert(g.drill.attempts===3,'Move did not repeat');
    passes.push({...g.drill});
    app.input.justPressed.add('menu');app.step();advance();
    a=ui.archive;
    assert(app.sceneName===entry && a.filter.value==='boss' && a.id==='nyai_roro_kidul','Lost index after drill.');
    assert(a.move.kind==='breakers' && a.showMoves && a.classes.value==='dukun','Lost drill configuration.');
    assert(document.activeElement===a.study && a.status.textContent.includes('3'),'Missing result or focus.');
    assert(fits(a.moveButtons.get('breakers'),root.querySelector('.boss-moves')),'Restored move clipped by drill summary.');
  }
  a.train.click();advance();
  assert(app.scene.practice && !app.scene.drill,'Full duel inherited a drill.');
  app.input.justPressed.add('menu');app.step();advance();
  assert(document.activeElement===ui.archive.train,'Full duel replay lost focus.');
  assert(fits(ui.archive.moveButtons.get('breakers'),root.querySelector('.boss-moves')),'Restored move clipped after duel.');
  assert(JSON.stringify(app.data)===snapshot,'Drill changed campaign.');
  return {entry,language,width:innerWidth,height:innerHeight,records,passes};
}
