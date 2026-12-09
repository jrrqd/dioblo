// Online identity is independent from the campaign save and Cakra ledger.
const key='dioblo.online.hero.v1';
const classes=['satria','pemburu','dukun','pesilat'];
let memory=null;
function clean(value) {
  if(!value||!classes.includes(value.cls)||typeof value.name!=='string')return null;
  const name=value.name.trim().slice(0,14);
  if(!name)return null;
  return {name,cls:value.cls,gender:value.gender==='female'?'female':'male',
    room:typeof value.room==='string'?value.room:'nusantara',
    token:typeof value.token==='string'?value.token:''};
}
export function readOnlineProfile() {
  try {
    if(globalThis.localStorage){
      const raw=globalThis.localStorage.getItem(key);
      if(raw)memory=clean(JSON.parse(raw));
    }
  }catch{}
  return memory?{...memory}:null;
}
export function saveOnlineProfile(profile) {
  memory=clean(profile);
  try{if(memory)globalThis.localStorage?.setItem(key,JSON.stringify(memory));}catch{}
  return memory?{...memory}:null;
}
export function forgetOnlineSession(token) {
  const current=readOnlineProfile();
  if(current && current.token===token)saveOnlineProfile({...current,token:''});
}
