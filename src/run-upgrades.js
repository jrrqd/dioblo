// Run-only choices. Values live here so tuning does not change UI or save shape.
export const UPGRADES = {
  satria: [
    { id: 'wide', name: 'Lingkar Baja', desc: 'Jangkauan sabetan +25%.', value: 0.25 },
    { id: 'finisher', name: 'Pamor Pemutus', desc: 'Pukulan ketiga memberi +60% damage.', value: 0.6 },
  ],
  pesilat: [
    { id:'wide', name:'Gelang Embun', desc:'Jangkauan empat ketukan +18%.', value:.18 },
    { id:'finisher', name:'Dentang Keempat', desc:'Ketukan keempat memberi +45% kerusakan.', value:.45 },
  ],
  pemburu: [
    { id: 'pierce', name: 'Bilah Tembus', desc: 'Proyektil utama menembus satu musuh tambahan.', value: 1 },
    { id: 'venom', name: 'Racun Menetap', desc: 'Racun berlangsung 2 detik lebih lama.', value: 2 },
  ],
  dukun: [
    { id: 'bounce', name: 'Gema Jiwa', desc: 'Proyektil utama memantul ke satu musuh lain.', value: 1 },
    { id: 'thrift', name: 'Napas Ritual', desc: 'Biaya Roh jurus berkurang 20%.', value: 0.2 },
  ],
};
export const COMMON = { id: 'vigor', name: 'Daya Hidup', desc: 'Pulihkan 25% HP maksimum setiap naik lantai.', value: 0.25 };
export function offers(ch) { return [...UPGRADES[ch.cls], COMMON]; }
export function stacks(ch, id) {
  let count=0;
  if(ch.runUpgrades)for(const upgrade of ch.runUpgrades)if(upgrade===id)count++;
  return count;
}
export function upgradeValue(ch, id) {
  const count=stacks(ch,id);
  if(!count)return 0;
  if(id===COMMON.id)return count*COMMON.value;
  for(const def of UPGRADES[ch.cls])if(def.id===id)return count*def.value;
  return 0;
}
export function grantUpgrade(game, id) {
  const ch = game.char;
  if (!ch.pendingUpgrade || (ch.runUpgrades || []).length >= 3 || !offers(ch).some(x => x.id === id)) return false;
  (ch.runUpgrades ||= []).push(id);
  ch.pendingUpgrade = false;
  game.app.persist();
  return true;
}

// Compare the resulting totals, including earlier picks in this run.
// A percentage here is relative to the hero's equipment-adjusted base.
export const BASE_POISON_SECONDS=2.5;
export function upgradePreview(ch,offer,en){
  const current=upgradeValue(ch,offer.id);
  const format=value=>{
    switch(offer.id){
      case 'venom':return (BASE_POISON_SECONDS+value).toFixed(1).replace('.',en?'.':',')+' s';
      case 'pierce':
      case 'bounce':return '+'+value;
      case 'vigor':return Math.round(value*100)+'% HP';
      case 'thrift':return Math.round(Math.max(.4,1-value)*100)+'%';
      default:return Math.round((1+value)*100)+'%';
    }
  };
  const names={
    venom:['Durasi racun','Poison duration'],pierce:['Tembus','Pierce'],bounce:['Pantulan','Bounces'],
    vigor:['Pemulihan','Healing'],thrift:['Biaya Roh','Spirit cost'],wide:['Jangkauan','Reach'],
    finisher:['Pukulan akhir','Finisher'],
  };
  return {label:names[offer.id][en?1:0],before:format(current),after:format(current+offer.value)};
}

// The Kitab preview and live casting use the same Spirit modifiers.
export function spiritCost(char,stats,def){
  const thrift=char.cls==='dukun'?Math.min(.6,upgradeValue(char,'thrift')):0;
  return (def.mana||0)*(1-stats.manaCost/100)*(1-thrift);
}
