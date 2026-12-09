// Starter pieces use the same UID sequence and shape as ordinary loot.
import { BASE_ITEMS } from './data/items.js';

let uidCounter=1;
export function nextUid() { return 'i'+(uidCounter++)+'-'+Date.now().toString(36); }

export function plainItem(id) {
  const {name,slot}=BASE_ITEMS[id];
  return {uid:nextUid(),base:id,name,slot,ilvl:1,rarity:'putih',affixes:[],pamor:null,setId:null};
}
