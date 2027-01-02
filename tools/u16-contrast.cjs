const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:568,height:320},hasTouch:true,isMobile:true});
 await p.goto(process.env.BASE_URL+'?shot=1&scene=hub&class=pemburu&panel=kitab&seed=303&frames=2');
 await p.locator('#shot-report').waitFor({state:'attached'});
 await p.waitForTimeout(750);
 const result=await p.evaluate(async()=>{
  const {app}=await import('./src/main.js'),{setLanguage}=await import('./src/i18n.js');
  const {mulberry32}=await import('./src/dungeon.js');
  const g=app.scene,c=app.ctx,fill=c.fillText,report={};
  g.char.deepest=5;
  const lum=(r,g,b)=>[r,g,b].reduce((s,n,i)=>s+[.2126,.7152,.0722][i]*(n<=10?n/3294.6:((n/255+.055)/1.055)**2.4),.05);
  for(const l of ['id','en'])for(const id of ['pintujelajah','meditasi','kitab','kiai','lumbung']){
   setLanguage(l);g.openPanel(id,mulberry32(303));g.layoutPanel();g.hover=-1;
   app.draw();
   const stats=report[id]||={min:100,runs:0};
   c.fillText=function(text,x,y,w){
    const m=c.measureText(text),width=Math.min(w,m.width),tr=c.getTransform();
    const left=x-(c.textAlign==='center'?width/2:c.textAlign==='right'?width:0);
    const a=m.actualBoundingBoxAscent,d=m.actualBoundingBoxDescent;
    if(width>0&&a+d>0){
     const bg=c.getImageData(Math.floor(left*tr.a+tr.e),Math.floor((y-a)*tr.d+tr.f),Math.ceil(width*tr.a),Math.ceil((a+d)*tr.d)).data;
     const fg=lum(...c.fillStyle.slice(1).match(/../g).map(n=>parseInt(n,16)));
     for(let i=0;i<bg.length;i+=4){
      const v=lum(bg[i],bg[i+1],bg[i+2]),ratio=Math.max(v,fg)/Math.min(v,fg);
      if(ratio<stats.min){stats.min=ratio;stats.worst=text}
     }
     stats.runs++;
    }
    fill.call(c,text,x,y,w);
   };
   g.drawPanel(c);c.fillText=fill;g.closePanel();
  }
  return report;
 });
 console.log(result);
 for(const r of Object.values(result))assert.ok(r.runs>0&&r.min>=4.5);
 }finally{await b.close()}
})();
