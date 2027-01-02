import {getLanguage} from './i18n.js';
import {portraitSource} from './hero-portraits.js';
import {setSkillTile,skillMedal} from './skill-art.js';
import {TREE,POINT_LEVELS,PATHS,HEAL,RECOVERY,mastery,earnedPoints,availablePoints,pathRank,mayLearn,learnNode} from './skill-tree.js';

const roman=['I','II','III'];
function el(tag,cls,text){
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  if(text!==undefined)node.textContent=text;
  return node;
}
function control(cls,text,key,click){
  const b=el('button',cls,text);
  b.type='button';b.dataset.focusKey=key;
  b.addEventListener('click',click);
  return b;
}
function icon(cls,index){
  const seal=skillMedal('tree-seal');
  setSkillTile(seal,cls,index);
  return seal;
}
function effect(cls,path,tier,en){
  if(path===1)return en?
    'Cast near a foe (4 tiles) to restore '+HEAL[tier]+'% of maximum Health.':
    'Gunakan jurus di dekat musuh (4 petak) untuk memulihkan '+HEAL[tier]+'% Darah maksimum.';
  if(path===2){
    const delay=String(RECOVERY[tier]);
    return en?'Each dash cuts '+delay+'s from every active skill cooldown.':
      'Setiap elakan memangkas '+delay.replace('.',',')+' detik dari semua waktu tunggu jurus yang aktif.';
  }
  const tree=TREE[cls],amount=tree.power[tier]+'%',count=tree.count[tier];
  const foes=count+(count===1?' foe':' foes');
  if(en)return {
    satria:'Each cast sweeps up to '+foes+' nearby for '+amount+' weapon damage each.',
    pemburu:'Each cast fires thorns at up to '+foes+' ahead for '+amount+' weapon damage each.',
    dukun:'Each cast chains through up to '+foes+' for '+amount+' weapon damage each.',
    pesilat:'Each cast sends a shockwave into up to '+foes+' nearby for '+amount+' attack damage each.',
  }[cls];
  return 'Tiap jurus '+{
    satria:'menyapu hingga '+count+' musuh di sekitar',
    pemburu:'menembakkan duri ke '+count+' musuh di depan',
    dukun:'mengirim roh berantai ke '+count+' musuh',
    pesilat:'mengguncang hingga '+count+' musuh di sekitar',
  }[cls]+'. Masing-masing terkena '+amount+' daya serang.';
}

export class SkillTreeView {
  constructor(ui){
    this.ui=ui;
    this.button=control('tree-trigger','','tree',()=>this.open());
    this.button.hidden=true;
    this.button.setAttribute('aria-haspopup','dialog');
    ui.root.insertBefore(this.button,ui.panel);
    window.addEventListener('keydown',e=>{
      if(e.code!=='KeyT' || e.repeat || e.altKey || e.ctrlKey || e.metaKey || this.button.hidden ||
         e.target?.closest?.('input,textarea,select,[contenteditable]'))return;
      e.preventDefault();this.open();
    });
  }
  open(){
    const a=this.ui.app,g=a.scene;
    if(this.button.hidden || this.scene || a.pending || a.orientationPaused || g.player?.dead)return;
    a.input.reset();
    if(a.sceneName==='online'){
      g.controls.party.open=false;
      g.controls.root.inert=true;
      g.onVisibility();
    }
    this.scene=g;
    this.selected=0;
    this.build=mastery(g.char);
    for(let i=0;i<9;i++)if(mayLearn(g.char,i)){this.selected=i;break;}
  }
  close(){
    if(!this.scene)return;
    if(this.scene.controls?.root)this.scene.controls.root.inert=false;
    this.scene=null;this.pending=false;
    this.ui.app.input.reset();
  }
  move(dir){
    const i=this.selected,base=i-i%3;
    if(dir==='left' || dir==='right')this.selected=base+(i+(dir==='left'?2:1))%3;
    else this.selected=(i+(dir==='up'?6:3))%9;
    this.ui.panel.querySelector('[data-focus-key="tree-'+this.selected+'"]')?.focus({preventScroll:true});
  }
  confirm(){
    const button=this.ui.panel.querySelector('.tree-buy');
    if(!button || button.disabled)return;
    if(document.activeElement===button)button.click();
    else button.focus({preventScroll:true});
  }
  update(g,blocked){
    const a=this.ui.app,online=a.sceneName==='online',hub=a.sceneName==='hub';
    const enabled=g && !blocked && !a.pending && !g.showMap && !g.practice && !g.player?.dead && !g.watching &&
      ((hub && !g.panel) || a.sceneName==='game' ||
       (online && !g.controls.expired && g.own?.mastery!==undefined));
    if(this.scene && (!enabled || this.scene!==g))this.close();
    const hidden=!enabled || !!this.scene || !!(online && g.controls.party.open);
    if(hidden!==this.button.hidden)this.button.hidden=hidden;
    if(this.scene){
      const build=mastery(g.char);
      if(build!==this.build){
        this.pending=false;this.build=build;
        a.audio.play('levelup');
      }else if(this.pending && performance.now()-this.pending>5000)this.pending=false;
      return;
    }
    if(hidden)return;
    const points=availablePoints(g.char),en=getLanguage()==='en';
    const place=hub?'hub':online && !this.ui.touchLayout?'party':'combat';
    const key=a.input.gamepadActive?'L3':this.ui.touchLayout?'':'T';
    if(this.place===place && this.points===points && this.en===en && this.key===key && this.cls===g.char.cls)return;
    this.place=place;this.points=points;this.en=en;this.key=key;this.cls=g.char.cls;
    const title=en?'Skill tree':'Pohon Jurus';
    this.button.dataset.place=place;
    this.button.classList.toggle('has-points',!!points);
    this.button.title=title+(key?' ('+key+')':'');
    this.button.setAttribute('aria-label',title+' · '+points+(en?' points':' poin'));
    this.button.replaceChildren(icon(g.char.cls,5),el('span','',title));
    if(points || key)this.button.append(el('b','',points?'+'+points:key));
  }
  signature(){
    const hero=this.scene.char;
    return ['tree',getLanguage(),hero.level,this.build,this.selected,this.pending].join(':');
  }
  buy(id){
    const a=this.ui.app,g=this.scene;
    if(!g || id!==this.selected || g.player?.dead || this.pending || !mayLearn(g.char,id))return;
    if(a.sceneName==='online'){
      if(g.controls.expired)return;
      this.pending=performance.now();
      g.act({learn:this.selected});
    }else if(learnNode(g.char,this.selected)){
      if(!g.practice)a.analytics?.event('skill_learned',g.char,g.depth,this.selected);
      a.persist();
    }
  }
  draw(panel){
    const hero=this.scene.char,cls=hero.cls,tree=TREE[cls];
    const en=getLanguage()==='en',online=this.ui.app.sceneName==='online';
    const points=availablePoints(hero),next=POINT_LEVELS[earnedPoints(hero.level)];
    const title=en?'Skill tree':'Pohon Jurus';
    panel.setAttribute('aria-label',title);
    const header=el('header','tree-header');
    const close=control('tree-close',en?'Close':'Tutup','tree-close',()=>this.close());
    close.dataset.i18n='Tutup';
    const purse=el('div','tree-purse',points+(en?points===1?' point':' points':' poin'));
    purse.append(el('small','',next?(en?'Next at Lv ':'Lanjut Lv ')+next:(en?'All 6 earned':'6 poin diraih')));
    header.append(icon(cls,5),el('h2','',title),el('span','tree-hero',hero.name+' · Lv '+hero.level),purse,close);
    const lanes=el('div','tree-lanes');
    const focusPath=Math.floor(this.selected/3),tier=this.selected%3+1;
    for(const [path,key] of PATHS.entries()){
      const row=el('div','tree-path');
      row.style.setProperty('--aura',tree.colors[path]);
      const name=tree[key][Number(en)],rank=pathRank(this.build,path);
      const label=el('div','tree-label');
      label.append(icon(cls,tree.icons[path]),el('span','',name));
      row.append(label);
      for(let j=0;j<3;j++){
        const id=path*3+j;
        const node=control('tree-node','','tree-'+id,()=>{this.selected=id;});
        const state=rank>j?'known':mayLearn(hero,id)?'ready':'locked';
        const status=en?{known:'Learned',ready:'Available',locked:'Locked'}:{known:'Dikuasai',ready:'Tersedia',locked:'Terkunci'};
        node.dataset.state=state;
        node.append(skillMedal('tree-tier',state,roman[j]));
        node.setAttribute('aria-pressed',String(this.selected===id));
        node.setAttribute('aria-label',name+' '+roman[j]+' · '+status[state]);
        const link=el('div','tree-link '+state);
        link.append(node);row.append(link);
      }
      lanes.append(row);
    }
    const detail=el('div','tree-detail');
    detail.style.setProperty('--aura',tree.colors[focusPath]);
    const portrait=portraitSource(cls,hero.gender);
    const painting=el('div','tree-portrait');
    painting.style.backgroundImage='url("'+new URL('../assets/painted/'+portrait.file+'.webp',import.meta.url).href+'")';
    painting.style.backgroundPosition=portrait.col*100+'% 20%';
    if(tier===3){
      // Preview the actual class apparition summoned on a mastered proc.
      const spirit=el('div','tree-spirit');
      spirit.style.backgroundPosition=tree.spirit%2*100+'% '+Math.floor(tree.spirit/2)*100+'%';
      painting.classList.add('mastered');
      painting.append(spirit);
    }
    const rank=pathRank(this.build,focusPath);
    const ready=mayLearn(hero,this.selected);
    const message=this.pending?(en?'Saving…':'Menyimpan…'):
      rank>=tier?(en?'Learned':'Dikuasai'):
      rank+1<tier?(en?'Requires ':'Perlu ')+roman[tier-2]:
      ready?(en?'Learn · 1 point':'Pelajari · 1 poin'):
      next?(en?'Next point at Lv ':'Poin berikut Lv ')+next:
      (en?'All points spent':'Poin habis');
    const id=this.selected;
    const buy=control('tree-buy',message,'tree-buy',()=>this.buy(id));
    buy.disabled=!ready || !!this.pending;
    const info=el('div','tree-info');
    info.setAttribute('aria-live','polite');
    info.append(el('h3','',tree[PATHS[focusPath]][Number(en)]+' · '+roman[tier-1]),
      el('p','',effect(cls,focusPath,tier,en)));
    detail.append(painting,info,buy);
    const footer=el('footer','tree-footer',en?'Spend up to 6 points. Choices last until death.':
      'Maksimal 6 poin. Pilihan berlaku sampai gugur.');
    if(online)footer.append(el('strong','',en?'Online play continues.':'Permainan daring tetap berjalan.'));
    panel.append(header,lanes,detail,footer);
  }
}
