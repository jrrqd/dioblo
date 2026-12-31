import {canForge} from './trial-encounters.js';
import {choose,draft,eventFor,giftText,newTrial,endTrial,currentObjective} from './trial.js';
import {blessingInfo,activeSynergies} from './blessings-engine.js';
import {applyEmblem} from './legendary-art.js';
import {getLanguage,t} from './i18n.js';

function el(tag,text,cls){
  const n=document.createElement(tag);
  if(text)n.textContent=text;
  if(cls)n.className=cls;
  return n;
}
const CATEGORIES_ID={offensive:'Serang',defensive:'Bertahan',mobility:'Gerak',resource:'Roh',
  class:'Kelas',elemental:'Unsur',summoning:'Panggilan',cursed:'Kutukan',legendary:'Legenda'};
const RARITY_TAG={
  blood:'biru',hunt:'biru',storm:'biru',ember:'biru',spring:'biru',ward:'biru',
  wide:'biru',finisher:'biru',pierce:'biru',venom:'biru',bounce:'biru',thrift:'biru',
  safe:'biru',wild:'kuning',gauntlet:'merah',altar:'kuning',merchant:'kuning',cache:'merah',rest:'biru',
};
export function showTrial(ui,g){
  const {app,panel}=ui,r=g.trial,ch=g.char,phase=r.phase;
  const en=getLanguage()==='en',say=(id,eng)=>en?eng:id;
  const stage=g.depth===1?1:g.depth===5?3:2;
  const route=r.route==='wild'?say('Jalur Murka','Wrath')
    :r.route==='gauntlet'?say('Jalur Pusaka','Relic Gauntlet')
    :r.route?say('Jalur Teduh','Shelter'):'';
  const gifts=ch.runUpgrades.map(id=>giftText(ch,id,en)[0]);
  if(r.pact)gifts.push(say('Sumpah Darah','Blood Oath'));
  if(r.haste)gifts.push(say('Selendang Angin','Wind Sash'));
  const syns=activeSynergies(ch);
  const head=(title,sub)=>{
    panel.append(el('div',[say('Uji Pusaka','Relic Trial'),stage+' / 3',route].filter(Boolean).join('   ·   '),'trial-kicker'),
      el('h2',title),el('p',sub,'muted'));
  };
  const cards=el('div','','inheritance trial-cards');
  const actions=el('div','','trial-actions');
  const act=(label,fn)=>{
    const b=el('button',label);
    b.onclick=()=>{
      if(app.pending || app.scene!==g || r.phase!==phase)return;
      app.input.reset();fn();ui.signature='';
    };
    actions.append(b);
  };
  const card=(id,name,desc,index,caption)=>{
    const b=el('button'),icon=el('i');
    // Bespoke dark-fantasy medallion artwork per blessing/route/event ID (never generic reused icons).
    applyEmblem(icon,id);
    b.dataset.pick=id;
    b.dataset.rarity=blessingInfo(ch.cls,id,en)?.rarity||RARITY_TAG[id]||'kuning';
    if(ch.cls==='pesilat'){
      if(id==='gauntlet')desc=say('Terima +25% kerusakan di lantai 4. +20% serangan, 60 koin dan 2 ramuan Roh.','Take +25% damage on floor 4. Gain +20% damage, 60 gold and 2 spirit potions.');
      if(id==='cache')desc=say('Jeda elakan -30%, 4 ramuan Roh dan 60 koin.','Dash cooldown -30%, 4 spirit potions and 60 gold.');
    }
    if(ch.cls!=='pesilat' && !canForge(ch)){
      if(id==='gauntlet')desc=say('Terima +25% kerusakan di lantai 4. +20% serangan dan 60 koin.','Take +25% damage on floor 4. Gain +20% damage and 60 gold.');
      if(id==='cache')desc=say('Jeda elakan -30%, 2 ramuan Roh dan 60 koin.','Dash cooldown -30%, 2 spirit potions and 60 gold.');
    }
    b.append(icon,el('strong',name),el('span',desc),el('b',caption));
    b.onclick=()=>{
      if(app.pending || app.scene!==g || !choose(g,phase,id))return;
      app.input.reset();ui.signature='';
    };
    cards.append(b);
    return b;
  };
  if(phase==='draft'){
    const obj=currentObjective(r,g.depth);
    head(say('Pilih satu berkah','Choose a blessing'),[
      say('Tiga tahap hingga Buto Ijo. Berkah hanya untuk ujian ini. Hero kampanye tetap aman.','Three stages to Buto Ijo. Blessings last one trial. Your campaign hero stays safe.'),
      say('Jurus kedua terbuka. Pecahkan segel untuk menemui penjaga.','Second skill unlocked. Break the seal to reach the guardian.'),
      say('Jurus ketiga terbuka. Kalahkan Buto Ijo untuk menang.','Third skill unlocked. Defeat Buto Ijo to win.')
    ][stage-1]);
    draft(r).forEach((id,i)=>{
      const info=blessingInfo(ch.cls,id,en);
      const tag=info?(en?info.cat:CATEGORIES_ID[info.cat]||info.cat).toUpperCase():'';
      card(id,...giftText(ch,id,en),[0,3,5][i],tag?tag+' · '+say('Ambil','Take'):say('Ambil berkah','Take blessing'));
    });
    if(obj?.grantRelic && ch.cls==='pesilat'){
      panel.append(el('div',say('Penjaga harta atau 10 musuh · 110 koin dan 2 ramuan Roh','Vault warden or 10 foes · 110 gold and 2 spirit potions'),'trial-tip'));
    }else if(obj && stage<3){
      panel.append(el('div',obj.name[en?1:0]+' · '+obj.desc[en?1:0]+' ('+obj.rewardText[en?1:0]+')','trial-tip'));
    }
    if(stage===3 && ch.equipped.offhand?.trialRelic==='garuda')panel.append(el('div',
      say('Tameng Garuda · Tahan Diri tepat sebelum serangan menangkis 1 pukulan, memantulkan proyektil & memulihkan 10 Roh.',
          'Garuda Shield · Cast Tahan Diri just before impact to block a hit, reflect projectiles & regain 10 spirit.'),'trial-tip'));
    if(stage===1)panel.append(el('div',say('5 dan 10 musuh → jurus baru   ·   3 beruntun → elakan siap, jeda jurus -3 dtk','5 and 10 kills → new skills   ·   3 in a row → dash ready, cooldowns -3s'),'trial-tip'));
  }else if(phase==='route'){
    head(say('Simpang Hutan','Forest Crossroads'),say('Darah tersisa ','Health remaining ')+Math.ceil(g.player.hp)+' / '+g.player.stats.maxHp);
    card('safe',say('Jalur Teduh','Sheltered Path'),say('Pulihkan 50% Darah maksimum dan dapatkan 1 obat.','Restore 50% max health and gain a potion.'),2,say('Lantai 2 · Aman','Floor 2 · Safe'));
    card('wild',say('Jalur Murka','Path of Wrath'),say('Terima +25% kerusakan di lantai 4. Seranganmu +35% hingga akhir ujian.','Take 25% more damage on floor 4. Deal 35% more damage for the rest of the trial.'),4,say('Hutan Larangan · Bahaya','Forbidden Forest · Danger'));
    card('gauntlet',say('Jalur Pusaka','Relic Gauntlet'),say('Terima +25% kerusakan di lantai 4. Dapatkan Pusaka Legendaris kelas +20% kerusakan!','Take 25% more damage on floor 4. Claim a class Legendary Relic +20% damage!'),5,say('Hutan Larangan · Risiko Tinggi','Forbidden Forest · High Risk'));
  }else if(phase==='event'){
    const kind=eventFor(r);
    const [title,name,desc,cost]={
      altar:[say('Altar Terkutuk','Cursed Altar'),say('Sumpah Darah','Blood Oath'),say('Serangan +30% melawan pasukan Buto Ijo.','Deal 30% more damage in the final stage.'),say('Bayar 30% Darah saat ini','Pay 30% current health')],
      merchant:[say('Saudagar Gaib','Spirit Merchant'),say('Bekal Tabib','Healer’s Kit'),say('Beli 3 obat. Koinmu ','Buy 3 potions. Your gold ')+ch.gold,say('40 koin','40 gold')],
      cache:[say('Ruang Rahasia','Hidden Vault'),say('Selendang Angin & Pusaka','Wind Sash & Relic'),say('Waktu tunggu elakan -30%, 2 ramuan Roh, dan Pusaka kelas.','Dash cooldown -30%, two spirit potions, and a class relic.'),say('Ambil','Claim')]
    }[kind];
    head(title,say('Perhentian terakhir sebelum Buto Ijo.','Last stop before Buto Ijo.'));
    card(kind,name,desc,4,cost).disabled=kind==='merchant' && ch.gold<40;
    if(kind==='merchant' && canForge(ch)){
      card('relic_forge',say('Tempa Pusaka','Relic Forge'),say('Tempa Pusaka Legendaris untuk kelasmu. Koinmu ','Forge a Legendary Relic for your class. Your gold ')+ch.gold,5,say('60 koin','60 gold')).disabled=ch.gold<60;
    }
    card('rest',say('Mata Air','Sacred Spring'),say('Pulihkan 35% Darah maksimum.','Restore 35% of maximum health.'),2,say('Beristirahat','Rest'));
  }else if(phase==='pause'){
    head(say('Ujian dijeda','Trial paused'),g.unsaved?say('Penyimpanan gagal. Keluar akan menghilangkan progres.','Storage unavailable. Leaving loses progress.'):say('Jika keluar, lanjutkan dari awal tahap ini.','Leaving resumes at the start of this stage.'));
    act(say('Lanjutkan','Continue'),()=>{r.phase=null;});
    act(say('Menu utama','Title screen'),()=>app.go('title'));
    act(say('Akhiri ujian','End trial'),()=>endTrial(g,false));
  }else if(phase==='result'){
    const seconds=Math.ceil(ch.time);
    const clock=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
    head(r.won?say('Buto Ijo tumbang','Buto Ijo defeated'):g.player.dead?say('Gugur · ','Fallen · ')+t(g.lastDamageSource||'Makhluk Kadhaton'):say('Ujian berakhir','Trial ended'),
      [ch.name,'Lv '+ch.level,ch.kills+say(' musuh',' kills'),(r.bestChain||0)+'× '+say('beruntun','chain'),clock(seconds)].join('   ·   '));
    if(r.bestTime)panel.append(el('div',(r.record?say('Rekor baru','New record'):say('Waktu terbaik','Best time'))+' · '+clock(r.bestTime),'trial-tip'));
    if(syns.length)panel.append(el('div',say('Sinergi aktif: ','Active synergies: ')+syns.map(s=>s.name[en?1:0]).join(' · '),'trial-tip'));
    act(say('Main lagi','Play again'),()=>app.go('game',{trial:newTrial(ch)}));
    act(say('Ganti kelas','Switch class'),()=>app.go('classSelect',{trial:true}));
    act(say('Menu utama','Title screen'),()=>app.go('title'));
  }
  if(cards.childElementCount)panel.append(cards);
  if(gifts.length)panel.append(el('div',gifts.join('   ·   '),'trial-gifts'));
  if(syns.length && phase!=='result')panel.append(el('div',say('Sinergi: ','Synergies: ')+syns.map(s=>s.name[en?1:0]).join(' · '),'trial-tip'));
  if(actions.childElementCount)panel.append(actions);
}
