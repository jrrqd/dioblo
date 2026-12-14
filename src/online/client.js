// Sessions belong to multiplayer only. The transport never touches campaign storage.
const base=new URL('./api/multi/',new URL('../../',import.meta.url));
const pendingJoins=new Map();
const pendingLeaves=new Map();

async function request(route,{token,body,query,signal,keepalive}={}) {
  const url=new URL(route,base);
  if(query)url.search=new URLSearchParams(query);
  // Shared rooms may still contain an older tab after a client update.
  const headers={Accept:'application/json','X-Dioblo-Giant':'1'};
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

// Rooms rarely change the identity of every monster or drop in one tick.
// Keep unchanged row objects and allocate only rows which the server changed.
function mergeRows(previous,updates=[],removed=[]) {
  if(!updates.length&&!removed.length)return previous;
  const patches=new Map(updates.map(row=>[row.id,row]));
  const gone=new Set(removed),rows=[];
  for(const row of previous){
    if(gone.has(row.id))continue;
    const patch=patches.get(row.id);
    rows.push(patch?{...row,...patch}:row);
    patches.delete(row.id);
  }
  rows.push(...patches.values());
  return rows;
}

export function mergeOnlineFrame(previous,frame){
  if(!frame.delta)return frame;
  if(!previous || frame.baseCursor!==previous.cursor || frame.baseTick!==previous.tick ||
     frame.depth!==previous.depth || frame.seed!==previous.seed)return null;
  return {...previous,room:frame.room??previous.room,depth:frame.depth,seed:frame.seed,tick:frame.tick,
    cursor:frame.cursor,broken:frame.broken??previous.broken,stairs:frame.stairs??previous.stairs,events:frame.events||[],
    players:mergeRows(previous.players,frame.players,frame.removedPlayers),
    enemies:mergeRows(previous.enemies,frame.enemies,frame.removedEnemies),
    loot:mergeRows(previous.loot,frame.loot,frame.removedLoot)};
}

export class OnlineConnection {
  constructor(session,onSnapshot,onStatus) {
    this.session=session;this.onSnapshot=onSnapshot;this.onStatus=onStatus;
    this.seq=session.snapshot.players.find(p=>p.id===session.id)?.lastSeq??-1;
    this.motion={depth:session.snapshot.depth,dx:0,dy:0,aimX:1,aimY:0,attack:false};
    this.queue=[];this.stopped=false;this.controller=new AbortController();
    this.frame=session.snapshot;this.lastEvent=this.frame.events?.at(-1)?.id||0;
    this.lastFrameAt=performance.now();this.combined=false;this.forceFull=false;
    this.sentAimX=1;this.sentAimY=0;this.lastAimAt=-Infinity;
    this.poll();this.send();
  }
  setMotion(motion) {
    const old=this.motion;
    this.motion=motion;
    if(Math.hypot(old.dx-motion.dx,old.dy-motion.dy)>.28 ||
       old.attack!==motion.attack || old.depth!==motion.depth)this.wakeSender();
    else this.scheduleAim();
  }
  scheduleAim() {
    const m=this.motion;
    if(this.stopped||this.sending||this.aimTimer||m.dx||m.dy||m.attack)return;
    // Compare to the submitted direction so many tiny stick movements
    // eventually broadcast. Active movement already carries current aim.
    if(Math.hypot(m.aimX-this.sentAimX,m.aimY-this.sentAimY)<.035)return;
    this.aimTimer=setTimeout(()=>{
      this.aimTimer=null;
      if(!this.sending && Math.hypot(this.motion.aimX-this.sentAimX,this.motion.aimY-this.sentAimY)>=.035)this.wakeSender();
    },Math.max(0,160-(performance.now()-this.lastAimAt)));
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
  requestFrame() {
    const current=this.frame,query={wire:1,lean:1,sinceEvent:this.lastEvent};
    if(!this.forceFull && Number.isSafeInteger(current.cursor)){
      query.sinceTick=current.tick;query.sinceDepth=current.depth;query.sinceCursor=current.cursor;
    }
    return query;
  }
  acceptFrame(frame,baseline) {
    if(this.stopped || !frame)return;
    const current=this.frame;
    if(Number.isSafeInteger(frame.cursor) && Number.isSafeInteger(current.cursor)){
      if(frame.cursor<current.cursor)return;
    }else if(frame.tick<current.tick)return;
    const state=mergeOnlineFrame(baseline,frame);
    if(!state){this.forceFull=true;return;}
    // Concurrent input and watchdog responses may contain overlapping events.
    // Preserve the recent window consumed by the scene and its effects.
    const fresh=(state.events||[]).filter(e=>e.id>this.lastEvent);
    const history=current.events||[];
    state.events=fresh.length?history.concat(fresh).slice(-100):history;
    this.lastEvent=state.events.at(-1)?.id||this.lastEvent;
    this.frame=state;this.forceFull=false;this.lastFrameAt=performance.now();
    const own=state.players.find(p=>p.id===this.session.id);
    if(own && Number.isInteger(own.lastSeq)){
      this.seq=Math.max(this.seq,own.lastSeq);
      this.acknowledge(own.lastSeq,true);
    }
    this.onSnapshot(state);this.onStatus('connected');
  }
  async poll() {
    const start=performance.now();
    const active=this.sending||this.motion.dx||this.motion.dy||this.motion.attack||this.queue.length;
    // Moving and fighting receive state with the input response. Poll
    // independently if its acknowledgement stalls, or while the hero is idle.
    if(this.combined && active && !this.forceFull && start-this.lastFrameAt<185){
      this.pollTimer=setTimeout(()=>this.poll(),70);return;
    }
    let delay=110;
    try{
      const baseline=this.frame;
      const frame=await request('state',{token:this.session.token,
        query:{room:this.session.room,wait:active?0:1,...this.requestFrame()},
        signal:AbortSignal.any([this.controller.signal,AbortSignal.timeout(9000)])});
      this.acceptFrame(frame,baseline);
    }catch(error){this.status(error);delay=700;}
    if(!this.stopped)this.pollTimer=setTimeout(()=>this.poll(),Math.max(20,delay-(performance.now()-start)));
  }
  async send() {
    if(this.stopped||this.sending)return;
    this.sending=true;
    const attempt=this.sendAbort=new AbortController();
    const start=performance.now();
    let delay=105,failed=false,body;
    try {
      if(!this.inflight){
        const action=this.queue[0];this.inflightAction=action;
        this.inflight={...this.motion,...action,room:this.session.room,seq:++this.seq};
      }
      body=this.inflight;
      this.sentAimX=body.aimX;this.sentAimY=body.aimY;this.lastAimAt=start;
      const baseline=this.frame;
      const result=await request('input',{body:{...body,sync:true,afterStep:this.inflightAction?1:0,...this.requestFrame()},token:this.session.token,
        signal:AbortSignal.any([attempt.signal,this.controller.signal,AbortSignal.timeout(7000)])});
      this.acknowledge(body.seq);
      if(result.snapshot && !this.stopped){
        this.combined=true;this.acceptFrame(result.snapshot,baseline);
      }
    }catch(error){
      failed=true;
      if(attempt.signal.aborted){delay=0;}
      else {
        if(!this.inflightAction)this.inflight=null;
        this.status(error);delay=180;
      }
    }finally{
      this.sending=false;this.sendAbort=null;
    }
    const m=this.motion;
    const mustStop=body && (body.dx!==m.dx || body.dy!==m.dy || Boolean(body.attack)!==Boolean(m.attack));
    if(!this.stopped && (failed||this.queue.length||m.dx||m.dy||m.attack||mustStop)){
      const wait=delay===0||this.queue.length&&!failed?0:Math.max(15,delay-(performance.now()-start));
      this.sendTimer=setTimeout(()=>this.send(),wait);
    }else this.scheduleAim();
  }

  stop(){
    this.stopped=true;clearTimeout(this.pollTimer);clearTimeout(this.sendTimer);clearTimeout(this.aimTimer);
    this.controller.abort();this.queue.length=0;
  }
  close(){
    this.stop();
    return leaveOnline(this.session);
  }
}
