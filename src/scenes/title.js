import { resumeTrial } from '../trial.js';
import { OnlineLobby } from '../game-mode.js';
import { maximizeCharacter } from '../character-boost.js';
import { setLanguage, getLanguage, t } from '../i18n.js';
import { W, H, DIFFICULTIES } from '../config.js';
import { setFontScale } from '../ui.js';
import { CLASSES } from '../classes.js';
import { GATE, GOLD, IVORY, backdrop, choice, contains, diamond, lettering, logo, painting, rule, torchlight } from './menu-art.js';

const menu = [
  ['mulai','Mulai'], ['kelas','Pilih Kelas'], ['pengaturan','Pengaturan'],
  ['intro','Putar Intro'], ['kredit','Kredit'], ['gema','Primbon Roh'],
];

function row(ids,labels,y) {
  const w=180/ids.length;
  return ids.map((id,i)=>({id,label:labels[i],x:47+i*w,y,w:w-4,h:26}));
}

export class Title {
  constructor(app) {
    this.app=app;
    this.t=0;
    this.sel=0;
    this.settingsOpen=false;
    this.buttons=menu.map(([id,label],i)=>({id,label,x:177,y:113+i*19,w:126,h:19}));
    this.savedTrial=resumeTrial();
    Object.assign(this.buttons[1],{x:88,w:153});
    this.buttons.splice(2,0,{id:'trial',x:241,y:132,w:151,h:19});
    if(OnlineLobby){
      Object.assign(this.buttons[0],{x:88,w:153});
      this.buttons.push({id:'online',label:'Online',x:241,y:113,w:151,h:19});
    }
    this.setRect={x:26,y:9,w:428,h:252};
    this.closeButton={x:258,y:218,w:176,h:27,label:'Kembali'};
    const levels=['ringan','biasa','berat'];
    this.diffButtons=row(levels,levels.map(id=>DIFFICULTIES[id].name),57);
    this.textButtons=row([1,1.15,1.3],['Normal','Besar','Terbesar'],100);
    this.languageButtons=row(['id','en'],['Indonesia','English'],143);
    this.maxStatsButton={x:169,y:180,w:54,h:26,label:''};
    this.muteButton={x:380,y:132,w:54,h:26,label:''};
    this.motionButton={x:380,y:162,w:54,h:26,label:''};
    this.qualityButton={x:380,y:192,w:54,h:22,label:''};
    const audioRow=(channel,y)=>[-1,1].map(step=>({channel,step,x:step<0?258:402,y,w:32,h:26,label:step<0?'-':'+'}));
    this.rows=[this.diffButtons,this.textButtons,this.languageButtons,[this.maxStatsButton],
      audioRow('music',57),audioRow('effects',100),[this.muteButton],[this.motionButton],[this.qualityButton],[this.closeButton]];
    if(app.analytics) {
      this.privacyButton={x:348,y:16,w:86,h:24,label:''};
      this.rows.push([this.privacyButton]);
    }
    this.rowIndex=0;
    this.app.audio.setMusic('title',0);
    painting(GATE);
  }

  bestRun() {
    return (this.app.data.cakra || []).reduce((best,run)=>
      !best || run.deepest>best.deepest ? run : best,null);
  }

  activate(b) {
    this.app.audio.play('click');
    switch(b.id) {
      case 'gema': void this.app.assetsLoaded; this.panel='gema'; break;
      case 'mulai': this.app.go(this.app.character?.kumLock?'game':this.app.character?'hub':'classSelect'); break;
      case 'online': if(OnlineLobby)this.app.go('onlineLobby'); break;
      case 'trial':
        if(this.savedTrial)this.app.go('game',{trial:this.savedTrial});
        else this.app.go('classSelect',{trial:true});
        break;
      case 'kelas': this.app.go('classSelect'); break;
      case 'kredit': this.app.go('credits'); break;
      case 'intro': this.app.go('intro'); break;
      case 'pengaturan':
        this.settingsOpen=true;
        this.rowIndex=0;
        this.keyboard=false;
        break;
    }
  }

  selectedValues() {
    const s=this.app.data.settings;
    return [s.difficulty,s.textScale||1,getLanguage(),s.unlockMaxStats,null,null,s.muted,s.reducedMotion,s.lowQuality];
  }

  apply(b) {
    const s=this.app.data.settings;
    if(this.privacyButton && b===this.privacyButton)return this.app.analytics.openSettings(getLanguage());
    if(b===this.closeButton) {
      this.settingsOpen=false;
      return;
    }
    if(this.diffButtons.includes(b))s.difficulty=b.id;
    if(this.textButtons.includes(b)) {
      s.textScale=b.id;
      setFontScale(b.id);
    }
    if(this.languageButtons.includes(b)) {
      s.language=b.id;
      setLanguage(b.id);
    }
    if(b.channel) {
      const audio=this.app.audio;
      const current=audio.mix[b.channel];
      audio.setMix(b.channel,Math.round((current+b.step*.1)*100)/100);
      audio.play('click');
      return;
    }
    if(b===this.motionButton)s.reducedMotion=!s.reducedMotion;
    if(b===this.qualityButton){s.lowQuality=!s.lowQuality;this.app.resize();}
    if(b===this.muteButton) {
      s.muted=!s.muted;
      this.app.audio.setMuted(s.muted);
    }
    if(b===this.maxStatsButton) {
      s.unlockMaxStats=!s.unlockMaxStats;
      if(s.unlockMaxStats && this.app.character)maximizeCharacter(this.app.character);
    }
    this.app.persist();
    this.app.audio.play('click');
  }

  updateSettings(input) {
    if(input.pressed('menu')) { this.settingsOpen=false; return; }
    if(input.clicked && input.mouse.inside) {
      this.keyboard=false;
      if(!contains(input.mouse,this.setRect)) { this.settingsOpen=false; return; }
      for(const row of this.rows) {
        const {channel,y,h}=row[0];
        if(channel && contains(input.mouse,{x:290,y,w:112,h})) {
          const volume=Math.max(0,Math.min(100,Math.round((input.mouse.x-298)*100/96)));
          this.app.audio.setMix(channel,volume/100);
          this.app.audio.play('click');
          return;
        }
        for(const b of row)if(contains(input.mouse,b))return this.apply(b);
      }
    }
    const dy=Number(input.pressed('down'))-Number(input.pressed('up'));
    const dx=Number(input.pressed('right'))-Number(input.pressed('left'));
    if(dy || dx)this.keyboard=true;
    if(dy)this.rowIndex=(this.rowIndex+dy+this.rows.length)%this.rows.length;
    const options=this.rows[this.rowIndex];
    if(options[0].channel) {
      if(dx)this.apply(options[dx<0?0:1]);
      return;
    }
    const active=this.selectedValues()[this.rowIndex];
    const index=Math.max(0,options.findIndex(b=>b.id===active));
    if((dx && options.length>1) || input.pressed('confirm')) {
      this.apply(options[(index+dx+options.length)%options.length]);
    }
  }

  closePanel() { this.panel=null; }

  update(input) {
    this.t+=1/60;
    const au=this.app.audio;
    if(au.ctx && au.track!=='title')au.setMusic('title',0);
    if(this.panel==='gema') {
      if(input.pressed('menu'))this.closePanel();
      else if(input.pressed('up') || input.pressed('left'))this.app.interface.archive?.turn(-1);
      else if(input.pressed('down') || input.pressed('right'))this.app.interface.archive?.turn(1);
      return;
    }
    if(this.settingsOpen)return this.updateSettings(input);
    const m=input.mouse;
    const hot=this.buttons.findIndex(b=>contains(m,b));
    const moved=m.x!==this.lastX || m.y!==this.lastY;
    this.lastX=m.x;
    this.lastY=m.y;
    const previous=this.sel;
    if(hot>=0 && (moved || input.clicked))this.sel=hot;
    const dy=Number(input.pressed('down'))-Number(input.pressed('up'));
    this.sel=(this.sel+dy+this.buttons.length)%this.buttons.length;
    if(OnlineLobby && (this.sel===0 || this.buttons[this.sel].id==='online') && (input.pressed('left') || input.pressed('right'))) {
      this.sel=this.sel===0?this.buttons.length-1:0;
    }
    if((this.sel===1 || this.sel===2) && (input.pressed('left') || input.pressed('right')))this.sel=3-this.sel;
    if(this.sel!==previous)au.play('hover');
    if(input.clicked && hot>=0)this.activate(this.buttons[hot]);
    else if(input.pressed('confirm'))this.activate(this.buttons[this.sel]);
  }

  draw(ctx) {
    const settings=this.app.data.settings;
    const still=settings.reducedMotion;
    backdrop(ctx,GATE,.22);
    for(const x of [81,399])torchlight(ctx,x,188,this.t,still);
    const character=this.app.character;
    const en=getLanguage()==='en';
    this.buttons[2].label=this.savedTrial?(en?'Resume trial':'Lanjut ujian'):(en?'Relic Trial':'Uji Pusaka');
    this.buttons[6].label=en?'Bestiary':'Primbon Roh';
    logo(ctx,75);
    rule(ctx,182,107,116);
    if(!OnlineLobby)this.buttons[0].label=character?(en?'Continue':'Lanjutkan'):(en?'Play':'Mulai');
    else this.buttons[0].label=character?(en?'Resume offline':'Lanjutkan luring'):(en?'Play offline':'Main luring');
    if(OnlineLobby)this.buttons.at(-1).label=en?'Play online (beta)':'Main daring (beta)';
    this.buttons.find(b=>b.id==='intro').label=en?'Replay Intro':'Putar Intro';
    for(const [i,b] of this.buttons.entries()) {
      const active=i===this.sel;
      const y=b.y+b.h/2, cx=b.x+b.w/2;
      if(active) {
        const gradient=ctx.createLinearGradient(b.x,0,b.x+b.w,0);
        gradient.addColorStop(0,'rgba(207,134,57,0)');
        gradient.addColorStop(.5,'rgba(211,139,63,.32)');
        gradient.addColorStop(1,'rgba(207,134,57,0)');
        ctx.fillStyle=gradient;
        ctx.fillRect(b.x,b.y,b.w,b.h);
        const gap=(b.id==='online'?68:48)+(still?0:Math.sin(this.t*2.6)*1.2);
        diamond(ctx,cx-gap,y,3);
        diamond(ctx,cx+gap,y,3);
      }
      lettering(ctx,t(b.label),cx,y,active?12:10.8,active?IVORY:b.id==='trial'?GOLD:'#dfd5c7',{serif:true,width:b.id==='online'?124:86});
    }
    if(character) {
      const role=CLASSES[character.cls]?.name||character.cls;
      lettering(ctx,`${character.name}  ·  ${role}  ·  ${t('Lantai')} ${character.floor||1}`,240,237,8,GOLD,{width:184});
    }
    const best=this.bestRun();
    if(best)lettering(ctx,`${en?'Best floor':'Rekor lantai'} ${best.deepest||1}  ·  ${best.name}`,17,255,8,'#d6c7ae',{align:'left',width:205});
    lettering(ctx,'1.5',463,255,8,'#dbccad',{align:'right',tracking:1});
    if(this.settingsOpen)this.drawSettings(ctx);
  }

  drawSettings(ctx) {
    const s=this.app.data.settings;
    const r=this.setRect;
    ctx.fillStyle='rgba(3,4,8,.62)';
    ctx.fillRect(0,0,W,H);
    ctx.fillStyle='rgba(13,14,18,.98)';
    ctx.fillRect(r.x,r.y,r.w,r.h);
    ctx.lineWidth=.5;
    ctx.strokeStyle='#886d47';
    ctx.strokeRect(r.x,r.y,r.w,r.h);
    lettering(ctx,t('Pengaturan'),240,29,13,IVORY,{serif:true});
    rule(ctx,156,41,168);
    const titles=['Kesulitan','Ukuran teks','Bahasa','Semua kelas · stat maks','Volume musik','Volume efek','Bisu','Kurangi guncangan dan kilatan','Kualitas ringan'];
    const selected=this.selectedValues();
    ctx.fillStyle='#785e3a';ctx.fillRect(240,48,.5,195);
    for(const [i,options] of this.rows.entries()) {
      const {x,y,h,channel}=options[0];
      const privacy=options[0]===this.privacyButton;
      if(privacy)this.privacyButton.label=getLanguage()==='en'?'Privacy':'Privasi';
      const toggle=options.length===1 && options[0]!==this.closeButton && !privacy;
      const focus=this.keyboard && this.rowIndex===i;
      if(titles[i])lettering(ctx,t(titles[i]),i<4?47:258,toggle?y+h/2:y-8,8.5,GOLD,{align:'left',width:toggle?117:174});
      if(focus)diamond(ctx,(privacy?x:i<4?47:258)-7,y+h/2,3);
      if(channel) {
        const value=this.app.audio.mix[channel];
        lettering(ctx,Math.round(value*100)+'%',346,y+8,9,IVORY,{width:90});
        ctx.fillStyle='#3a3731';ctx.fillRect(298,y+18,96,2);
        ctx.fillStyle=GOLD;ctx.fillRect(298,y+18,96*value,2);
        diamond(ctx,298+96*value,y+19,3,IVORY);
      }
      for(const b of options) {
        if(toggle)b.label=selected[i]?'Aktif':'Nonaktif';
        const active=i<3?b.id===selected[i]:toggle && selected[i];
        choice(ctx,b,active||contains(this.app.input.mouse,b)||focus&&channel,b===this.closeButton);
      }
    }
    lettering(ctx,t('Lv 60 · atribut 60 · jurus 5'),135,219,8,'#c9c1b3',{width:177});
    lettering(ctx,t('Upgrade lama tetap.'),135,232,8,'#c9c1b3',{width:177});
  }
}
