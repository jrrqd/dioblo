export const cases=[
  ['strike',1,1.5,.24,'silat1'],
  ['strike',2,1.6,.24,'silat2'],
  ['strike',3,1.7,.24,'silat3'],
  ['strike',4,1.95,.38,'silat4'],
  ['gema_telapak',1,1.45,.32,'silatWave'],
  ['gema_telapak',2,1.45,.4,'silatWave'],
  ['langkah_kabut',1,3.6,.36,'silatStep'],
  ['cermin_batin',1,1.85,.68,'silatGuard'],
  ['cermin_batin',2,1.85,.4,'silatCounter'],
  ['pusar_bayu',1,3.25,.38,'silatVortex'],
  ['pusar_bayu',2,2.15,.4,'silatVortex'],
  ['gong_langit',0,2.4,.38,'silatGong'],
  ['gong_langit',1,2.4,.4,'silatPulse'],
  ['gong_langit',2,3.2,.4,'silatPulse'],
  ['gong_langit',3,4,.4,'silatPulse'],
];
export function testEvent(vfx,index,options={}) {
  const [move,stage,radius,life]=cases[index];
  vfx.emit('pesilat',0,0,{move,stage,radius,life,dx:.8,dy:-.6,hit:true,...options});
  return vfx.events.at(-1);
}
