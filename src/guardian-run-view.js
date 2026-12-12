import { order,runTime,startRun,guardianRecords } from './guardian-run.js';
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

// The sign remains legible without the green and red ink.
function delta(ticks,en){
  const amount=(Math.abs(ticks)/60).toFixed(2);
  const sign=ticks===0?'±':ticks<0?'\u2212':'+';
  const mark=node('span','run-delta',sign+(en?amount+'s':amount.replace('.',',')+' dtk'));
  mark.dataset.pace=ticks===0?'even':ticks<0?'ahead':'behind';
  return mark;
}

function resultTitle(last,en){
  if(last.result==='lost')return en?'Defeated':'Gugur';
  if(last.result!=='won')return en?'Stopped':'Berhenti';
  if(last.improved)return en?'New personal best':'Rekor baru';
  if(last.previous?.total===last.total)return en?'Personal best matched':'Rekor disamai';
  return en?'All six defeated':'Enam penjaga ditaklukkan';
}

export function openRunView(book){
  const {ui,root}=book,{app}=ui;
  if(root.hidden||app.pending)return;
  const en=getLanguage()==='en',last=ui.runResult;
  const clock=ticks=>runTime(ticks,2).replace('.',en?'.':',');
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
  const heading=node('h2','',title);
  const compare=node('button','run-compare');
  const previousLabel=en?'Previous best':'Rekor lama';
  const {records}=guardianRecords(ui);
  head.append(heading,compare,back);
  const rules=node('p','run-rules');
  rules.setAttribute('role','status');
  const instructions=en?
    'One class, six duels. Health, spirit and potions refill after each win. One defeat ends the run. Campaign saves stay untouched.':
    'Satu kelas, enam duel. Darah, Roh, dan obat pulih tiap kemenangan. Sekali gugur, tantangan berakhir. Progres kampanye tetap aman.';
  const grid=node('ol','run-grid'),plates=[];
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
    const times=node('div','run-times');
    plates.push(times);
    row.append(backdrop,canvas,times,node('strong','',MONSTERS[id].name));
    grid.append(row);
  }
  const footer=node('footer','run-actions');
  const picker=node('select','');
  picker.setAttribute('aria-label',en?'Class':'Kelas');
  fillPracticeHeroes(picker,ui);
  picker.value=book.classes.value;
  const record=node('span','run-best');
  const play=node('button','run-play');
  let comparing=false;
  const update=()=>{
    const cls=practiceHero(picker.value).cls;
    const hero=t(CLASSES[cls].name);
    const best=records[cls];
    const attempt=last?.cls===cls?last:null;
    const prior=attempt?.previous;
    const result=comparing?null:attempt;
    const route=comparing?prior:best;
    compare.hidden=!prior;
    compare.textContent=comparing?(en?'Your run':'Hasilmu'):previousLabel;
    compare.setAttribute('aria-pressed',String(comparing));
    play.textContent=attempt?(en?'Try again':'Ulangi'):(en?'Start run':'Mulai tantangan');
    const label=best?.saved?(en?'Best time':'Rekor'):(en?'Session best':'Rekor sesi');
    record.textContent=best?label+' · '+clock(best.total):(en?'Practice':'Latihan');
    heading.textContent=result?resultTitle(result,en)+' · '+result.splits.length+'/'+order.length+' · '+clock(result.total):
      comparing?previousLabel+' · '+clock(prior.total):title;
    if(comparing){
      rules.textContent=hero+' · '+(en?'Duel times from your previous best run.':'Waktu tiap duel pada rekor sebelumnya.');
    }else if(result && prior && result.splits.length){
      // Compare completed duels only. A defeat in the next duel does
      // not turn the unfinished attempt into a faster full run.
      const count=result.splits.length;
      const before=prior.splits.slice(0,count).reduce((a,b)=>a+b,0);
      const current=result.splits.reduce((a,b)=>a+b,0);
      const through=count===order.length?'':(en?'Through ':'Hingga ')+MONSTERS[order[count-1]].name+' · ';
      rules.replaceChildren(through||hero+' · ',delta(current-before,en),
        (en?' vs previous best ':' dari rekor lama ')+clock(before));
    }else if(result?.improved){
      rules.textContent=hero+' · '+(en?'First clear. Your next run will show time differences for each duel.':
        'Kemenangan pertama. Selisih waktu tiap duel akan tampil pada percobaan berikutnya.');
    }else if(result){
      rules.textContent=hero+' · '+(en?'Defeat all six guardians to set a time.':'Kalahkan keenam penjaga untuk mencatat waktu.');
    }else rules.textContent=instructions;
    for(const [i,times] of plates.entries()){
      const badge=node('span','split');
      times.replaceChildren(badge);
      const done=result && i<result.splits.length;
      const stopped=result && i===result.splits.length;
      badge.className=done?'split cleared':stopped?'split stopped':'split';
      if(done){
        badge.textContent='\u2713 '+clock(result.splits[i]);
        if(prior)times.append(delta(result.splits[i]-prior.splits[i],en));
      }else if(stopped)badge.textContent=(result.result==='lost'?'× ':'· ')+clock(result.roundTicks);
      else badge.textContent=String(i+1).padStart(2,'0')+(!result && route?' · '+clock(route.splits[i]):'');
    }
  };
  update();
  picker.addEventListener('change',()=>{comparing=false;update();});
  compare.addEventListener('click',()=>{comparing=!comparing;update();});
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
    const first=compare.hidden?back:compare;
    if(e.key==='Tab' && (e.shiftKey&&e.target===first || !e.shiftKey&&e.target===play)){
      e.preventDefault();(e.shiftKey?play:first).focus();
    }
  });
  play.focus({preventScroll:true});
}
