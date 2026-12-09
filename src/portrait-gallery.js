import { CLASSES } from './classes.js';
import { SKILL_TEXT } from './data/skills_text.js';
import { setSkillTile } from './skill-art.js';

const cards=Array.from(document.querySelectorAll('#heroes .portrait-open'));
const dialog=document.querySelector('#portrait-dialog');
const frame=dialog.querySelector('.portrait-crop');
const image=dialog.querySelector('#portrait-image');
const title=dialog.querySelector('#portrait-title');
const status=dialog.querySelector('#portrait-status');
const choices=dialog.querySelector('fieldset');
const close=dialog.querySelector('.portrait-close');
let selected=0, opener=null, appearance='male';

function render(){
  const card=cards[selected];
  const thumb=card.querySelector('img');
  thumb.loading='eager';
  const paired=card.classList.contains('is-paired');
  const name=card.closest('article').querySelector('h3').textContent;
  title.textContent=name;
  image.src=thumb.src;
  image.alt=paired ? name+' · '+appearance+' appearance' : thumb.alt;
  frame.classList.toggle('is-paired',paired);
  frame.classList.toggle('is-female',appearance==='female');
  choices.hidden=!paired;
  choices.style.display=paired?'':'none';
  for(const radio of choices.querySelectorAll('input')) radio.checked=radio.value===appearance;
  status.textContent=name+' · '+(selected+1)+' of '+cards.length;
}
function move(by){
  selected=(selected+by+cards.length)%cards.length;
  render();
}
function addSkillGallery(card) {
  const hero=CLASSES[card.dataset.class];
  if(!hero)return;
  const details=document.createElement('details');
  details.className='gallery-skills';
  const summary=document.createElement('summary');
  summary.textContent='Skills';
  summary.setAttribute('aria-label',hero.name+' skills');
  const list=document.createElement('ul');
  for(const [slot,id] of hero.skills.entries()){
    const entry=document.createElement('li');
    const art=document.createElement('span');
    art.className='gallery-skill-icon';
    art.setAttribute('aria-hidden','true');
    setSkillTile(art,hero.id,slot);
    entry.append(art,SKILL_TEXT[id].name);
    list.appendChild(entry);
  }
  details.append(summary,list);
  card.closest('article').appendChild(details);
}

for(const [i,card] of cards.entries()){
  addSkillGallery(card);
  const thumb=card.querySelector('img');
  function ready(){
    card.classList.toggle('is-paired',thumb.hasAttribute('data-fallback') && thumb.naturalWidth>0);
    if(dialog.open && i===selected)render();
  }
  function fallback(){
    const path=thumb.dataset.fallback;
    if(!path)return;
    thumb.removeAttribute('data-fallback');
    card.href=path;
    thumb.alt=thumb.dataset.fallbackAlt;
    thumb.src=path;
    ready();
  }
  thumb.addEventListener('load',ready);
  thumb.addEventListener('error',fallback);
  if(thumb.complete) {
    if(thumb.naturalWidth)ready();
    else fallback();
  }
  card.addEventListener('click',event=>{
    if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !dialog.showModal)return;
    event.preventDefault();
    selected=i;opener=card;appearance='male';
    render();
    dialog.showModal();
  });
}
choices.addEventListener('change',event=>{appearance=event.target.value;render();});
for(const button of dialog.querySelectorAll('[data-step]'))button.addEventListener('click',()=>move(Number(button.dataset.step)));
close.addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
dialog.addEventListener('close',()=>opener?.focus({preventScroll:true}));
