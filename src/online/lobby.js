import {CLASSES} from '../classes.js';
import {getLanguage} from '../i18n.js';
import {GATE,backdrop,torchlight} from '../scenes/menu-art.js';
import {portraitSource} from '../hero-portraits.js';
import {readOnlineProfile,saveOnlineProfile,forgetOnlineSession} from './profile.js';
import {publicPresence} from './presence.js';

const words={
  id:{title:'Gerbang Nusantara',public:'Dunia publik (beta)',choose:'Pilih pahlawan',join:'Masuk dunia',resume:'Lanjutkan bersama',
    change:'Ubah pahlawan',back:'Kembali',checking:'Memeriksa jumlah pemain…',offline:'Jumlah pemain belum tersedia',
    count:n=>n+' pemain online',busy:'Memasuki dunia…',failed:'Gerbang belum terhubung. Coba lagi.',
    full:'Dunia sedang penuh. Coba lagi sebentar.',expired:'Sesi sebelumnya telah berakhir. Masuk untuk memulai lagi.',
    beta:'Mode multipemain daring masih dalam pengembangan.',
    rule:'Kematian bersifat permanen. Setelah keluar, pahlawanmu masih dapat diserang selama 30 detik.',
    prompt:'Pilih kelas dan nama pahlawanmu untuk bermain bersama.',badName:'Nama tidak valid. Ubah nama pahlawan lalu coba lagi.'},
  en:{title:'Nusantara Gate',public:'Public world (beta)',choose:'Choose hero',join:'Enter world',resume:'Resume online',
    change:'Change hero',back:'Back',checking:'Checking player count…',offline:'Player count unavailable',
    count:n=>n+' '+(n===1?'player':'players')+' online',busy:'Entering world…',failed:'Could not reach the gate. Try again.',
    full:'The world is full. Try again shortly.',expired:'Your previous session has ended. Enter to start again.',
    beta:'Online multiplayer is still in development.',
    rule:'Death is permanent. Your hero can still be attacked for 30 seconds after leaving.',
    prompt:'Choose a class and name for your online hero.',badName:'Invalid name. Change your hero name and try again.'},
};
function node(tag,className,text) {
  const el=document.createElement(tag);el.className=className;
  if(text)el.textContent=text;
  return el;
}
export class OnlineLobby {
  constructor(app,{profile}={}) {
    this.app=app;
    this.text=words[getLanguage()]||words.id;
    this.profile=profile||readOnlineProfile();
    this.time=0;
    this.abort=new AbortController();
    const root=this.root=node('section','online-lobby');
    root.setAttribute('aria-labelledby','gate-heading');
    const body=node('div','online-lobby-body');
    const portrait=this.portrait=node('div','online-lobby-portrait');
    portrait.setAttribute('aria-hidden','true');
    const crest=node('img','online-lobby-crest');
    crest.alt='';crest.src=new URL('../../assets/ui/kayon-crest.webp',import.meta.url).href;
    portrait.appendChild(crest);
    const content=node('div','online-lobby-content');
    const heading=node('h1','',this.text.title);heading.id='gate-heading';
    const eyebrow=node('p','online-lobby-world',this.text.public);
    this.count=node('p','online-lobby-count',this.text.checking);
    this.count.setAttribute('role','status');
    this.hero=node('p','online-lobby-hero');
    this.message=node('p','online-lobby-message');
    this.message.setAttribute('role','status');
    this.actions=node('div','online-lobby-actions');
    this.primary=this.button(()=>this.primaryAction(),true);
    this.change=this.button(()=>this.choose());
    this.back=this.button(()=>this.backToTitle());
    this.change.textContent=this.text.change;this.back.textContent=this.text.back;
    content.append(eyebrow,heading,this.count,this.hero,node('p','online-lobby-rule',this.text.beta),node('p','online-lobby-rule',this.text.rule),this.message,this.actions);
    body.append(portrait,content);root.append(body);
    document.body.appendChild(root);
    this.renderProfile();
    this.primary.focus({preventScroll:true});
    root.addEventListener('keydown',e=>{
      e.stopPropagation();
      if(e.key==='Escape'){e.preventDefault();this.backToTitle();return;}
      if(e.key==='Tab'||e.key.startsWith('Arrow')){
        e.preventDefault();this.focusStep(e.shiftKey||e.key==='ArrowUp'||e.key==='ArrowLeft'?-1:1);
      }
    });
    root.addEventListener('keyup',e=>e.stopPropagation());
    this.refresh();
    this.timer=setInterval(()=>{if(!document.hidden)this.refresh();},15000);
  }
  button(action,primary=false) {
    const b=node('button',primary?'online-primary':'');b.type='button';
    b.addEventListener('click',()=>{this.app.audio.play('click');action();});
    this.actions.appendChild(b);return b;
  }
  renderProfile(){
    const p=this.profile;
    this.primary.textContent=p?(p.token?this.text.resume:this.text.join):this.text.choose;
    this.change.hidden=!p||!!p.token;
    this.hero.textContent=p?p.name+' · '+CLASSES[p.cls].name:this.text.prompt;
    if(p){
      const {file,col}=portraitSource(p.cls,p.gender);
      this.portrait.style.backgroundImage='url("'+new URL('../../assets/painted/'+file+'.webp',import.meta.url).href+'")';
      this.portrait.style.backgroundPosition=(col?'right':'left')+' center';
      this.portrait.firstChild.hidden=true;
    }
  }
  async refresh() {
    if(this.refreshing||this.disposed)return;
    this.refreshing=true;
    try{
      const data=await publicPresence(this.abort.signal);
      if(!this.disposed)this.count.textContent=this.text.count(data.online);
    }catch{if(!this.disposed)this.count.textContent=this.text.offline;}
    finally{this.refreshing=false;}
  }
  choose() {
    if(!this.joining && !this.profile?.token)this.app.goNow('classSelect',{online:true,profile:this.profile});
  }
  backToTitle() {this.app.goNow('title');}
  async primaryAction(){
    if(this.joining)return;
    if(!this.profile){this.choose();return;}
    this.joining=true;this.primary.disabled=this.change.disabled=true;
    this.message.textContent=this.text.busy;
    const profile={...this.profile};
    try {
      const [{joinOnline,leaveOnline},{OnlineGame}]=await Promise.all([import('./client.js'),import('./game.js')]);
      if(this.disposed)return;
      const session=await joinOnline({...profile,token:profile.token||undefined});
      if(this.disposed){await leaveOnline(session);return;}
      saveOnlineProfile({...profile,token:session.token,room:session.room});
      this.app.startOnline(session,OnlineGame);
    }catch(err){
      if(this.disposed)return;
      const expired=profile.token&&(err.status===401||err.status===403||err.status===404||err.status===410);
      if(expired){
        forgetOnlineSession(profile.token);
        this.profile={...profile,token:''};
        this.renderProfile();
      }
      this.message.textContent=expired?this.text.expired:err.status===409?this.text.full:
        err.status===400 && /name/i.test(err.message)?this.text.badName:this.text.failed;
    }finally{
      if(!this.disposed){this.joining=false;this.primary.disabled=this.change.disabled=false;}
    }
  }
  focusStep(delta){
    const buttons=[this.primary,this.change,this.back].filter(b=>!b.hidden&&!b.disabled);
    const i=buttons.indexOf(document.activeElement);
    buttons[(Math.max(i,0)+delta+buttons.length)%buttons.length].focus({preventScroll:true});
  }
  update(input){
    this.time+=1/60;
    if(input.pressed('menu'))this.backToTitle();
    else if(input.pressed('left')||input.pressed('up'))this.focusStep(-1);
    else if(input.pressed('right')||input.pressed('down'))this.focusStep(1);
    else if(input.pressed('confirm')){
      const focus=document.activeElement;
      if(this.actions.contains(focus))focus.click();
    }
  }
  draw(ctx){
    backdrop(ctx,GATE,.35);
    for(const x of [62,418])torchlight(ctx,x,174,this.time,this.app.data.settings.reducedMotion);
  }
  dispose(){
    this.disposed=true;clearInterval(this.timer);this.abort.abort();
    this.root.remove();
  }
}
