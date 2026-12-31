import { newTrial } from '../trial.js';
import { maximizeCharacter } from '../character-boost.js';
import { charStats } from '../items.js';
import { warmHeroTravel } from '../hero-motion.js';
import { drawSkillIcon, loadSkillArt } from '../painted.js';
import { drawHeroPortrait, preloadHeroPortraits } from '../hero-portraits.js';
import { CLASSES, makeCharacter, randomName } from '../classes.js';
import { getLanguage, t } from '../i18n.js';
import { getFontScale } from '../ui.js';
import { COURT, GOLD, IVORY, backdrop, contains, diamond, lettering, painting, rule } from './menu-art.js';

const ORDER=['satria','pemburu','dukun','pesilat'];
const CARDS=ORDER.map((id,i)=>({x:12+80*i,y:51,w:76,h:152,id}));
const GENDERS=['male','female'].map((id,i)=>({id,x:309+i*80,y:4,w:79,h:38}));
const FIELD={x:12,y:220,w:122,h:38};
const styles={
  satria:['Petarung jarak dekat','Close combat','#f7bc6d'],
  pemburu:['Pemanah dan peramu racun','Archery and poison','#c4de96'],
  dukun:['Pemanggil roh','Spirit summoning','#d6b9fd'],
  pesilat:['Penari Guntur','Thunder Dancer','#77e8ce'],
};
const wrap=(n,length)=>(n+length)%length;
const gear=['Keris, spear, disc','Blowpipe, arrows, mace','Talisman, necklace, relic','Unarmed · four-hit chain'];

const BRONZE='ui/kraton-bronze.webp';
const CREST='ui/kayon-crest.webp';

// A stepped sill and folded corner clasps catch the same upper-left light as the portraits.
function shrineFrame(ctx,x,y,w,h,{bright=false,surface=false,ember=false}={}) {
  ctx.save();
  const cut=Math.min(3.2,h/6);
  ctx.beginPath();
  ctx.moveTo(x+cut,y);ctx.lineTo(x+w-cut,y);ctx.lineTo(x+w,y+cut);ctx.lineTo(x+w,y+h-cut);
  ctx.lineTo(x+w-cut,y+h);ctx.lineTo(x+cut,y+h);ctx.lineTo(x,y+h-cut);ctx.lineTo(x,y+cut);ctx.closePath();
  if(surface){
    ctx.save();ctx.clip();
    ctx.fillStyle=ember?'#62351b':'#211e19';ctx.fillRect(x,y,w,h);
    const texture=painting(BRONZE);
    if(texture){
      ctx.globalAlpha=ember?.48:.72;
      for(let dx=0;dx<w;dx+=70)for(let dy=0;dy<h;dy+=70)ctx.drawImage(texture,x+dx,y+dy,70,70);
      ctx.globalAlpha=1;
    }
    const patina=ctx.createLinearGradient(x,y,x+w*.3,y+h);
    patina.addColorStop(0,bright?'#e9b96340':'#b58e6426');
    patina.addColorStop(.55,ember?'#622d16a8':'#100d0cac');patina.addColorStop(1,'#060607b8');
    ctx.fillStyle=patina;ctx.fillRect(x,y,w,h);ctx.restore();
  }
  const metal=ctx.createLinearGradient(x,y,x+w*.65,y+h);
  metal.addColorStop(0,bright?'#ffe1a3':'#be9b67');metal.addColorStop(.28,'#543923');
  metal.addColorStop(.58,bright?'#dfba75':'#8c704c');metal.addColorStop(1,'#483224');
  ctx.strokeStyle='#090808';ctx.lineWidth=2.1;ctx.stroke();
  ctx.strokeStyle=metal;ctx.lineWidth=bright?1.1:.72;ctx.stroke();
  for(const sx of [1,-1])for(const sy of [1,-1]){
    ctx.save();ctx.translate(x+(sx===1?0:w),y+(sy===1?0:h));ctx.scale(sx,sy);
    ctx.beginPath();ctx.moveTo(.2,9);ctx.lineTo(.2,3);ctx.lineTo(3,.2);ctx.lineTo(11,.2);
    ctx.lineTo(7,2);ctx.lineTo(4.5,2);ctx.lineTo(2,4.5);ctx.closePath();
    ctx.fillStyle=bright?'#c79b58':'#856440';ctx.fill();diamond(ctx,3.4,3.4,.85,bright?'#ffdda0':'#dec69b');ctx.restore();
  }
  ctx.restore();
}
function crest(ctx,x,y,w,h){
  const art=painting(CREST);
  if(art)ctx.drawImage(art,x,y,w,h);
}

// Small engraved marks sit beside the class title, clear of the paintings.
function classMark(ctx,id,x,y,color) {
  ctx.save();
  ctx.translate(x,y);
  ctx.strokeStyle=color;ctx.fillStyle=color;
  ctx.lineWidth=.9;ctx.lineCap='round';ctx.lineJoin='round';
  const path=(...v)=>{
    ctx.beginPath();ctx.moveTo(v[0],v[1]);
    for(let i=2;i<v.length;i+=2)ctx.lineTo(v[i],v[i+1]);
    ctx.stroke();
  };
  if(id==='satria'){
    ctx.rotate(.38);path(-1,4,-2,1,-.5,-2,-1.6,-4,1,-9,.8,-5,2,-3,.4,0,1,4);
    path(-3.5,4,2.7,4);path(0,4,0,7,-2,8);
  }else if(id==='pemburu'){
    path(-6,7,6,-6);path(1.5,-5,7,-7,5.3,-1.7);path(-5,2,-5,5,-2,5);
    path(-6.8,4,-6.8,7,-3.6,7);
  }else if(id==='dukun'){
    path(0,-8,5,-1,0,6,-5,-1,0,-8);path(0,-4,2,-1,0,2,-2,-1,0,-4);
    path(-4,4,-3,7);path(4,4,3,7);path(0,7,0,9);
  }else{
    ctx.beginPath();ctx.arc(0,0,6.7,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,4.6,0,Math.PI*2);ctx.stroke();
    diamond(ctx,0,0,2.6,color);
    for(let i=0;i<4;i++){path(0,-8.2,0,-9);ctx.rotate(Math.PI/2);}
  }
  ctx.restore();
}

function preview(id,boost) {
  const cls=CLASSES[id];
  if(!boost)return cls.base;
  const s=charStats(maximizeCharacter(makeCharacter(id,'Preview')));
  return {...cls.base,hp:s.maxHp,mana:s.maxMana,armor:s.armor,
    dmg:[s.dmgMin,s.dmgMax].map(n=>Math.round(n*(1+s.dmgPct/100)))};
}

export class ClassSelect {
  constructor(app,{trial=false,online=false,profile=null}={}) {
    this.app=app;
    this.trial=trial;
    this.online=online;
    this.onlineProfile=profile;
    this.customName=false;
    this.confirming=false;
    this.row=1;
    this.footer=4;
    const previous=online?profile:app.character;
    this.setSelection(previous?.cls,previous?.gender);
    if(online && profile?.name){this.name=profile.name;this.customName=true;}
    this.stats=ORDER.map(id=>preview(id,!online && !trial && app.data.settings.unlockMaxStats));
    this.buttons=[
      {...FIELD,action:()=>this.editName()},
      {x:138,y:220,w:69,h:38,label:'Acak Nama',action:()=>this.rollName()},
      {x:211,y:220,w:69,h:38,label:'Acak Kelas',action:()=>this.select(wrap(this.sel+1+Math.floor(Math.random()*(ORDER.length-1)),ORDER.length))},
      {x:284,y:220,w:62,h:38,label:'Kembali',action:()=>this.back()},
      {x:350,y:220,w:118,h:38,label:'Mulai Turun',action:()=>this.beginRun()},
    ];
    this.confirmButtons=[
      {x:125,y:145,w:107,h:38,label:'Kembali',action:()=>{this.confirming=false;}},
      {x:240,y:145,w:115,h:38,label:'Ganti karakter',action:()=>this.beginRun()},
    ];
    // Open the keyboard synchronously with the gesture on iOS.
    this.onPointer=e=>{
      if(this.confirming || this.app.pending || e.button!==0)return;
      const rect=app.canvas.getBoundingClientRect();
      const p={inside:true,x:(e.clientX-rect.left)*480/rect.width,y:(e.clientY-rect.top)*270/rect.height};
      // The editor takes focus on pointerdown. Commit the previous
      // portrait choice before another tap can replace the frame's click.
      if(contains(p,FIELD)){
        app.input.clicked=false;
        this.row=2;this.footer=0;this.editName();
      }else{
        this.editor?.blur();
        if(this.pickPortrait(p))app.input.clicked=false;
      }
    };
    app.canvas.addEventListener('pointerdown',this.onPointer);
    this.artRevision=0;
    this.heroReady=preloadHeroPortraits().then(()=>{this.artRevision++;});
    loadSkillArt().then(()=>{this.artRevision++;});
    painting(COURT);
    app.audio.setMusic('hub',0);
  }

  setSelection(id,gender) {
    this.sel=Math.max(0,ORDER.indexOf(id));
    this.gender=gender==='female'?'female':'male';
    if(!this.customName)this.name=randomName(ORDER[this.sel],this.gender);
    this.t=0;
  }

  rollName() {
    this.customName=false;
    const previous=this.name;
    for(let i=0;i<6 && this.name===previous;i++)this.name=randomName(ORDER[this.sel],this.gender);
  }

  editName() {
    if(this.editor)return;
    const input=this.editor=document.createElement('input');
    input.setAttribute('aria-label',t('Nama'));
    input.maxLength=14;
    input.value=this.name;
    input.autocomplete='off';
    input.enterKeyHint='done';
    Object.assign(input.style,{position:'fixed',zIndex:30,boxSizing:'border-box',
      background:'#100f11',color:IVORY,border:'1px solid #d1af79',padding:'0 8px'});
    input.onkeydown=e=>{
      e.stopPropagation();
      if(e.isComposing)return;
      if(e.key==='Escape' || e.key==='Enter'){
        e.preventDefault();
        this.finishEdit(e.key==='Escape');
      }
    };
    input.onblur=()=>{
      if(!this.cancelEdit){
        this.customName=Boolean(input.value.trim());
        this.name=input.value.trim() || randomName(ORDER[this.sel],this.gender);
      }
      this.cancelEdit=false;
      input.remove();
      this.editor=null;
      this.row=1;
    };
    this.positionEditor();
    document.body.appendChild(input);
    input.focus({preventScroll:true});
    input.select();
  }

  finishEdit(cancel) {
    this.cancelEdit=cancel;
    this.editor.blur();
  }

  positionEditor() {
    const rect=this.app.canvas.getBoundingClientRect();
    const scale=rect.width/480;
    const viewport=globalThis.visualViewport;
    const top=Math.min(rect.top+FIELD.y*scale,(viewport?viewport.offsetTop+viewport.height:Infinity)-FIELD.h*scale-6);
    Object.assign(this.editor.style,{left:rect.left+FIELD.x*scale+'px',top:Math.max(0,top)+'px',
      width:FIELD.w*scale+'px',height:FIELD.h*scale+'px',fontSize:Math.max(16,10*scale)+'px'});
  }

  dispose() {
    this.app.canvas.removeEventListener('pointerdown',this.onPointer);
    this.editor?.remove();
    if(this.plate){this.plate.width=this.plate.height=1;this.plate=null;}
  }

  pickPortrait(point) {
    const card=CARDS.findIndex(c=>contains(point,c));
    const gender=GENDERS.find(b=>contains(point,b));
    if(card<0 && !gender)return false;
    this.row=1;
    if(gender)this.select(this.sel,gender.id);
    else this.select(card);
    return true;
  }

  select(index,gender=this.gender) {
    if(index===this.sel && gender===this.gender)return;
    this.setSelection(ORDER[index],gender);
    this.app.audio.play('hover');
  }

  update(input) {
    this.t+=1/60;
    if(this.app.pending)return;
    const key=k=>input.pressed(k);
    if(this.editor){
      if(key('menu') || key('confirm'))this.finishEdit(key('menu'));
      else this.positionEditor();
      return;
    }
    const buttons=this.confirming?this.confirmButtons:this.buttons;
    if(input.clicked) {
      const i=buttons.findIndex(b=>contains(input.mouse,b));
      if(i>=0) {
        if(!this.confirming){this.row=2;this.footer=i;}
        this.app.audio.play('click');
        buttons[i].action();
        return;
      }
    }
    const dx=Number(key('right'))-Number(key('left'));
    if(this.confirming){
      if(key('menu')){this.confirming=false;return;}
      if(dx){this.confirmIndex=1-this.confirmIndex;return;}
      if(key('confirm'))this.confirmButtons[this.confirmIndex].action();
      return;
    }
    if(key('menu')){this.back();return;}
    if(input.clicked) {
      this.pickPortrait(input.mouse);
      return;
    }
    if(key('beginRun')){this.beginRun();return;}
    if(key('randomName'))this.rollName();
    if(key('toggleGender'))this.select(this.sel,this.gender==='male'?'female':'male');
    const shift=Number(key('nextClass'))-Number(key('previousClass'));
    if(shift){this.row=1;this.select(wrap(this.sel+shift,ORDER.length));}
    const dy=Number(key('down') || key('map'))-Number(key('up'));
    if(dy){this.row=wrap(this.row+dy,3);this.app.audio.play('hover');}
    if(dx){
      if(this.row===0)this.select(this.sel,this.gender==='male'?'female':'male');
      if(this.row===1)this.select(wrap(this.sel+dx,ORDER.length));
      if(this.row===2){this.footer=wrap(this.footer+dx,this.buttons.length);this.app.audio.play('hover');}
    }
    if(key('confirm')){
      if(this.row===0)this.row=1;
      else if(this.row===1)this.beginRun();
      else this.buttons[this.footer].action();
    }
  }

  back() {
    this.app.go(this.online?'onlineLobby':'title',this.online?{profile:this.onlineProfile}:undefined);
  }

  beginRun() {
    if(this.online) {
      const profile={name:this.name,cls:ORDER[this.sel],gender:this.gender,room:this.onlineProfile?.room||'nusantara'};
      this.app.audio.play('equip');
      this.app.go('onlineLobby',{profile});
      return;
    }
    if(this.trial){
      this.app.go('game',{trial:newTrial({cls:ORDER[this.sel],name:this.name,gender:this.gender})});
      return;
    }
    if(this.app.character && !this.confirming) {
      this.confirming=true;
      this.confirmIndex=0;
      return;
    }
    const cls=ORDER[this.sel];
    warmHeroTravel(cls,this.gender);
    this.app.character=makeCharacter(cls,this.name,this.gender);
    this.app.analytics?.event('hero_chosen',this.app.character);
    this.app.audio.play('equip');
    this.app.go('hub');
  }

  draw(ctx) {
    const still=this.app.data.settings.reducedMotion || this.app.data.settings.lowQuality;
    const active=CARDS[this.sel], mouse=this.app.input.mouse;
    // Keep a single backing-resolution plate. Small sparks are the only part
    // that changes after the introductory portrait movement settles.
    if(this.t<.46 && !still)this.drawPlate(ctx);
    else {
      const hover=this.buttons.findIndex(b=>contains(mouse,b))+','+CARDS.findIndex(b=>contains(mouse,b))+','+GENDERS.findIndex(b=>contains(mouse,b));
      const signature=[ctx.canvas.width,ctx.canvas.height,this.sel,this.gender,this.name,this.row,this.footer,
        still,getLanguage(),getFontScale(),hover,this.app.input.isTouch,this.app.input.pad?.active,
        this.artRevision,Boolean(painting(COURT)),Boolean(painting(BRONZE)),Boolean(painting(CREST)),this.confirming].join('|');
      if(!this.plate)this.plate=document.createElement('canvas');
      if(this.plateKey!==signature){
        const plate=this.plate;
        if(plate.width!==ctx.canvas.width || plate.height!==ctx.canvas.height){
          plate.width=ctx.canvas.width;plate.height=ctx.canvas.height;
        }
        const g=plate.getContext('2d');
        g.setTransform(plate.width/480,0,0,plate.height/270,0,0);
        this.drawPlate(g);
        this.plateKey=signature;
      }
      ctx.drawImage(this.plate,0,0,480,270);
    }
    if(!still && !this.confirming){
      const {x,w,h}=active,y=active.y-2;
      ctx.save();
      ctx.globalCompositeOperation='screen';
      ctx.fillStyle=styles[active.id][2];
      for(let n=0;n<15;n++){
        const life=(n*.618+this.t*(.24+n%3*.053))%1;
        const px=x+3+(n*29.8)%(w-6)+2*Math.sin(n*9+life*5);
        ctx.globalAlpha=Math.sin(life*Math.PI)*.78;
        ctx.fillRect(px,y+h-24-life*53,.55+(n%3)*.18,1.1+life);
      }
      ctx.restore();
    }
    if(this.confirming)this.drawConfirmation(ctx,getLanguage()==='en');
  }

  drawPlate(ctx) {
    const en=getLanguage()==='en', input=this.app.input;
    const pad=input.pad?.active;
    backdrop(ctx,COURT,.50);
    rule(ctx,12,38,113);
    lettering(ctx,t('Pilih Kelas'),12,23,17,IVORY,{align:'left',serif:true,width:111});
    if(input.isTouch)rule(ctx,137,23,157);
    else {
      const hint=pad?(en?'LB / RB   Class     Y   Gender':'LB / RB   Kelas     Y   Gender'):
        (en?'← →   Class     ↑ ↓   Options':'← →   Kelas     ↑ ↓   Opsi');
      lettering(ctx,hint,216,24,8.3,'#e0cfb7',{width:158});
    }
    GENDERS.forEach((b,i)=>{
      const active=b.id===this.gender;
      const label=en?['Male','Female'][i]:['Pria','Wanita'][i];
      this.button(ctx,b,label,active,this.row===0 && active);
    });
    for(const [i,card] of CARDS.entries())this.drawPortrait(ctx,card,i);
    this.drawDetails(ctx,en);
    const labels=en?['','Random name','Random class','Back','Descend']:['','Acak Nama','Acak Kelas','Kembali','Mulai Turun'];
    if(this.trial)labels[4]=en?'Start trial':'Uji Pusaka';
    if(this.online)labels[4]=en?'Use this hero':'Pilih pahlawan';
    if(pad){labels[1]='X  '+labels[1];labels[4]='START   '+labels[4];}
    this.buttons.forEach((b,i)=>this.button(ctx,b,labels[i],i===4,this.row===2 && this.footer===i));
    lettering(ctx,t('Nama').toUpperCase(),FIELD.x+7,FIELD.y+10,7.1,GOLD,{align:'left',tracking:1,width:FIELD.w-14});
    lettering(ctx,this.name,FIELD.x+7,FIELD.y+25,10.5,IVORY,{align:'left',width:FIELD.w-24});
    // Pencil nib marks the live name field, including on touch devices.
    const x=FIELD.x+FIELD.w-12,y=FIELD.y+18;
    ctx.save();
    ctx.translate(x,y);ctx.rotate(Math.PI*.23);ctx.fillStyle=GOLD;
    ctx.fillRect(-1,-4,2,7);ctx.fillRect(-1,-6,2,1);
    diamond(ctx,0,4,1.35);
    ctx.restore();
  }

  button(ctx,b,label,active,focused) {
    const {x,y,w,h}=b,hover=!this.confirming && contains(this.app.input.mouse,b);
    const primary=b===this.buttons[4];
    shrineFrame(ctx,x+.5,y+.5,w-1,h-1,{surface:true,bright:active||focused||hover,ember:primary});
    if(active || focused){
      rule(ctx,x+8,y+h-4,w-16);
      diamond(ctx,x+w/2,y+h-4,focused?2.8:1.8,focused?IVORY:GOLD);
    }
    if(label)lettering(ctx,label,x+w/2,y+h/2,primary?11.6:w<73?8.8:10.6,active||hover||focused?IVORY:'#e6d6bd',{serif:true,width:w-9});
  }

  drawPortrait(ctx,card,i) {
    const {x,w,h,id}=card;
    const active=this.sel===i,focused=active && this.row===1;
    const hovered=contains(this.app.input.mouse,card);
    const accent=styles[id][2];
    const y=card.y-(active?2:0);
    const still=this.app.data.settings.reducedMotion || this.app.data.settings.lowQuality;
    const ease=still?1:1-Math.pow(1-Math.min(1,this.t*2.25),3);
    const z=active?1+.04*ease:1;
    ctx.save();
    ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
    ctx.fillStyle='#121318';ctx.fillRect(x,y,w,h);
    if(!drawHeroPortrait(ctx,id,this.gender,x-(z-1)*w/2,y-(z-1)*h*.22,w*z,h*z)){
      diamond(ctx,x+w/2,y+h*.44,14,accent+'44');
      diamond(ctx,x+w/2,y+h*.44,8,accent+'88');
      diamond(ctx,x+w/2,y+h*.44,3,accent);
    }
    const shade=ctx.createLinearGradient(0,y,0,y+h);
    shade.addColorStop(0,'rgba(5,6,9,.16)');
    shade.addColorStop(.34,'rgba(5,6,9,0)');
    shade.addColorStop(.62,'rgba(5,6,9,0)');
    shade.addColorStop(.88,'rgba(5,6,9,.83)');
    shade.addColorStop(1,'#06070b');
    ctx.fillStyle=shade;
    ctx.fillRect(x,y,w,h);
    if(!active){
      ctx.fillStyle=hovered?'rgba(6,8,14,.03)':'rgba(6,8,14,.11)';
      ctx.fillRect(x,y,w,h);
    } else if(!still && ease<1){
      ctx.globalAlpha=.18*(1-ease);
      ctx.fillStyle=accent;
      ctx.fillRect(x,y,w,h);
    }
    if(active){
      // A low band of reflected class light keeps sparks off faces and labels.
      ctx.globalCompositeOperation='screen';
      const aura=ctx.createRadialGradient(x+w*.5,y+h,0,x+w*.5,y+h,w*.75);
      aura.addColorStop(0,accent);
      aura.addColorStop(1,accent+'00');
      ctx.globalAlpha=.23;
      ctx.fillStyle=aura;
      ctx.fillRect(x,y+h-w*.75,w,w*.75);

    }
    ctx.restore();
    shrineFrame(ctx,x+1,y+1,w-2,h-2,{bright:active||hovered});
    rule(ctx,x+8,y+h-25,w-16);
    if(active){
      crest(ctx,x+w/2-22,y-3,44,14);
      diamond(ctx,x+w/2,y+h-1,focused?4.4:3.4,'#c3995b');
      diamond(ctx,x+w/2,y+h-1,2.2,accent);
    }
    lettering(ctx,CLASSES[id].name,x+w/2,y+h-16,12.8,active?IVORY:'#ece0cf',{serif:true,width:w-8});
  }

  drawDetails(ctx,en) {
    const id=ORDER[this.sel], cls=CLASSES[id], base=this.stats[this.sel];
    const left=339,right=468,w=right-left;
    const accent=styles[id][2];
    const scale=Math.min(getFontScale(),1.32);
    shrineFrame(ctx,left-6,47,w+11,160,{surface:true});
    lettering(ctx,cls.name,left,58,15.7*scale,IVORY,{serif:true,align:'left',width:w-23,fixed:true});
    classMark(ctx,id,right-8,59,accent);
    lettering(ctx,styles[id][en?1:0],left,75,8.6,accent,{align:'left',width:w});
    const rows=[[t('Darah'),base.hp],[t('Roh'),base.mana],[en?'Armor':'Zirah',base.armor],
      [en?'Damage':'Serangan',base.dmg.join('–')],[en?'Speed':'Gerak',base.speed.toFixed(2)+'×']];
    for(const [i,[label,value]] of rows.entries()){
      const y=93+13.2*i;
      lettering(ctx,label,left,y,8.8*scale,'#ded4c5',{align:'left',width:w*.54,fixed:true,serif:true});
      lettering(ctx,String(value),right,y,9.2*scale,IVORY,{align:'right',width:w*.44,fixed:true,serif:true});
      if(i!==4){ctx.fillStyle='rgba(230,196,152,.2)';ctx.fillRect(left,y+6.4,w,.4);}
    }
    rule(ctx,left,156,w);
    const description=en?gear[this.sel]:id==='pesilat'?'Tangan kosong · empat ketuk':cls.weaponHint;
    lettering(ctx,description,left,167,8.4,accent,{align:'left',width:w});
    for(let i=0;i<cls.skills.length;i++){
      const x=left+i*26.5;
      ctx.fillStyle='#0a0b0e';ctx.fillRect(x,180,23,23);
      ctx.strokeStyle='#856848';ctx.lineWidth=.45;ctx.strokeRect(x,180,23,23);
      drawSkillIcon(ctx,id,i,x+.5,180.5,22);
    }
  }

  drawConfirmation(ctx,en) {
    ctx.fillStyle='rgba(4,5,9,.82)';
    ctx.fillRect(0,0,480,270);
    shrineFrame(ctx,102,73,276,124,{surface:true,bright:true});
    lettering(ctx,en?'Replace character?':'Ganti karakter?',240,95,14,IVORY,{serif:true,width:249});
    const name=this.app.character.name;
    const message=en?`This will erase ${name}’s current run.`:`Perjalanan ${name} saat ini akan terhapus.`;
    lettering(ctx,message,240,122,9,'#e0d4bf',{width:249});
    this.confirmButtons.forEach((b,i)=>{
      const label=en?(i?'Replace':'Back'):b.label;
      this.button(ctx,b,label,this.confirmIndex===i,this.confirmIndex===i);
    });
  }
}
