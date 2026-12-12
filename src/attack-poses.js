// Bake the directional limb passes once per decoded sheet. Coordinates are
// relative to the foot pivot, in an 80-unit standing pose. The left three
// octants use the renderer's normal mirror pass.
const size=120,foot=102;
const angles=[Math.PI/2,Math.PI/4,0,-Math.PI/4,-Math.PI/2];

function line(ctx,x,y,u,v,width,color){
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
}

function arrow(ctx,length){
  line(ctx,-6,0,length,0,2.4,'#372715');
  line(ctx,-6,0,length,0,1.1,'#f3dd96');
  ctx.fillStyle='#defe91';
  ctx.beginPath();ctx.moveTo(length+3,0);ctx.lineTo(length-5,-2.1);
  ctx.lineTo(length-3,0);ctx.lineTo(length-5,2.1);ctx.fill();
}

function hunter(ctx,draw,row,col,female){
  if(row===2){
    draw();
    if(female && col===2){
      ctx.save();ctx.translate(10,-59);arrow(ctx,34);ctx.restore();
    }
    return;
  }
  // Extract the painted bow and bracer from the draw pose before turning
  // them. The release painting includes a horizontal arrow baked into it.
  const up=row>=3,vertical=row===0||row===4;
  const angle=angles[row];
  const shoulder=up?-56:-57;
  const reach=col===1?0:col===2?2:1;
  function arm(){
    ctx.save();
    ctx.translate(vertical?1:6,shoulder);
    ctx.rotate(angle*(col===3?.78:1));
    ctx.scale(vertical?(up?1:.78):.98,1);
    ctx.translate(reach,0);
    ctx.save();
    ctx.beginPath();ctx.moveTo(-2,-4);ctx.lineTo(7,-5);ctx.lineTo(7,-27);
    ctx.lineTo(31,-27);ctx.lineTo(31,27);ctx.lineTo(7,27);ctx.lineTo(7,5);
    ctx.lineTo(-2,4);ctx.closePath();ctx.clip();
    ctx.translate(-9,-shoulder);
    draw(1,2);
    ctx.restore();
    if(col!==3)arrow(ctx,col===2?34:24);
    ctx.restore();
  }
  if(up)arm();
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-60,-102);ctx.lineTo(5,-102);ctx.lineTo(5,-79);ctx.lineTo(10,-74);ctx.lineTo(10,-46);
  ctx.lineTo(16,-35);ctx.lineTo(60,-32);ctx.lineTo(60,18);ctx.lineTo(-60,18);
  ctx.closePath();ctx.clip();draw(col===2?1:col);
  ctx.restore();
  if(!up)arm();
}

function strike(ctx,draw,row,blade){
  const vertical=row===0||row===4;
  const up=row>=3;
  const side=blade && row<=1?-1:1;
  const shoulder=blade?-60:-58;
  const joint=blade?7:9;
  const angle=angles[row];
  function arm(){
    ctx.save();
    ctx.translate(vertical?0:joint,shoulder);
    ctx.rotate(angle);
    ctx.scale(vertical?.77:1,1);
    ctx.beginPath();ctx.rect(-3,-9,48,17);ctx.clip();
    ctx.translate(-joint,-shoulder);
    draw(2,2);
    ctx.restore();
  }
  if(up)arm();
  ctx.save();
  ctx.scale(side,1);
  ctx.beginPath();ctx.moveTo(-60,-102);ctx.lineTo(joint+3,-102);
  ctx.lineTo(joint+3,-73);ctx.lineTo(joint+3,-50);
  ctx.lineTo(36,-47);ctx.lineTo(36,18);ctx.lineTo(-60,18);ctx.closePath();ctx.clip();
  ctx.scale(side,1);draw();ctx.restore();
  if(!up)arm();
}

function spell(ctx,draw,row,col,female){
  const up=row>=3;
  if(!up)draw();
  ctx.save();
  // Start the trail beside the lifted hand. Keep the upward arc
  // inside the cell even at the end of the follow-through.
  ctx.translate(row===0?(female?16:-16):row===4?0:12,row===4?-61:-69);
  ctx.rotate(angles[row]);
  const distance=col===1?10:col===2?25:32;
  const glow=ctx.createRadialGradient(distance,0,0,distance,0,10);
  glow.addColorStop(0,'#fff5d4');glow.addColorStop(.28,'#f7d4aadc');glow.addColorStop(1,'#d090f000');
  ctx.globalAlpha=col===3?.45:1;
  ctx.fillStyle=glow;ctx.fillRect(distance-10,-10,20,20);
  for(const sign of [-1,1]){
    ctx.strokeStyle='#ead3a9bd';ctx.lineWidth=1.2;ctx.beginPath();
    ctx.moveTo(distance-17,sign*3);ctx.quadraticCurveTo(distance-7,sign*6,distance,0);ctx.stroke();
  }
  ctx.restore();
  if(up)draw();
}

// Keep the full 120-unit vertical projection and the original foot anchor.
// Pack horizontal art bounds instead of spending a square per pose. At the
// same pixel budget this lets the standing figure approach native resolution.
// Reserve the arm pass even where a weapon extends beyond the source box.
function layout(key,boxes,reference,budget){
  const frames=[];
  let widest=0,tallest=0;
  for(let row=0;row<5;row++){
    let span=0;
    for(let col=0;col<5;col++){
      const i=row*5+col,scale=reference[i]/80;
      const [,,width,,hip]=boxes[i];
      let left=hip,right=width-hip;
      if(key.startsWith('cast-') && col>=1 && col<=3){
        left=Math.max(left,27*scale);
        right=Math.max(right,(row===0 || row===4?27:55)*scale);
      }else if(key.startsWith('battle-pemburu')){
        if(row!==2 && col>=1 && col<=3){
          left=Math.max(left,32*scale);
          right=Math.max(right,52*scale);
        }else if(row===2 && col===2)right=Math.max(right,48*scale);
      }else if(row!==2 && col===2){
        left=Math.max(left,12*scale);
        right=Math.max(right,(row===0 || row===4?12:49)*scale);
      }
      span+=left+right;
      tallest=Math.max(tallest,size*scale);
      frames.push({left,right,scale});
    }
    widest=Math.max(widest,span);
  }
  // Two pixels per side for rounding and a bilinear sampling gutter.
  const ratio=Math.min(1,Math.sqrt(budget/((widest+20)*(tallest+2)*5)));
  const rowHeight=Math.floor((tallest+2)*ratio);
  const shrink=Math.min(1,(rowHeight-2)/tallest,(Math.floor(budget/(rowHeight*5))-20)/widest);
  let width=0,x=0;
  for(let i=0;i<frames.length;i++){
    if(i%5===0)x=0;
    const frame=frames[i],s=frame.scale*shrink;
    const anchor=1+Math.ceil(frame.left*shrink);
    const sw=anchor+1+Math.ceil(frame.right*shrink);
    const y=Math.floor(i/5)*rowHeight+Math.ceil(foot*s);
    // Integer origin keeps unrotated body pixels aligned in the atlas.
    frames[i]={x:x+anchor,y,s,sourceX:x,sourceY:y-foot*s,sw,sh:size*s,
      pivotX:anchor/sw,aspect:sw/(size*s)};
    x+=sw;width=Math.max(width,x);
  }
  return {frames,width,height:rowHeight*5};
}

export function attackSheet(img,key,boxes,reference,remote){
  const casting=key.startsWith('cast-dukun');
  if((!casting && !key.startsWith('battle-')) || key.startsWith('battle-dukun') ||
     typeof document==='undefined' || !img.naturalWidth)return null;
  const canvas=document.createElement('canvas');
  const {frames,width,height}=layout(key,boxes,reference,(remote?400:1080)**2);
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');
  if(!ctx)return null;
  ctx.imageSmoothingQuality='high';
  for(let row=0;row<5;row++)for(let col=0;col<5;col++){
    const {x,y,s,sourceX,sourceY,sw,sh}=frames[row*5+col];
    ctx.save();
    ctx.beginPath();ctx.rect(sourceX,sourceY,sw,sh);ctx.clip();
    ctx.setTransform(s,0,0,s,x,y);
    const draw=(column=col,direction=row)=>{
      const index=direction*5+column;
      const scale=80/reference[index];
      const [x,y,w,h,hip]=boxes[index];
      ctx.drawImage(img,x,y,w,h,-hip*scale,-h*scale,w*scale,h*scale);
    };
    if(casting && col>=1 && col<=3)spell(ctx,draw,row,col,key.endsWith('-female'));
    else if(key.startsWith('battle-pemburu') && col>=1 && col<=3)hunter(ctx,draw,row,col,key.endsWith('-female'));
    else if(col===2 && row!==2)strike(ctx,draw,row,key.startsWith('battle-satria'));
    else draw();
    ctx.restore();
  }
  return {canvas,frames,pivot:foot/size,extent:size*32/80};
}
