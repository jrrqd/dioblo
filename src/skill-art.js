// Slots 0-4 are the active spells, slot 5 is the class emblem used by the
// inheritance screen. Canvas and HTML share these source coordinates.
export const SKILL_FILES = {kraton:'kraton-skills-v2.webp',silat:'silat-icons.webp'};
const tiles = new Map();
for (const [classRow,id] of ['satria','pemburu','dukun','pesilat'].entries()) {
  const silat=id==='pesilat',cols=silat?3:6,rows=silat?2:3;
  const file=silat?SKILL_FILES.silat:SKILL_FILES.kraton;
  const url=new URL('../assets/painted/'+file,import.meta.url).href;
  tiles.set(id,Array.from({length:6},(_,index)=>({
    file,url,cols,rows,col:index%cols,row:silat?Math.floor(index/cols):classRow,
  })));
}

export function skillTile(id,index) {
  return tiles.get(id)?.[index] || null;
}

export function setSkillTile(element,id,index) {
  const tile=skillTile(id,index);
  if(!tile)return;
  const style=element.style;
  style.setProperty('--skill-image','url("'+tile.url+'")');
  style.setProperty('--skill-size',tile.cols*100+'% '+tile.rows*100+'%');
  style.setProperty('--icon-x',tile.col*100/(tile.cols-1)+'%');
  style.setProperty('--icon-y',tile.row*100/(tile.rows-1)+'%');
}
