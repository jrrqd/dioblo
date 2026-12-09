import {publicPresence} from './online/presence.js';

// The public count only observes the realm. Opening the page never joins a room.
const status=document.getElementById('realm-count');
let pending=false;
async function refresh(){
  if(document.hidden || pending)return;
  pending=true;
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),6000);
  try{
    const {online}=await publicPresence(controller.signal);
    status.textContent=online+' '+(online===1?'player':'players')+' online';
  }catch{
    status.textContent='Online player count unavailable';
  }finally{
    clearTimeout(timer);pending=false;
  }
}
refresh();
setInterval(refresh,15000);
document.addEventListener('visibilitychange',refresh);
