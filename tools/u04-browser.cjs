const {chromium}=require('playwright'),assert=require('node:assert/strict');
const stage=process.argv.includes('--before')?'before':'after';
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 for(const [width,height,mode] of [[1280,720,'desktop'],[844,390,'mobile'],[568,320,'small']]){
   const touch=mode!=='desktop';
   const page=await b.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(process.env.BASE_URL+'?shot=1&scene=game&class=pemburu&gender=female&skills=2&frames=2&seed=303&depth=3');
   await page.locator('#shot-report').waitFor({state:'attached',timeout:90000});
   await page.evaluate(async()=>{
     const {app}=await import('./src/main.js');
     const {setLanguage}=await import('./src/i18n.js');
     const {setFontScale}=await import('./src/ui.js');
     const g=app.scene;
     await app.interface.emblemImage.decode();
     Object.assign(g.char,{level:60,xp:1234567890});
     Object.assign(g.char.potions,{obat:1,bai:123});
     g.player.mana=g.player.stats.maxMana;
     g.messageT=0;
     window.drawCase=(lang,kind)=>{
       setLanguage(lang);setFontScale(kind==='large'?1.4:1);
       g.hud.activeElite=kind==='boss'?{type:'kumbookarno',def:{name:'Kumbookarno',phases:3},isBoss:true,phase:2,hp:75,maxHp:100,healsUsed:2}:null;
       g.hud.trail=.85;

       app.draw();
     };
     drawCase('id','floor');
   });
   await page.waitForTimeout(350);
   for(const [lang,kind] of [['id','floor'],['en','large'],['en','boss']]){
     await page.evaluate(([l,k])=>drawCase(l,k),[lang,kind]);
     await page.screenshot({path:'docs/u04/'+mode+'-'+kind+'-'+stage+'.png'});
   }
   if(stage==='after'){
     const summary=await page.evaluate(async touch=>{
       const {app}=await import('./src/main.js'),{ZONE_LORE}=await import('./src/data/lore.js');
       const {setLanguage}=await import('./src/i18n.js'),{setFontScale}=await import('./src/ui.js');
       const g=app.scene,canvas=document.createElement('canvas'),c=canvas.getContext('2d');
       const labels=[];
       c.fillText=function(value,x,y,max){
         if(this.fillStyle==='#080908')return;
         const m=this.measureText(value),w=Math.min(max,m.width);
         const left=x-(this.textAlign==='left'?0:this.textAlign==='right'?w:w/2);
         labels.push({value,left,right:left+w,top:y-m.actualBoundingBoxAscent,bottom:y+m.actualBoundingBoxDescent});
       };
       let cases=0;
       for(const lang of ['id','en'])for(const scale of [.85,1,1.4,1.6])for(const id in ZONE_LORE)for(const trial of [true,false]){
         setLanguage(lang);setFontScale(scale);labels.length=0;
         g.hud.drawProgress(c,{char:g.char,floor:{biome:{id}},depth:trial?3:60,trial},null);
         const [title,level,xp,key]=labels;
         if(level.value!=='Lv 60'||!xp.value.includes('1234567890')||key.value!=='XP'||
            title.left<166||title.right>314||title.top<0||title.bottom>=level.top||
            level.left<156||level.right+3>key.left||key.right+2>xp.left||
            xp.right>324||Math.max(level.bottom,xp.bottom,key.bottom)>=25)
            throw Error(JSON.stringify({id,scale,lang,labels}));
         cases++;
       }
       if(touch){
         const buttons=[...document.querySelectorAll('.touch-controls .painted-skill')];
         if(buttons.length!==5)throw Error('Expected five skills');
         for(const button of buttons){
           const b=button.getBoundingClientRect();
           if(b.width<44||b.height<44||b.right>innerWidth||b.bottom>innerHeight||
              !button.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))throw Error('Blocked '+button.dataset.action);
         }
       }else{
         for(let i=0;i<5;i++){
           const r=g.skillSlotRect(i,{});
           if(g.skillSlotAt(r.x+10,r.y+10)!==i)throw Error('Hit area '+i);
         }
       }
       return cases;
     },touch);
     console.log('Layout cases',summary);
   }
   assert.deepEqual(errors,[]); console.log(mode,stage);
   await page.close();
 }
 }finally{await b.close()}
})()
