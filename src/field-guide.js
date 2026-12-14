import { biomeFor, DEBUTS, floorKind, lordFor } from './data/biomes.js';
import { MONSTERS } from './data/monsters.js';
import { KUM, KUM_DEF } from './kumbookarno.js';
import { realms } from './nusantara-art.js';

// Link the field guide to the same tables as the generator. A scheduled floor
// is more useful than a random appearance in an earlier region.
// Archive membership must not add an encounter to procedural spawns or Boss Rush.
export const archiveRoster={...MONSTERS,[KUM]:KUM_DEF};
const sites=new Map();
for(let floor=1;floor<=40;floor++){
  const biome=biomeFor(floor);
  const id=floorKind(floor)==='lord'?lordFor(floor):DEBUTS[floor];
  if(id)sites.set(id,{floor,biome,fixed:true});
  for(const [other] of biome.pool)if(!sites.has(other))sites.set(other,{floor,biome,fixed:false});
}
export function fieldSite(id) {
  if(id===KUM)return {floor:3,fixed:false,ambush:true,illustration:-1};
  const site=sites.get(id);
  return site && {...site,illustration:realms.indexOf(site.biome.id)};
}
