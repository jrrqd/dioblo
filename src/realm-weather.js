// Coordinates scroll at two depths with the camera. No particle allocation or
// simulation state is needed on a save/load, pause or floor transition.
const effects=[
  ['#c4acff','#94dcff',-3,3],      // grave lights
  ['#e3fa8e','#a2cc62',6,5],       // leaves and fireflies
  ['#ff8130','#ffda75',-18,9],     // cinders
  ['#ffd8ae','#ffaba5',9,11],      // frangipani
  ['#95edff','#b6fce0',-8,16],     // sea spray
  ['#e7bcff','#b8a2ff',-4,-8],     // eclipse dust
];
const mod=(n,m)=>((n%m)+m)%m;
export function weather(ctx,index,cam,time,settings) {
  if(index<0 || settings.lowQuality || settings.reducedMotion)return;
  const [a,b,dy,dx]=effects[index];
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  for(let i=0;i<36;i++){
    const phase=i*7.19+time*(.63+i%5*.19), depth=.48+(i%3)*.28;
    const x=mod(i*123.7+Math.sin(phase)*6+depth*(time*dx-(cam.x-cam.y)*9),500)-10;
    const y=mod(i*71.9+depth*(time*dy-(cam.x+cam.y)*5)+Math.cos(phase)*3,290)-10;
    const light=(.5+.5*Math.sin(phase))*depth;
    ctx.fillStyle=i%2?a:b;
    if(index===0 || (index===1 && i%2)){
      ctx.globalAlpha=.078*light;
      ctx.beginPath();ctx.arc(x,y,2.4*depth,0,Math.PI*2);ctx.fill();
    }
    ctx.globalAlpha=.75*light;
    ctx.beginPath();ctx.ellipse(x,y,(index===3?1.55:.75)*depth,.42*depth,phase,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}
