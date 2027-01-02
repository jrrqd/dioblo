// Isolated visual contract. No game state or input bindings.
const palette={
  stone:['Andesit','#121619'],bronze:['Perunggu','#987044'],ivory:['Gading','#F3E5C9'],
  gold:['Fokus','#F1C571'],red:['Darah','#FA9280'],blue:['Roh','#89D7FF'],jade:['Peningkatan','#8BDDB6']
};
const colors={};
for(const [key,[name,value]] of Object.entries(palette)){
  colors[key]=value;
  document.documentElement.style.setProperty('--'+key,value);
  document.querySelector('#palette').insertAdjacentHTML('beforeend',
    `<div class="swatch"><i style="background:${value}"></i>${name}<code>${value}</code></div>`);
}
const texture=new Image(),atlas=new Image();
texture.src='../../assets/ui/kraton-bronze.webp';
atlas.src='../../assets/ui/kraton-controls.webp';
const groups=[
  ['Interaksi',[
    ['Normal',{}],['Disorot',{hover:true}],['Fokus',{focus:true}],
    ['Ditekan',{down:true}],['Terpilih',{active:true}]
  ]],
  ['Ketersediaan',[
    ['Siap',{note:'Siap',tone:'jade'}],['Jeda',{note:'2,4 dtk',dim:true}],
    ['Roh kurang',{note:'Kurang 6 Roh',tone:'blue',dim:true}],
    ['Terkunci',{note:'Perlu Lv 8',lock:true,dim:true}],
    ['Nonaktif',{note:'Di luar arena',dim:true}]
  ]]
];
function sample(canvas,state){
  const el=document.createElement(canvas?'canvas':'div');
  el.className=canvas?'paint':'sample';
  const ctx=canvas?el.getContext('2d'):null;
  if(ctx){
    const scale=Math.ceil(window.devicePixelRatio);
    el.width=196*scale;el.height=66*scale;ctx.scale(scale,scale);
    ctx.imageSmoothingQuality='high';
  }
  function child(tag,style,cls=''){
    const item=document.createElement(tag);
    item.className=cls;
    Object.assign(item.style,style);el.append(item);return item;
  }
  function layer(d,fill,grain=false){
    const w=196-2*d,h=66-2*d,k=14-d;
    if(ctx){
      ctx.save();ctx.translate(d,d);ctx.beginPath();
      for(const [x,y] of [[0,k],[k,0],[w-k,0],[w,k],[w,h-k],[w-k,h],[k,h],[0,h-k]])ctx.lineTo(x,y);
      ctx.closePath();ctx.clip();
      if(Array.isArray(fill)){
        const grad=ctx.createLinearGradient(0,0,0,h);
        fill.forEach((v,i)=>grad.addColorStop(i/(fill.length-1),v));ctx.fillStyle=grad;
      }else ctx.fillStyle=fill;
      ctx.fillRect(0,0,w,h);
      if(grain){ctx.globalAlpha=.46;ctx.drawImage(texture,0,0,196,196)}
      ctx.restore();
    }else{
      const background=Array.isArray(fill)?'linear-gradient('+fill.join(',')+')':fill;
      const add=(bg,opacity)=>child('i',{inset:d+'px',background:bg,opacity},'layer').style.setProperty('--cut',k+'px');
      add(background,1);
      if(grain)add('url('+texture.src+') 0 0/196px',.46);
    }
  }
  const {down,active,focus,hover,dim,note,lock,tone,title='Tebasan',tile=4}=state;
  const offset=down?2:0;
  if(focus){layer(0,colors.gold);layer(2,'#07090c')}
  layer(5,down?'#583e27':active||hover?['#fff2c9',colors.gold,'#ae793c',colors.gold]:['#dcb67b',colors.bronze,'#674527','#bb905c']);
  layer(7,'#080907');
  layer(8,down?['#040507','#514332']:active?['#a77739','#432813']:['#705435','#362b23']);
  layer(9,down?['#070a0c',colors.stone]:active||hover?['#785128','#392310']:['#333b3f',colors.stone],true);
  const y=12+offset;
  if(ctx){
    ctx.globalAlpha=dim ? .44 : 1;
    ctx.drawImage(atlas,tile%4*256,256,256,256,14,y,42,42);ctx.globalAlpha=1;
  }else child('i',{left:'14px',top:y+'px',width:'42px',height:'42px',opacity:dim ? .44 : 1,
    background:'url('+atlas.src+') '+(-42*(tile%4))+'px -42px/168px 84px'});
  function text(value,top,color,small=false){
    if(ctx){
      ctx.fillStyle=color;ctx.font=small?'600 12px system-ui':'bold 18px Georgia';
      ctx.textBaseline='middle';ctx.fillText(value,64,top+offset+(small?8:11)+1);
    }else child(small?'span':'b',{left:'64px',top:(top+offset)+'px',color}).textContent=value;
  }
  text(title,note?14:22,active?colors.gold:dim?'#d2c5b1':colors.ivory);
  if(note)text(note,36,colors[tone]||colors.ivory,true);
  if(active){
    if(ctx){ctx.save();ctx.translate(171,33);ctx.rotate(Math.PI/4);ctx.fillStyle=colors.gold;ctx.fillRect(-4.5,-4.5,9,9);ctx.restore()}
    else child('i',{left:'166.5px',top:'28.5px'},'mark');
  }
  if(lock){
    if(ctx){
      ctx.fillStyle=ctx.strokeStyle=colors.ivory;ctx.lineWidth=2;ctx.fillRect(165,32,12,10);
      ctx.beginPath();ctx.arc(171,30,4,Math.PI,2*Math.PI);ctx.lineTo(175,33);ctx.lineTo(167,33);ctx.lineTo(167,30);ctx.stroke();
    }else child('i',{left:'165px',top:'32px'},'lock');
  }
  el.setAttribute('role','img');el.setAttribute('aria-label',[title,note].filter(Boolean).join(' '));
  return el;
}
Promise.all([texture.decode(),atlas.decode()]).then(()=>{
  for(const [heading,states] of groups){
    const group=document.createElement('section');
    group.innerHTML='<h2>'+heading+'</h2><div class="set"><div class="head">Status</div><div class="head">Canvas</div><div class="head">HTML / CSS</div></div>';
    document.querySelector('#groups').append(group);
    for(const [label,state] of states){
      const row=document.createElement('div');row.className='row';
      row.innerHTML='<div class="name">'+label+'</div>';
      row.append(sample(true,state),sample(false,state));group.lastChild.append(row);
    }
  }
  for(const state of [{title:'Darah',tile:6,note:'1 tersisa',tone:'red'},{title:'Roh',tile:7,note:'12 tersisa',tone:'blue'},{title:'Darah',tile:6,note:'0 · Habis',dim:true}]){
    const pair=document.createElement('div');
    pair.className='pair';pair.append(sample(true,state),sample(false,state));
    document.querySelector('#potions').append(pair);
  }
  document.body.dataset.ready='true';
});
