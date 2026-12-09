// Confirm the actual scene only paints the nearby nameplate and advances each painted idle.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.BASE_URL||'http://127.0.0.1:8931/';
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    for(const gpu of [true,false]){
      const page=await browser.newPage();
      if(!gpu)await page.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:get.call(this,type,...args);};
      });
      await page.goto(new URL('?shot=1&scene=hub&frames=1',base).href);
      await page.locator('#shot-report').waitFor({state:'attached',timeout:90000});
      const result=await page.evaluate(async()=>{
        const {app}=await import('./src/main.js');
        const {loadLobbyIdles,paintedFrame}=await import('./src/painted.js');
        const sheet=await loadLobbyIdles();
        const hub=app.scene,stations=hub.hub.stations;
        const paint=hub.drawStationLabel.bind(hub);
        const labels=[];
        hub.drawStationLabel=(ctx,p,s)=>{labels.push(s.id);paint(ctx,p,s);};
        hub.px=12.5;hub.py=12.5;
        Object.assign(app.input.mouse,hub.cam.project(stations[0].x,stations[0].y),{inside:true});
        hub.draw(app.ctx);
        const far=labels.splice(0);
        for(const s of stations){hub.px=s.x+.7;hub.py=s.y;hub.draw(app.ctx);}
        const nearby=labels.splice(0);
        hub.t=.1;hub.draw(app.ctx);
        const pose=s=>paintedFrame(s.art,'idle',s.frame,false,null,null,s);
        const poses=stations.map(pose);
        hub.t=1.5;hub.draw(app.ctx);
        const moving=stations.every((s,i)=>pose(s).sheet===sheet && (pose(s).sourceX!==poses[i].sourceX || pose(s).sourceY!==poses[i].sourceY));
        app.data.settings.reducedMotion=true;hub.draw(app.ctx);
        const cells=new Set(stations.map(s=>{
          const p=pose(s),canvas=document.createElement('canvas');canvas.width=canvas.height=48;
          canvas.getContext('2d').drawImage(p.sheet,p.sourceX,p.sourceY,p.sw,p.sh,0,0,48,48);
          return canvas.toDataURL();
        }));
        const actress=stations[4], widths=[];
        for(const depth of [-10,0,10]){
          hub.cam.x=actress.x-depth;hub.cam.y=actress.y;hub.draw(app.ctx);
          widths.push(pose(actress).dw);
        }
        const depthScaled=widths[0]<widths[1] && widths[1]<widths[2];
        const reactions=[];
        for(const s of stations){
          app.data.settings.reducedMotion=false;
          const sample=(offset,ticks)=>{
            hub.px=s.x+offset;hub.py=s.y;
            for(let tick=0;tick<ticks;tick++)hub.updateGreetings(1/60);
            hub.draw(app.ctx);
            const p=pose(s);
            return p.sheet===sheet?'idle':p.sourceX/p.sw;
          };
          sample(4,60);
          const left=sample(-1,45),hold=sample(-1,45),right=sample(1,60);
          const edge=sample(2,30),depart=sample(3,5),reset=sample(3,45);
          app.data.settings.reducedMotion=true;
          const quiet=sample(1,1),quietExit=sample(3,1);
          reactions.push(left===0 && hold===0 && right===10 && edge===10 &&
            depart>5 && depart<10 && reset==='idle' && quiet===10 && quietExit==='idle');
        }
        return {reacted:reactions.every(Boolean),far,nearby,moving,depthScaled,unique:cells.size,still:stations.every(s=>s.frame===0),gpu:hub.rendererName==='WebGL'};
      });
      assert.deepEqual(result,{reacted:true,far:[],nearby:['kiai','lumbung','kitab','pintujelajah','gema','meditasi'],moving:true,depthScaled:true,unique:6,still:true,gpu});
      await page.close();
    }
    console.log('All six proximity labels and painted idles passed on WebGL and Canvas, including reduced motion.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
