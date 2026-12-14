// One hero, three paths. Two bits per path keep the authoritative build
// immutable in a wire snapshot and compatible with sheets predating trees.
export const POINT_LEVELS=[2,3,5,7,10,14];
export const PATHS=['strike','vow','step'];
export const HEAL=[0,2,4,7];
export const RECOVERY=[0,.25,.55,1];
export const TREE={
  satria:{
    spirit:0,
    strike:['Keris Surya','Sunsteel'],vow:['Janji Penjaga','Guardian’s Oath'],step:['Langkah Singa','Lion Stride'],
    colors:['#ff9345','#ffc95d','#ffdc9f'],icons:[0,2,1],element:'fire',
    reach:2.75,count:[0,1,2,4],power:[0,45,70,105],
  },
  pemburu:{
    spirit:1,
    strike:['Hujan Duri','Thorn Volley'],vow:['Getah Beringin','Banyan Sap'],step:['Jejak Kancil','Mouse-Deer Trail'],
    colors:['#d6f066','#79eaa3','#87e5d0'],icons:[3,4,1],element:'poison',
    reach:7,count:[0,1,2,3],power:[0,40,55,80],
  },
  dukun:{
    spirit:2,
    strike:['Arwah Liar','Wandering Souls'],vow:['Nadi Leluhur','Ancestral Pulse'],step:['Lintas Sukma','Spirit Crossing'],
    colors:['#d18aff','#90e3cd','#a3bcff'],icons:[2,4,3],element:'spirit',
    reach:6,count:[0,1,2,4],power:[0,35,55,75],
  },
  pesilat:{
    spirit:3,
    strike:['Gempa Guntur','Thunder Quake'],vow:['Napas Bumi','Earth Breath'],step:['Tarian Kilat','Lightning Dance'],
    colors:['#60f6ef','#ffd680','#81bdff'],icons:[4,2,1],element:'shock',
    reach:3.2,count:[0,1,3,6],power:[0,40,55,70],
  },
};

export function earnedPoints(level){
  if(!Number.isInteger(level))return 0;
  let count=0;
  for(const threshold of POINT_LEVELS)if(level>=threshold)count++;
  return count;
}
export function pathRank(build,path){return build>>(path*2)&3;}
export function spentPoints(build){return (build&3)+(build>>2&3)+(build>>4&3);}
export function mastery(hero){
  const n=hero.mastery;
  return Number.isInteger(n) && n>0 && n<64 && spentPoints(n)<=earnedPoints(hero.level)?n:0;
}
export function availablePoints(hero){return earnedPoints(hero.level)-spentPoints(mastery(hero));}

// Clients request one exact node. A stale command cannot buy the next tier,
// nor can a client submit its own point count, hero level or finished build.
export function mayLearn(hero,node){
  if(!Number.isInteger(node) || node<0 || node>=9 || !Object.hasOwn(TREE,hero.cls))return false;
  return availablePoints(hero)>0 && pathRank(mastery(hero),Math.floor(node/3))===node%3;
}
export function learnNode(hero,node){
  if(!mayLearn(hero,node))return false;
  hero.mastery=mastery(hero)+(1<<(Math.floor(node/3)*2));
  return true;
}
