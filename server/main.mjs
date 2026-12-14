import http from 'node:http';
import {wireSnapshot,discardWireHistory,sparseFrame,quietFrame,legacyGiantFrame} from './wire.mjs';
import {createHash,createHmac,randomBytes} from 'node:crypto';
import {existsSync,mkdirSync,openSync,closeSync,fsyncSync,readFileSync,renameSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {CLASSES} from '../src/classes.js';
import {roomWorld,createPlayer,resume,applyInput,step,snapshot,restoreRoom,packRoom,HZ,CAPACITY,ONLINE_MS,GRACE_MS} from './world.mjs';

const DEFAULT_ROOM='nusantara',PUBLIC_ROOM=/^nusantara(?:-[2-9]\d*|-1\d+)?$/,TOKEN=/^[a-f0-9]{64}$/;

function reject(status,message){throw Object.assign(new Error(message),{status});}
function roomId(raw){
  const id=raw??DEFAULT_ROOM;
  if(typeof id!=='string'||!(/^[a-z0-9][a-z0-9-]{0,23}$/).test(id))reject(400,'Invalid room');
  return id;
}
const digest=token=>createHash('sha256').update(token).digest('hex');
async function readBody(req){
  if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))reject(415,'Send application/json');
  let bytes=0;const parts=[];
  for await(const chunk of req){
    bytes+=chunk.length;if(bytes>3072)reject(413,'Request too large');parts.push(chunk);
  }
  let body;
  try{body=JSON.parse(Buffer.concat(parts).toString());}catch{reject(400,'Invalid JSON');}
  if(!body||typeof body!=='object'||Array.isArray(body))reject(400,'Expected object');
  return body;
}
function input(body){
  if(!Number.isSafeInteger(body.seq)||body.seq<0)reject(400,'Invalid sequence');
  const m={seq:body.seq};
  for(const k of ['dx','dy','aimX','aimY']){
    const v=body[k]??0;
    if(!Number.isFinite(v)||Math.abs(v)>1.001)reject(400,'Invalid direction');
    m[k]=v;
  }
  for(const k of ['dash','attack','interact']){
    if(body[k]!==undefined && typeof body[k]!=='boolean')reject(400,'Invalid action');
    m[k]=body[k]===true;
  }
  if(body.learn!=null && (!Number.isInteger(body.learn)||body.learn<0||body.learn>8))reject(400,'Invalid tree node');
  if(body.skill!=null && (!Number.isInteger(body.skill)||body.skill<0||body.skill>4))reject(400,'Invalid skill');
  if(body.potion!=null && !['obat','bai'].includes(body.potion))reject(400,'Invalid potion');
  if(body.depth!==undefined && (!Number.isSafeInteger(body.depth)||body.depth<1))reject(400,'Invalid floor');
  m.depth=body.depth;m.learn=body.learn;m.skill=body.skill;m.potion=body.potion;
  return m;
}
function wireAck(params,query=false){
  const out={};
  for(const key of ['sinceCursor','sinceDepth','sinceTick','sinceEvent']){
    const raw=query?params.get(key):params[key];
    if(raw===null || raw===undefined)continue;
    const n=query && /^\d{1,16}$/.test(raw)?Number(raw):raw;
    if(!Number.isSafeInteger(n)||n<0)reject(400,'Invalid snapshot cursor');
    out[key]=n;
  }
  return out;
}
export function createService({dataDir,now=Date.now,autoTick=true,trustProxy=false,allowPrivateRooms=false}={}){
  const rooms=new Map(),identities=new Map(),limits=new Map();
  let secret=randomBytes(32).toString('hex'),changed=false,updates=0,lastSave=now();
  const file=dataDir?join(dataDir,'world-v1.json'):null;
  if(file){
    mkdirSync(dataDir,{recursive:true,mode:0o700});
    if(existsSync(file)){
      const d=JSON.parse(readFileSync(file,'utf8'));
      if(d.version!==1||!TOKEN.test(d.secret))throw Error('Unsupported world save');
      secret=d.secret;
      for(const data of d.rooms){const r=restoreRoom(data);rooms.set(r.id,r);}
      for(const [hash,link] of d.identities)identities.set(hash,link);
    }
  }
  function save(){
    if(!file||!changed)return;
    const state=JSON.stringify({version:1,secret,rooms:[...rooms.values()].map(packRoom),identities:[...identities]});
    const temp=file+'.tmp',fd=openSync(temp,'w',0o600);
    try{writeFileSync(fd,state);fsyncSync(fd);}finally{closeSync(fd);}
    renameSync(temp,file);changed=false;lastSave=now();
  }
  function rate(key,max,window){
    const t=now();let bucket=limits.get(key);
    if(!bucket || bucket.until<=t){bucket={count:0,until:t+window};limits.set(key,bucket);}
    if(++bucket.count>max)reject(429,'Too many requests');
  }
  function cleanup(t){
    for(const [key,v] of limits)if(v.until<t)limits.delete(key);
    for(const r of rooms.values()){
      for(let i=r.players.length-1;i>=0;i--){
        const p=r.players[i];
        if(t-p.lastSeen<=GRACE_MS)continue;
        p.away=true;p.actions={};p.dx=p.dy=0;
        r.players.splice(i,1);r.fields.delete(p.id);r.parked.push(p);changed=true;
      }
      if(!r.players.length){discardWireHistory(r);r.contactIndex=null;}
    }
  }
  // At most one outstanding observation and one input waiter per hero.
  // The common room clock wakes all interested clients after a simulation step.
  const waiting=new Map();
  function quietSignature(r,t){
    if(r.players.some(p=>!p.warded&&!p.dead&&!p.away))return '';
    return r.serial+'|'+r.depth+'|'+r.players.map(p=>
      [p.id,p.lastSeq,p.dead,p.away,!p.left&&t-p.lastSeen<ONLINE_MS].join(',')).join('|');
  }
  function waitRoom(r,key,res,signature,maxMs){
    let group=waiting.get(r);
    if(!group){group=new Map();waiting.set(r,group);}
    if(group.has(key)||res.destroyed)return Promise.resolve();
    return new Promise(done=>{
      const timer=setTimeout(finish,maxMs);
      function finish(){
        clearTimeout(timer);res.off('close',finish);group.delete(key);
        if(!group.size)waiting.delete(r);
        done();
      }
      group.set(key,{signature,finish});res.once('close',finish);
    });
  }
  function notifyRoom(r,t){
    const group=waiting.get(r);if(!group)return;
    const signature=quietSignature(r,t);
    for(const waiter of group.values())if(waiter.signature!==signature)waiter.finish();
  }
  function advance(){
    const t=now();
    if(++updates%HZ===0)cleanup(t);
    for(const r of rooms.values()){
      if(!r.players.length)continue;
      const before=r.tick,oldDepth=r.depth,seal=r.kumRoom,dead=r.players.filter(p=>p.dead).length,wards=r.players.filter(p=>p.warded).length;
      step(r,t);
      notifyRoom(r,t);
      if(r.tick!==before)changed=true;
      if(seal!==r.kumRoom || r.depth!==oldDepth || r.players.filter(p=>p.dead).length>dead || r.players.filter(p=>p.warded).length!==wards)save();
    }
    if(t-lastSave>=3000)save();
  }
  function authenticate(token,requestedRoom){
    if(typeof token!=='string'||!TOKEN.test(token))reject(401,'Invalid session');
    const link=identities.get(digest(token));
    if(!link || link.room!==requestedRoom)reject(401,'Invalid session');
    const r=rooms.get(link.room),p=r?.players.find(p=>p.id===link.id) || r?.parked.find(p=>p.id===link.id);
    if(!p)reject(401,'Session expired');
    return {r,p};
  }
  function activate(r,p,t){
    const parked=r.players.includes(p) ? -1 : r.parked.indexOf(p);
    if(parked!==-1){r.parked.splice(parked,1);r.players.push(p);}
    resume(r,p,t);
  }
  function entered(r,p,token,t){
    if((p.away || t-p.lastSeen>GRACE_MS) && !p.dead && r.players.filter(q=>q!==p&&!q.dead&&t-q.lastSeen<=GRACE_MS).length>=CAPACITY)
      reject(409,'Room full');
    activate(r,p,t);p.left=false;changed=true;
    return {token,id:p.id,room:r.id,snapshot:snapshot(r,t,p)};
  }
  const server=http.createServer({maxHeaderSize:8192,requestTimeout:8000,headersTimeout:5000},async(req,res)=>{
    let legacy=false;
    function reply(status,data){
      if(legacy && status===200){
        if(data.snapshot)data={...data,snapshot:legacyGiantFrame(data.snapshot)};
        else if(data.tick!==undefined)data=legacyGiantFrame(data);
      }
      const body=JSON.stringify(data);
      res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',
        'Content-Length':Buffer.byteLength(body),
        'X-Content-Type-Options':'nosniff',...(status===429?{'Retry-After':'2'}:{})});
      res.end(body);
    }
    try{
      const url=new URL(req.url,'http://localhost'),endpoint=url.pathname;
      // Match browser fetch metadata only. Tools consuming the JSON API
      // directly and all current clients receive the native monster type.
      legacy=req.headers['x-dioblo-giant']!=='1' &&
        (req.headers['sec-fetch-site']!==undefined || req.headers['sec-fetch-dest']==='empty');
      const remote=req.socket.remoteAddress||'local';
      const ip=trustProxy && ['127.0.0.1','::1','::ffff:127.0.0.1'].includes(remote)?
        String(req.headers['x-real-ip']||remote).slice(0,64):remote;
      const t=now();
      rate('ip:'+ip,2400,10000);
      if(endpoint==='/api/multi/presence' && req.method==='GET'){
        let online=0,occupied=0;
        for(const r of rooms.values()){
          const count=r.players.filter(p=>!p.left && t-p.lastSeen<ONLINE_MS).length;
          online+=count;if(count)occupied++;
        }
        return reply(200,{online,rooms:occupied,capacity:CAPACITY,defaultRoom:DEFAULT_ROOM});
      }
      if(endpoint==='/api/multi/join' && req.method==='POST'){
        rate('join:'+ip,90,60000);
        const body=await readBody(req);let id=roomId(body.room);
        const bearer=req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
        if(body.token!==undefined && body.token!==null || bearer){
          const token=body.token??bearer;
          if(!body.room && typeof token==='string')id=identities.get(digest(token))?.room||id;
          const {r,p}=authenticate(token,id);
          return reply(200,entered(r,p,token,t));
        }
        if(body.joinKey!=null && (typeof body.joinKey!=='string'||!(/^[a-zA-Z0-9_-]{22,100}$/).test(body.joinKey)))
          reject(400,'Invalid creation key');
        const token=body.joinKey?createHmac('sha256',secret).update(id+'|'+body.joinKey).digest('hex'):randomBytes(32).toString('hex');
        if(identities.has(digest(token))){
          const {r,p}=authenticate(token,identities.get(digest(token)).room);
          return reply(200,entered(r,p,token,t));
        }
        if(typeof body.cls!=='string'||!Object.hasOwn(CLASSES,body.cls))reject(400,'Invalid class');
        if(!['male','female'].includes(body.gender??'male'))reject(400,'Invalid gender');
        if(typeof body.name!=='string'||body.name.trim().length<1||Array.from(body.name.trim()).length>28||
          /[\u0000-\u001f\u007f<>]/.test(body.name))reject(400,'Invalid hero name');
        rate('create:'+ip,20,60000);
        if(id===DEFAULT_ROOM){
          let crowded=-1;
          for(const r of rooms.values()){
            if(!PUBLIC_ROOM.test(r.id))continue;
            const count=r.players.filter(p=>!p.dead && t-p.lastSeen<=GRACE_MS).length;
            if(count<CAPACITY && count>crowded){id=r.id;crowded=count;}
          }
          if(crowded===-1){
            let suffix=1;
            while(rooms.has(id))id=DEFAULT_ROOM+'-'+(++suffix);
            if(suffix>64)reject(503,'All public rooms are full');
          }
        }else if(!rooms.has(id)){
          if(PUBLIC_ROOM.test(id) || !allowPrivateRooms)reject(404,'Room unavailable');
          if([...rooms.keys()].filter(key=>!PUBLIC_ROOM.test(key)).length>=16)reject(503,'Private rooms are full');
        }
        let r=rooms.get(id);
        if(!r){r=roomWorld(id);rooms.set(id,r);}
        if(r.players.filter(p=>!p.dead && t-p.lastSeen<=GRACE_MS).length>=CAPACITY)reject(409,'Room full');
        const p=createPlayer(r,{cls:body.cls,gender:body.gender,name:body.name.trim()},t);
        identities.set(digest(token),{room:id,id:p.id});
        const result=entered(r,p,token,t);save();
        return reply(200,result);
      }
      const reading=endpoint==='/api/multi/state'&&req.method==='GET';
      const leaving=endpoint==='/api/multi/leave'&&req.method==='POST';
      if(!reading&&!leaving&&!(endpoint==='/api/multi/input'&&req.method==='POST'))reject(404,'Unknown endpoint');
      const body=reading?null:await readBody(req),id=roomId(reading?url.searchParams.get('room'):body.room);
      const token=req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
      const {r,p}=authenticate(token,id);
      rate('peer:'+p.id,55,1000);
      if(leaving){if(!p.left){p.left=true;p.dx=p.dy=0;p.actions={};changed=true;}return reply(200,{left:true});}
      if(p.left)reject(409,'Rejoin first');
      if((p.away || t-p.lastSeen>GRACE_MS) && !p.dead && r.players.filter(q=>q!==p&&!q.dead && t-q.lastSeen<=GRACE_MS).length>=CAPACITY)reject(409,'Room full');
      if(reading){
        activate(r,p,t);
        if(url.searchParams.get('wire')!=='1')return reply(200,snapshot(r,t,p));
        const ack=wireAck(url.searchParams,true),lean=url.searchParams.get('lean')==='1';
        let frame=wireSnapshot(r,t,p,ack);
        if(autoTick && url.searchParams.get('wait')==='1' && quietFrame(frame)){
          const signature=quietSignature(r,t);
          if(signature && !r.players.some(hero=>t-hero.lastInput<75)){
            await waitRoom(r,p.id+'-read',res,signature,750);
            if(res.destroyed)return;
            frame=wireSnapshot(r,now(),p,ack);
          }
        }
        return reply(200,lean?sparseFrame(frame):frame);
      }
      const m=input(body);
      const ack=body.sync===true && body.wire===1?wireAck(body):null;
      const result=()=>{
        if(!ack)return {seq:p.lastSeq};
        const frame=wireSnapshot(r,now(),p,ack);
        return {seq:p.lastSeq,snapshot:body.lean===1?sparseFrame(frame):frame};
      };
      activate(r,p,t);
      if(m.depth!==undefined && m.depth!==r.depth){p.lastSeq=Math.max(p.lastSeq,m.seq);changed=true;return reply(200,result());}
      const ward=p.warded,build=p.sheet.mastery;
      const fresh=m.seq>p.lastSeq;
      applyInput(p,m,t);changed=true;
      if((ward && !p.warded) || build!==p.sheet.mastery)save();
      if(autoTick && fresh && ack && body.afterStep===1){
        await waitRoom(r,p.id+'-input',res,null,65);
        if(res.destroyed)return;
      }
      return reply(200,result());
    }catch(err){
      if(!err.status)console.error('Multiplayer request failed',err.message);
      if(!res.headersSent)reply(err.status||500,{error:err.status?err.message:'Server error'});
    }
  });
  server.keepAliveTimeout=5000;server.maxRequestsPerSocket=1200;
  const timer=autoTick?setInterval(advance,1000/HZ):null;
  return {server,rooms,advance,save,close:async()=>{
    clearInterval(timer);
    for(const group of waiting.values())for(const waiter of group.values())waiter.finish();
    save();
    if(server.listening)await new Promise(done=>{server.close(done);server.closeIdleConnections();});
  }};
}
if(process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const port=Number(process.env.PORT||3074),host=process.env.HOST||'127.0.0.1';
  const service=createService({dataDir:process.env.DATA_DIR||'/var/lib/dioblo-online',trustProxy:process.env.TRUST_PROXY==='1',allowPrivateRooms:process.env.ALLOW_PRIVATE_ROOMS==='1'});
  service.server.listen(port,host,()=>console.log('Dioblo multiplayer listening on '+host+' port '+port));
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{service.close().then(()=>process.exit(0));});
}
