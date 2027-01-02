import assert from 'node:assert/strict';
import {CLASSES} from '../src/classes.js';
import {skillStatus,skillBadge,skillDetail} from '../src/skill-status.js';
import {trialStage} from '../src/trial-skills.js';

assert.deepEqual([1,2,4,5].map(trialStage),[1,2,2,3]);
for(const [cls,c] of Object.entries(CLASSES)){
  assert.equal(c.skills.length,5);
  for(const [index,id] of c.skills.entries()){
    const char={cls,skills:{},level:1};
    const player={mana:0,skillCost:d=>d.mana,skillCds:{[id]:3.3},skillDurations:{[id]:6}};
    const g={char,player},out={};
    const check=(state,amount)=>{
      const status=skillStatus(g,index,out);
      assert.equal(status.state,state,cls+' '+id);
      assert.equal(status.amount,amount);
      for(const en of [true,false]){
        assert.ok(skillDetail(status,en));
        assert.equal(!!skillBadge(status,en),state!=='ready');
      }
    };
    if(cls==='pesilat'&&index)check('level',[1,4,9,14,20][index]);
    else check('book',0);
    char.level=60;
    check('book',0);
    g.trial={};
    check(['book','stage','stage','kills','kills'][index],[0,2,3,5,10][index]);
    g.trial=null;
    g.own={skills:{[index]:{mana:13,unlockAt:7}}};
    check('level',7);
    char.skills[id]=1;
    check('cooldown',4);
    assert.ok(Math.abs(out.remaining-.55)<1e-6);
    assert.equal(skillBadge(out,false),'4 dtk');
    player.skillCds[id]=0;
    player.mana=8.9;
    check('spirit',5);
    assert.equal(skillBadge(out,true),'−5 Spirit');
    player.mana=13;
    check('ready',0);
    g.own=null;
    player.skillCost=()=>14;
    check('spirit',1);
    player.mana=14;
    check('ready',0);
  }
}
console.log('Skill HUD passed for all classes and slots');
