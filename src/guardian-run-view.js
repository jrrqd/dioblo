import { order,runTime,startRun } from './guardian-run.js';
import { getLanguage,t } from './i18n.js';
import { fillPracticeHeroes,practiceHero } from './practice-heroes.js';
import { CLASSES } from './classes.js';
import { MONSTERS } from './data/monsters.js';
import { drawPainted } from './painted.js';
import { loadMotion } from './monster-motion.js';

function node(tag,cls,text) {
  const el=document.createElement(tag);
  el.className=cls;
  if(text!==undefined)el.textContent=text;
  return el;
}

export function openRunView(book){
  const {ui,root}=book,{app}=ui;
  if(root.hidden||app.pending)return;
  const en=getLanguage()==='en',last=ui.runResult;
  const view=node('section','run-book');
  root.hidden=true;
  ui.panel.append(view);
  const back=node('button','run-back',en?'Back':'Kembali');
  back.dataset.i18n='Tutup';
  const close=()=>{
    if(app.pending)return;
    view.remove();root.hidden=false;
    book.classes.value=picker.value;
    ui.practiceClass=picker.value;
    app.input.reset();
    book.runButton.focus({preventScroll:true});
  };
  back.addEventListener('click',close);
  const head=node('header','run-head');
  const title=en?'Six Guardians':'Enam Penjaga';
  const message=last?(last.result==='won'?(en?'All six defeated':'Enam penjaga ditaklukkan'):
    last.result==='lost'?(en?'Defeated':'Gugur'):(en?'Stopped':'Berhenti')):title;
  const score=last?message+' · '+last.splits.length+'/6 · '+runTime(last.total):message;
  head.append(node('h2','',score),back);
  const rules=node('p','run-rules',en?
    'One class, six duels. Health, spirit and potions refill after each win. One defeat ends the run. Campaign saves stay untouched.':
    'Satu kelas, enam duel. Darah, Roh, dan obat pulih tiap kemenangan. Sekali gugur, tantangan berakhir. Progres kampanye tetap aman.');
  const grid=node('ol','run-grid');
  const atlas=new Image();
  atlas.fetchPriority='high';
  atlas.src=new URL('../assets/ui/six-guardians.webp',import.meta.url).href;
  const loaded=atlas.decode().then(()=>true,()=>false);
  for(const [i,id] of order.entries()){
    const row=node('li','run-portrait');
    const backdrop=node('canvas','run-panorama'),canvas=node('canvas','run-figure');
    const w=390,h=240;
    for(const layer of [backdrop,canvas]){layer.width=w;layer.height=h;}
    loaded.then(async ok=>{
      if(!row.isConnected)return;
      if(ok){
        const x=i%3*w,y=Math.floor(i/3)*h;
        backdrop.getContext('2d').drawImage(atlas,x,y+2*h,w,h,0,0,w,h);
        canvas.getContext('2d').drawImage(atlas,x,y,w,h,0,0,w,h);
      }else{
        // A missing preview must never prevent a playable challenge.
        row.style.backgroundImage='url("'+new URL('../assets/painted/courts/'+id+'.webp',import.meta.url).href+'")';
        await loadMotion(id)?.loaded;
        drawPainted(canvas.getContext('2d'),id,'idle',0,w*.5,h*.984,false,{x:1,y:0},h*.947);
      }
      row.classList.add('illustrated');
    });
    const done=last && last.splits.length>i;
    const stopped=last && last.splits.length===i;
    const label=done?'\u2713 '+runTime(last.splits[i]):stopped?(last.result==='lost'?'× ':'· ')+runTime(last.roundTicks):String(i+1).padStart(2,'0');
    row.append(backdrop,canvas,node('span',done?'split cleared':stopped?'split stopped':'split',label),node('strong','',MONSTERS[id].name));
    grid.append(row);
  }
  const footer=node('footer','run-actions');
  const picker=node('select','');
  picker.setAttribute('aria-label',en?'Class':'Kelas');
  fillPracticeHeroes(picker,ui);
  picker.value=book.classes.value;
  const record=node('span','run-best');
  const update=()=>{
    const best=ui.runBest?.[practiceHero(picker.value).cls];
    record.textContent=best?(en?'Session best ':'Rekor sesi ')+runTime(best):
      last?t(CLASSES[last.cls].name)+' · '+runTime(last.total):(en?'Practice':'Latihan');
  };
  update();picker.addEventListener('change',update);
  const play=node('button','run-play',last?(en?'Try again':'Ulangi'):(en?'Start run':'Mulai tantangan'));
  play.addEventListener('click',()=>{
    ui.practiceClass=picker.value;
    const {cls,gender}=practiceHero(picker.value);
    startRun(app,cls,app.sceneName,gender);
  });
  footer.append(record,picker,play);
  view.append(head,rules,grid,footer);
  view.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(e.key==='Escape'){e.preventDefault();close();}
    if(e.key==='Tab' && (e.shiftKey&&e.target===back || !e.shiftKey&&e.target===play)){
      e.preventDefault();(e.shiftKey?play:back).focus();
    }
  });
  play.focus({preventScroll:true});
}
