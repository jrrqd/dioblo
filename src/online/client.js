// Sessions belong to multiplayer only. The transport never touches campaign storage.
const base=new URL('./api/multi/',new URL('../../',import.meta.url));
const pendingJoins=new Map();
const pendingLeaves=new Map();

async function request(route,{token,body,query,signal,keepalive}={}) {
  const url=new URL(route,base);
  if(query)url.search=new URLSearchParams(query);
  const headers={Accept:'application/json'};
  if(token)headers.Authorization='Bearer '+token;
  if(body)headers['Content-Type']='application/json';
  const response=await fetch(url,{method:body?'POST':'GET',headers,
    body:body?JSON.stringify(body):undefined,cache:'no-store',signal,keepalive});
  let result;
  try{result=await response.json();}catch{result={};}
  if(!response.ok) {
    const error=new Error(result.message||result.error||('HTTP '+response.status));
    error.status=response.status;error.code=result.error||result.code;throw error;
  }
  return result;
}

export async function joinOnline(profile) {
  const {name,cls,gender,room,token}=profile;
  if(token && pendingLeaves.has(token))await pendingLeaves.get(token);
  const key=JSON.stringify([name,cls,gender,room,token]);
  const joinKey=profile.joinKey||pendingJoins.get(key)||crypto.randomUUID();
  pendingJoins.set(key,joinKey);
  const response=await request('join',{body:{name,cls,gender,room,token:token||undefined,joinKey},signal:AbortSignal.timeout(12000)});
  if(!response.token || !response.id || !response.snapshot)throw new Error('Invalid multiplayer join response');
  pendingJoins.delete(key);
  return response;
}

export function leaveOnline(session){
  if(pendingLeaves.has(session.token))return pendingLeaves.get(session.token);
  const done=request('leave',{body:{room:session.room},token:session.token,keepalive:true,
    signal:AbortSignal.timeout(3500)}).catch(()=>{}).finally(()=>pendingLeaves.delete(session.token));
  pendingLeaves.set(session.token,done);
  return done;
}

export class OnlineConnection {
  constructor(session,onSnapshot,onStatus) {
    this.session=session;this.onSnapshot=onSnapshot;this.onStatus=onStatus;
    this.seq=session.snapshot.players.find(p=>p.id===session.id)?.lastSeq||0;
    this.motion={depth:session.snapshot.depth,dx:0,dy:0,aimX:1,aimY:0,attack:false};
    this.queue=[];this.stopped=false;this.controller=new AbortController();
    this.poll();this.send();
  }
  command(action){
    if(!this.stopped && this.queue.length<12)this.queue.push({...action,depth:this.motion.depth});
  }
  status(error) {
    if(this.stopped)return;
    if(error.status===401 || error.status===403 || error.status===404 || error.status===410) {
      this.stop();this.onStatus('expired',error);return;
    }
    this.onStatus('retry',error);
  }
  async poll() {
    let delay=100;
    try{
      const snapshot=await request('state',{token:this.session.token,query:{room:this.session.room},
        signal:AbortSignal.any([this.controller.signal,AbortSignal.timeout(5000)])});
      if(!this.stopped){this.onSnapshot(snapshot);this.onStatus('connected');}
    }catch(error){this.status(error);delay=700;}
    if(!this.stopped)this.pollTimer=setTimeout(()=>this.poll(),delay);
  }
  async send() {
    let delay=95;
    try {
      const action=this.queue[0];
      if(!this.inflight){
        this.inflightAction=action;
        this.inflight={...this.motion,...action,room:this.session.room,seq:++this.seq};
      }
      const body=this.inflight;
      await request('input',{body,token:this.session.token,
        signal:AbortSignal.any([this.controller.signal,AbortSignal.timeout(3800)])});
      if(this.inflightAction && this.queue[0]===this.inflightAction)this.queue.shift();
      this.inflight=null;this.inflightAction=false;
    }catch(error){this.status(error);delay=500;}
    if(!this.stopped)this.sendTimer=setTimeout(()=>this.send(),delay);
  }
  stop(){
    this.stopped=true;clearTimeout(this.pollTimer);clearTimeout(this.sendTimer);
    this.controller.abort();this.queue.length=0;
  }
  close(){
    this.stop();
    return leaveOnline(this.session);
  }
}
