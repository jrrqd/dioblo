import { getFontScale } from './ui.js';

const layouts={
  keyboard:{x:59,y:214,w:80,h:16},
  touch:{x:9,y:181,w:81,h:17},
};

export function rhythmBounds(touch) {return touch?layouts.touch:layouts.keyboard;}
export function rhythmValue(p) {return p.silatFinishT>0?4:p.combo||0;}
export function rhythmText(value,en) {
  if(value===4)return en?'Four beats landed. Spirit restored.':'Empat ketukan mengenai lawan. Roh pulih.';
  if(value===3)return en?'Three of four. Finisher ready.':'Tiga dari empat. Ketukan pamungkas siap.';
  return en?value+' of 4 beats':value+' dari 4 ketukan';
}

// The fourth socket has a double rim. Both its shape and the word change
// when the finisher is ready. No flashing, tilting or motion to track.
export function drawRhythm(ctx,p,touch,en) {
  const {x,y,w,h}=rhythmBounds(touch);
  const value=rhythmValue(p),cy=y+h*.5;
  const ready=value===3,complete=value===4,accent=value>=3?'#ffd181':'#92e6d2';
  ctx.save();
  ctx.beginPath();ctx.moveTo(x+3,y);ctx.lineTo(x+w-4,y);ctx.lineTo(x+w,y+4);
  ctx.lineTo(x+w,y+h-3);ctx.lineTo(x+w-3,y+h);ctx.lineTo(x+3,y+h);
  ctx.lineTo(x,y+h-3);ctx.lineTo(x,y+3);ctx.closePath();
  ctx.fillStyle='#0a1618';ctx.fill();ctx.lineWidth=.9;ctx.strokeStyle=value>=3?'#d8ae70':'#5d847b';ctx.stroke();
  ctx.fillStyle=value>=3?'#8a6d48':'#655340';ctx.fillRect(x+5,y+1,w-10,.7);
  ctx.fillStyle='#35463e';ctx.fillRect(x+5,y+h-1.6,w-10,.6);
  ctx.fillStyle=value>=3?'#ffe3a8':'#d8c599';ctx.fillRect(x+2,cy-2.2,.9,4.4);
  ctx.fillStyle=value>=3?'#caa065':'#577b73';ctx.fillRect(x+w-3,cy-1.8,.8,3.6);
  ctx.font='600 '+(7.3*Math.min(1.35,getFontScale()))+'px system-ui,sans-serif';
  ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle=accent;
  const word=complete?'4 / 4':ready?(en?'FINISH':'AKHIR'):(en?'BEAT ':'KETUK ')+value;
  ctx.fillText(word,x+5,cy+.3,35);
  for(let i=0;i<4;i++) {
    const cx=x+w-35+i*9,r=i===3?4.2:2.9;
    ctx.beginPath();ctx.moveTo(cx,cy-r);ctx.lineTo(cx+r,cy);
    ctx.lineTo(cx,cy+r);ctx.lineTo(cx-r,cy);ctx.closePath();
    ctx.strokeStyle=i===3&&ready?'#ffe596':'#92aba8';
    if(i<value){
      ctx.fillStyle=accent;ctx.fill();
      ctx.fillStyle='#fff6df';ctx.fillRect(cx-.65,cy-1.6,.9,1.5);
    }else{
      ctx.lineWidth=.82;ctx.stroke();
    }
    if(i===3 && value>=3){
      ctx.strokeStyle=complete?'#433720':'#ffe596';
      ctx.lineWidth=.85;ctx.strokeRect(cx-1.35,cy-1.35,2.7,2.7);
    }
  }
  ctx.restore();
}
