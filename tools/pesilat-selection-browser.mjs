// Open ?shot=1&scene=classSelect in a local browser, then run
// await (await import('./tools/pesilat-selection-browser.mjs')).verifyHeroChooser()
const assert=(ok,message)=>{if(!ok)throw Error(message);};

export async function verifyHeroChooser({language='id'}={}){
  const q=new URLSearchParams(location.search);
  assert(q.has('shot') && q.get('scene')==='classSelect','Open a classSelect shot.');
  const {app}=await import('../src/main.js');
  const {setLanguage}=await import('../src/i18n.js');
  const {drawHeroPortrait}=await import('../src/hero-portraits.js');
  const {makeCharacter}=await import('../src/classes.js');
  const previous=app.data.character;
  // The standalone gallery can open on a fresh save. Use the isolated
  // shot's in-memory copy to exercise the existing-run confirmation.
  app.data.character=makeCharacter('satria','Uji');
  setLanguage(language);
  app.goNow('classSelect');
  const s=app.scene,input=app.input;
  await s.heroReady;
  const data=JSON.stringify(app.data);
  const tap=(x,y)=>{
    const r=app.canvas.getBoundingClientRect();
    for(const type of ['pointerdown','pointerup']){
      const event=new PointerEvent(type,{pointerType:'touch',pointerId:217,
        clientX:r.left+r.width*x/480,clientY:r.top+r.height*y/270,bubbles:true,cancelable:true});
      app.canvas.dispatchEvent(event);
      if(type==='pointerdown'){s.update(input);input.endFrame();}
    }
  };
  const key=(key,code)=>{
    const target=s.editor||window;
    target.dispatchEvent(new KeyboardEvent('keydown',{key,code,bubbles:true,cancelable:true}));
    s.update(input);input.endFrame();
    target.dispatchEvent(new KeyboardEvent('keyup',{key,code,bubbles:true,cancelable:true}));
  };
  const ids=['satria','pemburu','dukun','pesilat'];
  const sample=document.createElement('canvas');
  sample.width=48;sample.height=96;
  const c=sample.getContext('2d',{willReadFrequently:true});
  const images=new Set();
  for(const gender of ['male','female']){
    tap(gender==='male'?343:421,23);
    for(const [i,id] of ids.entries()){
      tap(51+80*i,123);
      assert(s.sel===i && s.gender===gender,'Pointer hit missed '+id+' '+gender);
      assert(drawHeroPortrait(c,id,gender,0,0,48,96),'Portrait missing '+id+' '+gender);
      const {data:p}=c.getImageData(0,0,48,96);
      let sum=2166136261;
      for(let j=0;j<p.length;j+=16)sum=Math.imul(sum^p[j],16777619);
      images.add(sum);
    }
  }
  assert(images.size===8,'Two portrait crops are identical.');
  tap(45,234);
  assert(s.editor===document.activeElement,'The name editor did not get focus.');
  s.editor.value='Laras Jingga';key('Enter','Enter');
  assert(s.name==='Laras Jingga' && !s.editor,'Name commit failed.');
  tap(30,140);tap(278,119);
  assert(s.name==='Laras Jingga','Class changes should preserve a custom name.');
  tap(45,234);s.editor.value='Cancel';key('Escape','Escape');
  assert(s.name==='Laras Jingga','Editor cancellation changed the name.');
  tap(394,242);
  assert(s.confirming && s.confirmIndex===0,'Replace prompt must start on Back.');
  key('ArrowRight','ArrowRight');
  assert(s.confirmIndex===1,'Cannot reach Replace.');
  key('Escape','Escape');
  assert(!s.confirming,'Cannot dismiss replacement dialog.');
  assert(data===JSON.stringify(app.data),'Browsing changed the campaign.');
  app.data.character=previous;
  s.t=1;app.draw();
  assert(s.plate?.width===app.canvas.width,'Cache resolution drifted.');
  assert(!app.fatal,'Scene raised a fatal error.');
  return {language,class:ids[s.sel],gender:s.gender,name:s.name,distinctPortraits:images.size,
    buttonHeight:Math.round(38*app.canvas.getBoundingClientRect().width/480),viewport:[innerWidth,innerHeight]};
}
