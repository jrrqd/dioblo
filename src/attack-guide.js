import { getLanguage, t } from './i18n.js';
import { BOSS_MOVES, RECOVERY_BONUS } from './boss-moves.js';

const TAU=Math.PI*2;
function tag(name,cls,value) {
  const el=document.createElement(name);
  el.className=cls;
  if(value!==undefined)el.textContent=value;
  return el;
}

// Tiny top-down diagrams of the warning shapes. All distances are schematic.
function diagram(move) {
  const canvas=tag('canvas','move-shape');
  canvas.width=canvas.height=108;
  canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d');
  ctx.scale(3,3);ctx.translate(18,18);
  function circle(x,y,r,fill=true) {
    ctx.beginPath();ctx.arc(x,y,r,0,TAU);
    if(fill)ctx.fill();
    ctx.stroke();
  }
  function blade(angle,length,width) {
    ctx.save();ctx.rotate(angle);ctx.fillRect(-width/2,-length,width,length);ctx.strokeRect(-width/2,-length,width,length);ctx.restore();
  }
  function wedge(angle,arc) {
    ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,14,angle-arc/2,angle+arc/2);ctx.closePath();
    ctx.fill();ctx.stroke();
  }
  ctx.lineWidth=.65;ctx.strokeStyle='#a98e5b80';ctx.fillStyle='#0b1218';circle(0,0,17);
  ctx.strokeStyle=move.color;ctx.fillStyle=move.color+'50';
  switch(move.shape) {
    case 'ring':case 'eclipse':
      circle(0,0,14);ctx.fillStyle='#0b1218';circle(0,0,5);break;
    case 'fan':
      ctx.translate(0,10);
      for(let i=0;i<move.count;i++)blade((i-(move.count-1)/2)*move.spread,21,1.3);
      break;
    case 'tide':case 'wave':case 'rush':
      ctx.rotate(Math.PI/5);
      for(const x of move.shape==='tide'?[-10,0,10]:[0]){
        ctx.fillRect(x-2,-11,4,22);ctx.strokeRect(x-2,-11,4,22);
      }
      break;
    case 'sector':wedge(-Math.PI/2,move.arc);break;
    case 'wings':wedge(-Math.PI/2-1.06,move.arc);wedge(-Math.PI/2+1.06,move.arc);break;
    case 'wheel':case 'spokes':case 'cross':
      for(let i=0;i<(move.arms||4);i++) {
        const a=TAU*i/(move.arms||4)+Math.PI/4;
        if(move.shape==='wheel')wedge(a,move.arc);else blade(a,14,2);
      }
      break;
    case 'seals':case 'stones':
      ctx.rotate(move.shape==='seals'?0:Math.PI/2);
      for(const x of [-10,0,10])circle(x,0,5);
      break;
    case 'pools':
      circle(0,-6,5);circle(-8,4,5);circle(8,4,5);break;
    case 'garden':
      circle(0,0,3.5);
      for(let i=0;i<5;i++)circle(Math.sin(i*TAU/5)*10,-Math.cos(i*TAU/5)*10,3.5);
      break;
    default:circle(0,0,11);circle(0,0,3,false);
  }
  return canvas;
}

export function addGuide(copy,lore,id,archive) {
  const moves=BOSS_MOVES[id];
  archive.openGuide=null;
  if(!moves){copy.append(lore);return;}
  const en=getLanguage()==='en';
  const nav=tag('div','guide-switch');
  const list=tag('ol','boss-moves');
  const bonus=Math.round(RECOVERY_BONUS*100)+'%';
  for(const move of moves) {
    const item=tag('li','move-item');
    const row=tag('button','move-row');
    row.type='button';
    row.dataset.move=move.kind;
    row.style.setProperty('--accent',move.color);
    archive.moveButtons.set(move.kind,row);
    row.addEventListener('click',()=>{
      archive.move=move;
      archive.ui.lastMove=move.kind;
      archive.play('attack');
      archive.updateTrial();
      row.scrollIntoView({block:'nearest',inline:'nearest'});
    });
    const note=tag('span','move-copy');
    const phase=t('Fase')+' '+['','I','II','III'][move.minPhase];
    const meta=tag('span','move-meta',phase);
    if(move.finisher)meta.append(tag('span','move-finisher',' · '+t('Jurus pamungkas')));
    const name=en?move.nameEn:move.name;
    const seconds=tag('span','move-speed',(en?move.windup.toFixed(2):move.windup.toFixed(2).replace('.',','))+' s');
    seconds.title=t('Waktu ancang-ancang');
    seconds.setAttribute('aria-label',seconds.title+' '+seconds.textContent);
    note.append(meta,tag('strong','move-name',name),tag('span','move-hint',en?move.hintEn:move.hint));
    row.append(diagram(move),note,seconds);item.append(row);list.append(item);
  }
  list.append(tag('li','move-opening',en?'Deal '+bonus+' more damage during recovery.':'Saat bos memulihkan diri, seranganmu lebih kuat '+bonus+'.'));
  list.append(tag('li','move-opening',en?'In move drills, jade footprints mark a gap you can still walk to.':'Saat latihan jurus, jejak giok menandai celah yang masih bisa dicapai dengan berjalan.'));
  // Invisible controls are disabled so neither the pad nor keyboard can activate
  // a drill the player can't currently see.
  const show=(visible,remember=true)=>{
    archive.showMoves=visible;
    if(remember)archive.ui.archiveTab=visible?'patterns':'story';
    lore.hidden=visible;list.hidden=!visible;
    for(const b of archive.moveButtons.values())b.disabled=!visible;
    for(const b of nav.children)b.setAttribute('aria-pressed',String((b===nav.lastChild)===visible));
    if(remember)archive.updateTrial();
    if(visible) {
      archive.play('attack',false,false);
      const active=archive.moveButtons.get(archive.move.kind);
      if(list.isConnected)active.scrollIntoView({block:'nearest',inline:'nearest'});
    } else if(remember)archive.play('idle',false,false);
  };
  archive.openGuide=visible=>{
    show(visible);
    if(visible)archive.moveButtons.get(archive.move.kind).focus({preventScroll:true});
  };
  for(const [caption,value] of [['Cerita',false],['Pola serangan',true]]) {
    const b=tag('button','',t(caption));b.type='button';
    b.addEventListener('click',()=>show(value));
    nav.append(b);
  }
  copy.append(nav,lore,list);
  show(archive.showMoves,false);
}
