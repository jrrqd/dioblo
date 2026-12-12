import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {heroPoses} from '../src/hero-frames.js';
import {advanceHeroPose,heroFrame,heroDirection,heroStage,warmHero,warmHeroTravel} from '../src/hero-motion.js';
import {Camera} from '../src/iso.js';

const classes=['satria','dukun','pemburu','pesilat'];
const genders=['male','female'],actions=['travel','battle','evade','cast'];
const requests=[],pending=new Map();
let delay=null;
globalThis.Image=class {
  set src(url) {
    const asset=new URL(url);
    assert.match(asset.pathname,/\/heroes-cinematic\//);
    const name=asset.pathname.split('/').at(-1).split('.')[0];
    requests.push(name);
    this.name=name;
    queueMicrotask(()=>this.onload());
  }
  decode() {
    if(this.name!==delay)return Promise.resolve();
    return new Promise((resolve,reject)=>pending.set(this.name,{resolve,reject}));
  }
};

function dimensions(bytes) {
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
  const type=bytes.toString('ascii',12,16);
  if(type==='VP8X'){
    assert.ok(bytes[20]&16,'atlas needs alpha');
    return [1+bytes.readUIntLE(24,3),1+bytes.readUIntLE(27,3)];
  }
  assert.equal(type,'VP8L');
  assert.equal(bytes[20],0x2f);
  const packed=bytes.readUInt32LE(21);
  assert.ok(packed&(1<<28),'lossless atlas needs alpha');
  return [1+(packed&0x3fff),1+((packed>>>14)&0x3fff)];
}

let poses=0;
const expected=[];
for(const cls of classes)for(const gender of genders)for(const action of actions)
  expected.push(action+'-'+cls+(gender==='female'?'-female':''));
assert.deepEqual(Object.keys(heroPoses).sort(),expected.sort());
for(const [file,boxes] of Object.entries(heroPoses)) {
  const bytes=readFileSync(new URL('../assets/painted/heroes-cinematic/'+file+'.webp',import.meta.url));
  const [w,h]=dimensions(bytes);
  assert.equal(boxes.length,25,file);
  for(const [x,y,width,height,pivot] of boxes) {
    assert.ok(width>0&&height>0&&x>=0&&y>=0&&x+width<=w&&y+height<=h,file);
    assert.ok(pivot>0&&pivot<width,file);
    poses++;
  }
}
assert.equal(poses,800);
const female={char:{gender:'female'},animT:0};
const east={x:1,y:0};
// Hold back one appearance's cast page and exercise a real failed load. While
// waiting, preserve the ready travel page and its directional idle pose.
delay='cast-satria-female';
assert.equal(await warmHeroTravel('satria','female'),true);
const loading=warmHero('satria','female');
const idle=heroFrame('satria','idle',0,east,female);
const fallback=heroFrame('satria','cast',0,east,female);
assert.equal(fallback.key,idle.key);
assert.equal(fallback.sheet,idle.sheet);
await Promise.resolve();
assert.ok(pending.has(delay),'image reached the decode step');
pending.get(delay).reject(new Error('decode failed'));
assert.deepEqual(await loading,[true,true,true,false]);
for(let i=0;i<20;i++)heroFrame('satria','cast',i,east,female);
assert.equal(requests.filter(s=>s===delay).length,1);
delay=null;
assert.deepEqual(await warmHero('satria','female'),[true,true,true,true]);

for(const id of classes)for(const gender of genders){
  const suffix=id+(gender==='female'?'-female':'');
  assert.deepEqual(await warmHero(id,gender),[true,true,true,true]);
  const before=requests.length;
  for(let n=0;n<8;n++){
    const angle=n*Math.PI*.25;
    const dx=Math.sin(angle),dy=Math.cos(angle)*2;
    const face={x:(dx+dy)/2,y:(dy-dx)/2};
    const {row,mirror}=heroDirection(face);
    assert.equal(row,n>4?8-n:n);
    assert.equal(mirror,n>4);
    const idle=heroFrame(id,'idle',0,face,{char:{gender}});
    for(const guardTime of [0,.12,1.35])for(const poseTime of [0,.5,1,2]){
      const rest=heroFrame(id,'idle',0,face,{char:{gender},guardTime,poseTime});
      assert.equal(rest.key,idle.key);
      assert.equal(rest.dw,idle.dw);
      assert.equal(rest.dh,idle.dh);
      assert.equal(rest.pivot,1);
    }
    for(const state of ['idle','walk']){
      for(let stride=0;stride<4;stride++){
        const pose=heroFrame(id,state,0,face,{char:{gender},stride,animT:0});
        assert.ok(Math.abs(pose.dh-32)<1e-6,pose.key+' standing height');
      }
    }
    // Compare anatomy at a common foot pivot. Do not stretch a
    // crouching fighter to the height of an upright travel frame.
    for(const state of ['attack','cast','dash','hurt']){
      const f=heroFrame(id,state,0,face,{char:{gender},poseSteady:true});
      const [, ,w,h]=heroPoses[state==='attack'?'battle-'+suffix:
        state==='cast'?'cast-'+suffix:'evade-'+suffix][f.index];
      assert.ok(Math.abs(f.dw/w-f.dh/h)<1e-6,'aspect ratio '+f.key);
      assert.equal(f.pivot,1);
      const ratio=f.dh/idle.dh;
      if(state==='attack' && id==='pesilat')assert.ok(ratio>.75 && ratio<.85,f.key);
      else if(state==='dash')assert.ok(ratio>.55 && ratio<.90,f.key);
      else assert.ok(ratio>.75 && ratio<1.01,f.key);
    }
    for(let tick=0;tick<=18;tick++){
      const f=heroFrame(id,'attack',3,{x:0,y:1},{animT:tick,swingFace:face,char:{gender}});
      assert.equal(f.key,'battle-'+suffix+':'+(row*5+(tick<3?0:tick<7?1:tick<11?2:tick<15?3:4)));
      assert.equal(f.mirror,mirror);
      assert.ok(Number.isFinite(f.dw+f.dh+f.pivotX));
    }
    for(const [col,age,released] of [[0,0,false],[1,.15,false],[2,0,true],[3,.10,true],[4,.19,true]]){
      const actor={char:{gender},heroCast:{age,lead:.30,released,face}};
      const f=heroFrame(id,'walk',0,{x:-face.x,y:-face.y},actor);
      assert.equal(f.key,'cast-'+suffix+':'+(row*5+col));
      assert.equal(f.mirror,mirror);
    }
    for(let step=0;step<4;step++)
      assert.equal(heroFrame(id,'walk',3,face,{stride:step,char:{gender}}).index,row*5+step+1);
    assert.equal(heroFrame(id,'hurt',0,face,{char:{gender}}).key,'evade-'+suffix+':'+(row*5+3));
    assert.equal(heroFrame(id,'dead',0,face,{char:{gender}}).motion,false);
  }
  assert.deepEqual(await warmHero(id,gender),[true,true,true,true]);
  assert.equal(requests.length,before,'active appearance evicted during playback');
}
assert.equal(heroStage('dead',1),null);
const turning={faceX:1,faceY:1,anim:'idle'};
advanceHeroPose(turning,1/60);
turning.faceX=turning.faceY=-1;
const octants=new Set([turning.poseOctant]);
for(let i=0;i<8;i++){
  advanceHeroPose(turning,1/60);
  octants.add(turning.poseOctant);
}
assert.deepEqual([...octants],[0,1,2,3,4]);
turning.faceX=turning.faceY=1;
advanceHeroPose(turning,1/60,true);
assert.equal(turning.poseOctant,0);
turning.networkPose={state:'attack',tick:0,duration:19,x:1,y:0};
const columns=new Set();
while(turning.networkPose){
  columns.add(heroStage('idle',0,turning)[1]);
  advanceHeroPose(turning,1/60);
}
assert.deepEqual([...columns],[0,1,2,3,4]);
assert.deepEqual(heroStage('idle',0,turning),['travel',0]);
advanceHeroPose(turning,1.5);
assert.deepEqual(heroStage('idle',0,turning),['travel',0]);
const peerLoads=requests.length;
for(let i=0;i<6;i++){
  for(const id of classes)for(const gender of genders)heroFrame(id,'idle',0,east,{remoteHero:true,char:{gender}});
  await Promise.resolve();
}
assert.equal(requests.length-peerLoads,8,'party sheets must not evict each other');
assert.ok(heroFrame('pesilat','cast',0,east,female).key.startsWith('cast-'),'peer party evicted local actions');
const cam=new Camera();
cam.x=45;cam.y=28;cam.shakeX=1;cam.shakeY=2;
for(const [zoom,scale] of [[1.65,1],[1,1.48]]){
  cam.zoom=zoom;cam.canvasScale=scale;
  const pt=cam.project(42,32);
  const r=cam.unproject(240+(pt.x-240)*scale,135+(pt.y-135)*scale);
  assert.ok(Math.hypot(42-r.tx,32-r.ty)<1e-6);
}
console.log(poses+' cinematic poses, eight directions, cast phases, travel fallback, cache reuse, action timing and camera round trips passed.');
