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
export function stacks(ch, id) { return (ch.runUpgrades || []).filter(x => x === id).length; }
export function upgradeValue(ch, id) {
  const def = [...UPGRADES[ch.cls], COMMON].find(x => x.id === id);
  return stacks(ch, id) * (def?.value || 0);
}
export function grantUpgrade(game, id) {
  const ch = game.char;
  if (!ch.pendingUpgrade || (ch.runUpgrades || []).length >= 3 || !offers(ch).some(x => x.id === id)) return false;
  (ch.runUpgrades ||= []).push(id);
  ch.pendingUpgrade = false;
  game.app.persist();
  return true;
}
