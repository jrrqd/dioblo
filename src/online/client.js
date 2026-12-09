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
    body:body?JSON.stringify(body):undefined,cache:'no-store',priority:'high',signal,keepalive});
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
    this.seq=session.snapshot.players.find(p=>p.id===session.id)?.lastSeq??-1;
    this.motion={depth:session.snapshot.depth,dx:0,dy:0,aimX:1,aimY:0,attack:false};
    this.queue=[];this.stopped=false;this.controller=new AbortController();
    this.poll();this.send();
  }
  setMotion(motion) {
    const old=this.motion;
    this.motion=motion;
    if(Math.hypot(old.dx-motion.dx,old.dy-motion.dy)>.28 ||
       old.attack!==motion.attack || old.depth!==motion.depth)this.wakeSender();
  }
  wakeSender() {
    if(this.stopped)return;
    if(this.sending) {
      // A timed-out idle/steering packet can be superseded. Reliable
      // actions keep their original sequence number until acknowledged.
      if(!this.inflightAction && this.sendAbort && !this.sendAbort.signal.aborted){
        this.inflight=null;this.sendAbort.abort();
      }
    }else{
      clearTimeout(this.sendTimer);
      this.sendTimer=setTimeout(()=>this.send(),0);
    }
  }
  acknowledge(seq,fromSnapshot=false) {
    if(!this.inflight || seq<this.inflight.seq)return;
    if(this.inflightAction && this.queue[0]===this.inflightAction)this.queue.shift();
    this.inflight=null;this.inflightAction=null;
    if(fromSnapshot && this.sending)this.sendAbort?.abort();
  }
  command(action){
    if(!this.stopped && this.queue.length<12){
      const {aimX,aimY,depth}=this.motion;
      this.queue.push({...action,aimX,aimY,depth});this.wakeSender();
    }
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
        signal:AbortSignal.any([this.controller.signal,AbortSignal.timeout(9000)])});
      if(!this.stopped){
        const own=snapshot.players.find(p=>p.id===this.session.id);
        if(own && Number.isInteger(own.lastSeq))this.acknowledge(own.lastSeq,true);
        this.onSnapshot(snapshot);this.onStatus('connected');
      }
    }catch(error){this.status(error);delay=700;}
    if(!this.stopped)this.pollTimer=setTimeout(()=>this.poll(),delay);
  }
  async send() {
    if(this.stopped||this.sending)return;
    this.sending=true;
    const attempt=this.sendAbort=new AbortController();
    let delay=95;
    try {
      if(!this.inflight){
        const action=this.queue[0];this.inflightAction=action;
        this.inflight={...this.motion,...action,room:this.session.room,seq:++this.seq};
      }
      const body=this.inflight;
      await request('input',{body,token:this.session.token,
        signal:AbortSignal.any([attempt.signal,this.controller.signal,AbortSignal.timeout(7000)])});
      this.acknowledge(body.seq);
    }catch(error){
      if(attempt.signal.aborted){delay=0;}
      else {
        if(!this.inflightAction)this.inflight=null;
        this.status(error);delay=180;
      }
    }finally{
      this.sending=false;this.sendAbort=null;
    }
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
