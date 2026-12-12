import { CLASSES, makeCharacter } from './classes.js';
import { MONSTERS } from './data/monsters.js';
import { CODEX } from './data/lore.js';
import { heroKey } from './hero-motion.js';
import { portraitSource } from './hero-portraits.js';
import { getLanguage, t } from './i18n.js';
import { offers } from './run-upgrades.js';

function element(tag,css,text){
  const el=document.createElement(tag);
  if(css)el.className=css;
  if(text!==undefined)el.textContent=text;
  return el;
}

// The sheet is already retired when this view opens. A rematch always
// creates a Practice scene whose inventory and journal are private.
export function showCakra(ui,run){
  const {app,panel}=ui;
  const {cls,gender,name,cause}=run;
  const en=getLanguage()==='en';
  const id=Object.keys(MONSTERS).find(key=>MONSTERS[key].name===cause);
  const lore=CODEX[id];
  const title=en?'The fallen':'Yang gugur';
  panel.ariaLabel=title;
  const art=element('div','cakra-portrait');
  const {file,col}=portraitSource(cls,gender);
  const image=element('img');
  image.alt='';image.src=new URL('../assets/painted/'+file+'.webp',import.meta.url).href;
  image.style[col?'right':'left']='0';
  image.style.objectPosition=col?'right':'left';
  art.append(image,element('h2','',name),element('span','',t(CLASSES[cls].name)+'  ·  Lv. '+run.level));
  const page=element('section','cakra-page');
  const header=element('header','cakra-header');
  header.append(element('span','',title),element('strong','',run.online?'Hardcore · '+run.room:run.record?
    (en?'New depth record':'Rekor kedalaman baru'):'Cakra'));
  const stats=element('dl','cakra-stats');
  const measures=[[t('Lantai'),run.deepest],[en?'Slain':'Musuh',run.kills]];
  if(run.online)measures.push([en?'Gold':'Koin',run.gold],[en?'Skills':'Jurus',run.learned+' / 5'],['Lv',run.level]);
  else{
    const clock=Math.floor(run.time/60)+':'+String(Math.floor(run.time%60)).padStart(2,'0');
    measures.push([en?'Guardians':'Penjaga',run.bosses],[en?'Perfect dodges':'Elak sempurna',run.dodges],[en?'Time':'Waktu',clock]);
  }
  for(const [label,value] of measures){
    const row=element('div');
    row.append(element('dt','',label),element('dd','',value));
    stats.append(row);
  }
  const final=element('section','cakra-cause');
  const who=en?'Slain by ':'Gugur oleh ';
  const end=cause?who+t(cause):(en?'Expedition ended':'Ekspedisi berakhir');
  final.append(element('h3','',end+(run.lastHit?'  ·  \u2212'+run.lastHit+' HP':'')));
  if(run.online)final.append(element('p','',en?'Death is permanent. Your next online hero starts at level 1.':'Kematian bersifat permanen. Pahlawan daring berikutnya mulai dari level 1.'));
  else if(lore)final.append(element('p','',en?lore.gameEn:lore.game));
  const chosen=run.online?[]:offers({cls}).filter(offer=>run.upgrades.includes(offer.id));
  const legacy=element('p','cakra-legacy');
  if(run.online)legacy.textContent=en?'Your offline hero and stash are safe.':'Pahlawan dan titipan luring tetap aman.';
  else if(chosen.length){
    legacy.append(element('strong','',en?'Legacy  ':'Warisan  '));
    legacy.append(chosen.map(o=>{
      const count=run.upgrades.filter(key=>key===o.id).length;
      return t(o.name)+(count>1?' ×'+count:'');
    }).join('  ·  '));
  }else legacy.textContent=en?'Your stash remains in the Kraton.':'Barang titipan tetap tersimpan di Kraton.';
  const actions=element('footer','cakra-actions');
  function option(label,action){
    const button=element('button','',label);
    button.type='button';
    button.addEventListener('click',()=>{
      if(app.pending)return;
      app.input.reset();
      action();
    });
    actions.append(button);
  }
  if(run.online){
    option(en?'Nusantara Gate':'Gerbang Nusantara',()=>app.go('onlineLobby'));
    if(run.spectate)option(en?'Watch party':'Tonton grup',()=>app.scene.watch());
  }else{
    option(en?'Play again':'Mulai lagi',()=>{
      app.character=makeCharacter(cls,name,gender);
      app.go('hub');
    });
    if(id)option(en?'Practice duel':'Latih duel',()=>{
      ui.bestiaryId=id;
      ui.practiceClass=heroKey(cls,gender);
      app.go('game',{practice:true,id,cls,gender,returnTo:'title'});
    });
    option(en?'Change class':'Ganti kelas',()=>app.go('classSelect'));
  }
  option(t('Menu utama'),()=>app.go('title'));
  page.append(header,stats,final,legacy,actions);
  panel.append(art,page);
}
