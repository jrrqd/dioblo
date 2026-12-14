// Full snapshots stay available to older clients. New clients acknowledge an
// immutable frame and receive only changes relative to that exact frame.
import {snapshot,ONLINE_MS} from './world.mjs';
import {KUM} from '../src/kumbookarno.js';

// Old tabs know Buto Ijo's sprite and circular warning. Their next page
// load restores the true silhouette and roll lane. Keep the network IDs,
// authoritative simulation and shared history untouched.
export function legacyGiantFrame(frame){
  const copy={...frame};
  if(frame.enemies?.some(e=>e.type===KUM))
    copy.enemies=frame.enemies.map(e=>e.type===KUM ? {...e,type:'buto_ijo'} : e);
  if(frame.events?.some(e=>e.kind==='giantTell'))
    copy.events=frame.events.map(e=>e.kind==='giantTell' ? {...e,kind:'windup'} : e);
  return copy;
}

const worlds=new WeakMap();
const HISTORY=24;
let cursor=Date.now()*1024;

function quantize(v){return Math.round(v*1000)/1000;}
function capture(r,now){
  const frame=snapshot(r,now);
  frame.events=frame.events.slice();
  for(const p of frame.players)p.potions={...p.potions};
  for(const rows of [frame.players,frame.enemies])for(const row of rows){
    row.x=quantize(row.x);row.y=quantize(row.y);
    row.faceX=quantize(row.faceX);row.faceY=quantize(row.faceY);
  }
  frame.cursor=++cursor;
  const indices={};
  for(const list of ['players','enemies','loot'])indices[list]=new Map(frame[list].map(row=>[row.id,row]));
  return {frame,indices,patches:new Map()};
}
function sameValue(a,b){
  if(a===b)return true;
  return a!==null && typeof a==='object' && JSON.stringify(a)===JSON.stringify(b);
}
function difference(prior,current){
  const f=current.frame;
  const out={room:f.room,depth:f.depth,seed:f.seed,tick:f.tick,cursor:f.cursor,
    baseTick:prior.frame.tick,baseCursor:prior.frame.cursor,delta:true,stairs:f.stairs};
  // Fractures only accumulate within a floor. Every patch that crosses
  // a break carries the complete short list, even after packet loss.
  if(f.broken.length!==prior.frame.broken.length)out.broken=f.broken;
  for(const [list,removed] of [['players','removedPlayers'],['enemies','removedEnemies'],['loot','removedLoot']]){
    const changed=out[list]=[],missing=out[removed]=[];
    const before=prior.indices[list],after=current.indices[list];
    if(prior===current)continue;
    for(const [id,row] of after){
      const old=before.get(id);
      if(!old){changed.push(row);continue;}
      let patch;
      for(const key of Object.keys(row)){
        if(sameValue(row[key],old[key]))continue;
        (patch||={id})[key]=row[key];
      }
      if(patch)changed.push(patch);
    }
    for(const id of before.keys())if(!after.has(id))missing.push(id);
  }
  return out;
}
export function discardWireHistory(room){worlds.delete(room);}

export function wireSnapshot(r,now,viewer,ack={}){
  let history=worlds.get(r);
  if(!history){history={frames:new Map()};worlds.set(r,history);}
  // Membership and presence can change between simulation ticks. Ordinary
  // input ACKs are sent immediately in the POST envelope. Their public copy
  // is sampled with the simulation frame.
  let roster='';
  for(const p of r.players)roster+=p.id+(p.warded?'w':'a')+(p.dead?'d':'l')+
    (p.away?'f':'n')+(!p.left && now-p.lastSeen<ONLINE_MS?'1':'0')+'|';
  if(!history.current || history.current.frame.tick!==r.tick || history.roster!==roster){
    const record=capture(r,now);
    history.roster=roster;history.current=record;history.frames.set(record.frame.cursor,record);
    if(history.frames.size>HISTORY)history.frames.delete(history.frames.keys().next().value);
  }
  const current=history.current,prior=history.frames.get(ack.sinceCursor);
  let result=current.frame;
  // A spectator outside the public corpse list still receives its own final
  // character sheet. This rare individualized frame has no shared cursor.
  if(viewer && !current.indices.players.has(viewer.id))result=snapshot(r,now,viewer);
  else if(prior && prior.frame.depth===r.depth && ack.sinceDepth===r.depth && ack.sinceTick===prior.frame.tick){
    result=current.patches.get(ack.sinceCursor);
    if(!result){
      result=difference(prior,current);
      // Normal polling shares one baseline among many peers. Keep a bounded
      // cache when a slow client recovers several ticks behind the group.
      if(current.patches.size>=4)current.patches.delete(current.patches.keys().next().value);
      current.patches.set(ack.sinceCursor,result);
    }
  }
  const events=ack.sinceEvent===undefined?current.frame.events:
    current.frame.events.filter(e=>e.id>ack.sinceEvent);
  return {...result,events};
}

// Opt-in sparse representation. An immutable baseline already contains
// room identity and stairs, and absent change lists mean no changes.
export function sparseFrame(frame){
  if(!frame.delta)return frame;
  const out={delta:true,depth:frame.depth,seed:frame.seed,tick:frame.tick,cursor:frame.cursor,
    baseTick:frame.baseTick,baseCursor:frame.baseCursor};
  for(const key of ['players','enemies','loot','removedPlayers','removedEnemies','removedLoot','events','broken']){
    if(frame[key]?.length)out[key]=frame[key];
  }
  return out;
}

export function quietFrame(frame){
  return frame.delta && !['players','enemies','loot','removedPlayers','removedEnemies','removedLoot','events','broken']
    .some(key=>frame[key]?.length);
}
