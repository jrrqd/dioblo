// Both practice menus use the same native picker. Older male option values
// stay stable for controller shortcuts and saved in-session selections.
import { CLASSES } from './classes.js';
import { getLanguage,t } from './i18n.js';
import { heroKey } from './hero-motion.js';

export function practiceHero(value){
  const gender=value?.endsWith('-female')?'female':'male';
  const id=value?.replace(/-female$/,'');
  return {cls:Object.hasOwn(CLASSES,id)?id:'satria',gender};
}

export function fillPracticeHeroes(select,ui){
  const en=getLanguage()==='en';
  for(const gender of ['male','female']){
    const group=document.createElement('optgroup');
    group.label=gender==='female'?(en?'Female':'Perempuan'):(en?'Male':'Laki-laki');
    for(const [id,cls] of Object.entries(CLASSES)){
      const opt=document.createElement('option');
      opt.value=heroKey(id,gender);
      opt.textContent=t(cls.name)+' '+(gender==='female'?'\u2640':'\u2642');
      group.append(opt);
    }
    select.append(group);
  }
  const ch=ui.app.character;
  select.value=ui.practiceClass || heroKey(ch?.cls||'satria',ch?.gender);
}
