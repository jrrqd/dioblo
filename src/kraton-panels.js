// All coordinates use the hub's 480 × 270 logical canvas. 38 units give
// a 45 CSS pixel target on a 568 × 320 landscape phone.
import { hubPlate } from './hud-metal.js';
import { t,getLanguage } from './i18n.js';
import { effectiveSize } from './ui.js';
import { CLASSES } from './classes.js';
import { SKILLS,MAX_RANK } from './skills.js';
import { SKILL_TEXT } from './data/skills_text.js';
import { drawSkillIcon } from './painted.js';
import { spiritCost } from './run-upgrades.js';
import { charStats,itemName } from './items.js';
import { BLESSINGS } from './data/blessings.js';
import { CONTROL_TILE } from './control-art.js';
import { paintReward } from './reward-art.js';
import { NPC_LORE } from './data/lore.js';
import { RARITY_COLOR } from './config.js';

const gold='#efca87',ivory='#ffedce',muted='#d4c8b3',jade='#9fdfc0';
const english=()=>getLanguage()==='en';
const slotNames={weapon:'Senjata',offhand:'Tangan kiri',chest:'Baju',legs:'Celana',helm:'Kepala',amulet:'Kalung',ring:'Cincin'};
const rarityNames={putih:'Common',biru:'Magic',kuning:'Rare',merah:'Legendary',warisan:'Heirloom'};
const shop=[['obat','Obat Darah',120],['bai','Obat Roh',150],['penawar','Penawar',80]];

// Split on word boundaries without truncating lore. Measure in the same font
// as the painter, once per translated string rather than on every frame.
const measure=document.createElement('canvas').getContext('2d');
const breaks=new Map();
function linesFor(value,width,count){
  const str=t(value),key=width+'|'+count+'|'+str;
  if(breaks.has(key))return breaks.get(key);
  measure.font='500 10px system-ui,sans-serif';
  let limit=width,lines;
  do{
    lines=[];
    let line='';
    for(const word of str.split(/\s+/)){
      if(line && measure.measureText(line+' '+word).width>limit){lines.push(line);line=''}
      line+=(line?' ':'')+word;
    }
    if(line)lines.push(line);
    limit+=12;
  }while(lines.length>count);
  breaks.set(key,lines);
  return lines;
}

export function layoutStation(g,lay){
  const c=g.char,en=english();
  lay.close=g.addButton(393,11,67,38,t('Tutup'),()=>g.closePanel());
  if(g.panel==='kitab'){
    const stats=charStats(c);
    lay.reset=g.addButton(284,11,105,38,en?'Reset training':'Ulang latihan',()=>g.respec());
    lay.rows=CLASSES[c.cls].skills.map((sid,slot)=>{
      const def=SKILLS[sid],copy=SKILL_TEXT[sid],rank=c.skills[sid]||0;
      const level=!rank && c.level<def.unlockAt;
      const label=rank>=MAX_RANK?(en?'Max':'Maks'):level?'Lv '+def.unlockAt:
        !c.skillPoints?(en?'No points':'Poin habis'):t(rank?'Tambah':'Pelajari');
      const y=53+slot*41;
      const action=g.addButton(369,y,91,38,label,()=>{
        c.skills[sid]=rank+1;c.skillPoints--;g.app.persist();
      },rank>=MAX_RANK||level||!c.skillPoints);
      return {sid,slot,y,rank,action,name:t(copy.name||def.name),desc:linesFor(copy.desc,302,2),
        cost:Math.ceil(spiritCost(c,stats,def))};
    });
    return;
  }
  if(g.panel==='kiai'){
    lay.shop=shop.map(([id,label,price],i)=>({
      id,price,action:g.addButton(20,74+i*43,164,41,t(label),()=>g.buy(id,price),c.gold<price)
    }));
    lay.sell=g.addButton(20,210,164,39,t('Jual Semua Putih'),()=>g.sellJunk());
    const taken=c.blessings[0];
    g.blessingMaxScroll=0;
    lay.offers=(taken?[taken]:g.blessingOptions||[]).map((bid,i)=>{
      const b=BLESSINGS[bid],y=74+i*59;
      const action=g.addButton(192,y,268,57,t(b.name),()=>{
        c.blessings.push(bid);g.blessingOptions=null;g.app.persist();
        g.say('Berkat: '+b.name,gold);
      },!!taken);
      return {bid,y,action,taken,lines:linesFor(g.blessingFlavor[bid]||'',245,3)};
    });
    return;
  }
  lay.toggle=g.addButton(278,11,111,38,g.showWorn?(en?'Storage':'Simpanan'):t('Dipakai'),()=>{
    g.showWorn=!g.showWorn;
  });
  if(g.showWorn){
    lay.equipped=Object.entries(c.equipped).map(([slot,item],i)=>{
      const action=g.addButton(20+(i%2)*222,75+Math.floor(i/2)*44,218,42,t(slotNames[slot]||slot),()=>{
        if(c.inv.length>=20){g.say('Bawaan penuh.');return}
        c.inv.push(item);c.equipped[slot]=null;g.app.persist();
      },!item);
      return {action,item};
    });
    return;
  }
  lay.cols=[g.app.data.stash,c.inv].map((list,i)=>{
    const x=20+i*222,pages=Math.max(1,Math.ceil(list.length/4));
    const page=g.storagePages[i]=Math.min(pages-1,g.storagePages[i]);
    const title=i?(en?'Bag':'Bawaan'):t('Lumbung');
    const prev=g.addButton(x,54,39,38,'‹',()=>g.storagePages[i]--,page===0);
    const next=g.addButton(x+179,54,39,38,'›',()=>g.storagePages[i]++,page===pages-1);
    const items=list.slice(page*4,page*4+4).map((item,j)=>{
      const action=g.addButton(x,94+j*40,218,38,i?(en?'Store':'Simpan'):(en?'Take':'Ambil'),()=>{
        if(!i && c.inv.length>=20){g.say('Bawaan penuh.');return}
        list.splice(page*4+j,1);
        (i?g.app.data.stash:c.inv).push(item);
        g.app.persist();
      });
      return {action,item};
    });
    return {x,title,items,page,pages,prev,next,count:list.length};
  });
}

function ink(ctx,value,x,y,width,size=10,color=ivory,align='left',serif=false){
  const px=Math.min(effectiveSize(size),size+(size>=11?1.5:1));
  ctx.font=(serif?'bold ':'500 ')+px+'px '+(serif?'Georgia,serif':'system-ui,sans-serif');
  ctx.textAlign=align;ctx.textBaseline='middle';
  ctx.fillStyle=color;ctx.fillText(value,x,y,width);
}
function control(ctx,g,b,plain=false){
  const {x,y,w,h,label,disabled}=b,hot=!disabled && b===g.buttons[g.hover];
  hubPlate(ctx,x,y,w,h,plain?'card':'inset');
  ctx.fillStyle=disabled?'#090a0c88':hot?'#ac65284d':plain?'#0002':'#7f421f42';
  ctx.fillRect(x+3,y+3,w-6,h-6);
  if(hot || b.selected){
    ctx.lineWidth=1;ctx.strokeStyle='#ffdd8c';
    ctx.strokeRect(x+3,y+3,w-6,h-6);
  }
  if(!plain)ink(ctx,label,x+w/2,y+h/2,w-17,w<45?19:11,disabled?'#c1b8a9':hot?'#fff9dc':ivory,'center',true);
}
function paragraph(ctx,lines,x,y,w){
  lines.forEach((line,i)=>ink(ctx,line,x,y+11*i,w,9,muted));
}
function itemRow(ctx,g,{action:b,item},worn){
  control(ctx,g,b,true);
  const {x,y,w,h}=b;
  if(!item){
    ink(ctx,b.label,x+12,y+h/2,w-80,10,muted);
    ink(ctx,t('Kosong'),x+w-12,y+h/2,62,9,muted,'right');
    return;
  }
  const color=RARITY_COLOR[item.rarity]||ivory;
  const rarity=english()?rarityNames[item.rarity]||item.rarity:item.rarity;
  ctx.fillStyle=color;ctx.fillRect(x+4,y+7,1.5,h-14);
  paintReward(ctx,item,x+21,y+h/2,27);
  ink(ctx,t(itemName(item)),x+40,y+13,w-50,11,ivory,'left',true);
  ink(ctx,worn?b.label:rarity,x+40,y+26,95,9,muted);
  ink(ctx,worn?(english()?'Remove':'Lepas'):b.label,x+w-11,y+26,62,9,gold,'right');
}

export function paintStation(ctx,g){
  const l=g._lay,c=g.char,en=english();
  ctx.save();
  ctx.fillStyle='#05070ac9';ctx.fillRect(0,0,480,270);
  if(g.panel==='meditasi'){
    hubPlate(ctx,69,38,342,194,'station');
    ink(ctx,t('Meditasi selesai'),240,73,288,19,gold,'center',true);
    ink(ctx,t('Darah dan Roh pulih sepenuhnya.'),240,101,300,11,ivory,'center');
    for(const [x,label,value,color] of [[167,t('Darah'),c.hp,'#ffaf92'],[313,t('Roh'),c.mana,'#a7dfff']]){
      hubPlate(ctx,x-69,118,138,37,'card');
      ink(ctx,label+'  ·  '+value,x,136,120,13,color,'center',true);
    }
    control(ctx,g,g.buttons[0]);
    ctx.restore();return;
  }
  hubPlate(ctx,8,4,464,262,'station');
  if(g.panel==='pintujelajah'){
    const lore=NPC_LORE.pintujelajah;
    ink(ctx,t('Pintu Jelajah'),33,32,200,18,gold,'left',true);
    control(ctx,g,g.buttons[0]);
    ink(ctx,t(lore.greet),33,67,412,11,ivory);
    ink(ctx,t(lore.hint),33,88,412,10,muted);
    for(const {target:b,risk} of l.floors){
      control(ctx,g,b);
      const fresh=risk==='BARU';
      ink(ctx,fresh?(en?'NEW':'BARU'):(en?'Safe':'Aman'),b.x+b.w/2,163,b.w,10,fresh?gold:jade,'center');
    }
    ink(ctx,t('Lantai')+' '+l.sel+(en?'  ·  Danger ×':'  ·  Bahaya ×')+l.diff.toFixed(2),33,203,246,12,gold,'left',true);
    ink(ctx,c.deepest?(en?'Deepest floor':'Lantai terdalam')+'  ·  '+c.deepest:
      (en?'First descent':'Penjelajahan pertama'),33,224,246,10,muted);
    control(ctx,g,g.buttons[g.buttons.length-1]);
    ctx.restore();return;
  }
  const title={kitab:'Kitab',kiai:'Kiai',lumbung:t('Lumbung')}[g.panel];
  ink(ctx,title,27,30,91,18,gold,'left',true);
  ctx.fillStyle='#947448';ctx.fillRect(124,19,.8,22);
  control(ctx,g,l.close);
  if(g.panel==='kitab'){
    ink(ctx,t('Poin keterampilan')+'  ·  '+(c.skillPoints||0),135,30,139,11,jade);
    control(ctx,g,l.reset);
    for(const r of l.rows){
      const {y}=r;
      ctx.fillStyle=r.rank?'#21383184':'#07090b85';ctx.fillRect(20,y,345,38);
      ctx.fillStyle='#795e3985';ctx.fillRect(20,y+37.5,345,.5);
      drawSkillIcon(ctx,c.cls,r.slot,23,y+3,32);
      ctx.strokeStyle=r.rank?gold:'#816844';ctx.lineWidth=.8;
      ctx.beginPath();ctx.arc(39,y+19,16,0,Math.PI*2);ctx.stroke();
      ink(ctx,r.name,61,y+8,139,11,ivory,'left',true);
      ink(ctx,(en?'Rank ':'Tingkat ')+r.rank+'/'+MAX_RANK,205,y+8,80,9,r.rank?jade:gold);
      ink(ctx,r.cost+' '+t('Roh'),356,y+8,65,9,'#a4dafa','right');
      paragraph(ctx,r.desc,61,y+20,296);
      control(ctx,g,r.action);
    }
  }else if(g.panel==='kiai'){
    ink(ctx,c.gold+' '+t('Koin'),135,30,100,11,gold);
    const hint=en?'One blessing per descent':'Satu berkat setiap kali turun';
    ink(ctx,g.messageT>0?t(g.message):hint,382,30,159,9,g.messageT>0?jade:muted,'right');
    ink(ctx,en?'Buy potions':'Beli obat',25,62,151,12,gold,'left',true);
    ink(ctx,c.blessings.length?(en?'Active blessing':'Berkat aktif'):(en?'Choose a blessing':'Pilih berkat'),198,62,254,12,gold,'left',true);
    for(const {id,price,action:b} of l.shop){
      control(ctx,g,b,true);
      const im=g.app.interface?.emblemImage;
      if(id!=='penawar' && im?.naturalWidth){
        const tile=id==='obat'?CONTROL_TILE.potion:CONTROL_TILE.belt2;
        const w=im.naturalWidth/4,h=im.naturalHeight/2;
        ctx.drawImage(im,tile%4*w,Math.floor(tile/4)*h,w,h,26,b.y+6,29,29);
      }else{
        ctx.strokeStyle='#ac935e';ctx.beginPath();ctx.arc(40,b.y+20,12,0,Math.PI*2);ctx.stroke();
        // Betel leaves distinguish the antidote from the two glass flasks.
        ctx.save();ctx.translate(40,b.y+20);
        for(const angle of [-.83,.74,0]){
          ctx.save();ctx.rotate(angle);
          ctx.beginPath();ctx.moveTo(0,6);ctx.quadraticCurveTo(-8,1,0,-9);
          ctx.quadraticCurveTo(8,1,0,6);ctx.fillStyle=angle?'#387161':'#68a869';ctx.fill();
          ctx.strokeStyle='#c9cb83';ctx.lineWidth=.5;ctx.lineTo(0,-7);ctx.stroke();ctx.restore();
        }
        ctx.restore();
      }
      ink(ctx,b.label,60,b.y+13,114,11,ivory,'left',true);
      ink(ctx,'× '+(c.potions[id]||0),60,b.y+27,39,9,muted);
      ink(ctx,price+' '+t('Koin'),174,b.y+27,72,9,b.disabled?'#ffac94':gold,'right');
    }
    control(ctx,g,l.sell);
    for(const {y,action,lines,taken} of l.offers){
      control(ctx,g,action,true);
      ink(ctx,action.label,203,y+12,180,11,taken?jade:ivory,'left',true);
      ink(ctx,taken?(en?'Active':'Aktif'):(en?'Choose':'Pilih'),448,y+12,57,9,taken?jade:gold,'right');
      paragraph(ctx,lines,203,y+24,245);
      if(taken){
        ink(ctx,NPC_LORE.kiai.name,204,161,240,12,gold,'left',true);
        paragraph(ctx,linesFor(NPC_LORE.kiai.greet,243,4),204,179,243);
      }
    }
  }else{
    control(ctx,g,l.toggle);
    const hint=en?'Stored items survive death.':'Simpanan aman saat gugur.';
    ink(ctx,g.messageT>0?t(g.message):hint,134,30,137,9,g.messageT>0?'#ffb291':muted);
    if(l.equipped){
      ink(ctx,t('Dipakai'),25,62,203,12,gold,'left',true);
      ink(ctx,(en?'Bag':'Bawaan')+'  '+c.inv.length+'/20',452,62,154,10,muted,'right');
      for(const row of l.equipped)itemRow(ctx,g,row,true);
    }else for(const col of l.cols){
      control(ctx,g,col.prev);control(ctx,g,col.next);
      ink(ctx,col.title+'  ·  '+col.count+(col.x>20?'/20':''),col.x+109,65,132,11,gold,'center',true);
      ink(ctx,(en?'Page ':'Halaman ')+(col.page+1)+' / '+col.pages,col.x+109,81,130,9,muted,'center');
      if(!col.items.length)ink(ctx,t('Kosong'),col.x+109,155,192,12,muted,'center',true);
      for(const row of col.items)itemRow(ctx,g,row,false);
    }
  }
  ctx.restore();
}
