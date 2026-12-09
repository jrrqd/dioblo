// Measured opaque bounds in the original painted sheets, in pixels.
export const frames = [
  [[66, 9, 209, 340], [398, 14, 258, 336], [788, 7, 216, 343], [1112, 21, 314, 327]],
  [[16, 390, 319, 262], [380, 397, 339, 246], [809, 387, 176, 264], [1087, 407, 356, 220]],
  [[59, 684, 218, 385], [379, 684, 296, 382], [794, 684, 198, 391], [1040, 713, 399, 354]],
  [[42, 9, 270, 304], [378, 24, 313, 277], [761, 9, 257, 303], [1062, 16, 355, 290]],
  [[62, 331, 222, 349], [377, 337, 314, 324], [771, 328, 238, 349], [1064, 335, 356, 333]],
  [[55, 690, 248, 378], [352, 698, 340, 340], [753, 691, 250, 361], [1039, 698, 398, 358]],
  [[63, 7, 199, 325], [404, 7, 250, 321], [785, 7, 211, 321], [1088, 26, 349, 306]],
  [[41, 348, 248, 355], [354, 349, 338, 349], [756, 348, 251, 356], [1056, 369, 389, 331]],
  [[17, 740, 254, 321], [338, 743, 320, 311], [759, 731, 227, 326], [1029, 769, 416, 289]],
  [[31, 12, 278, 301], [377, 15, 305, 293], [751, 15, 239, 293], [1047, 8, 394, 312]],
  [[19, 331, 235, 319], [358, 333, 285, 311], [744, 329, 237, 320], [1040, 348, 401, 304]],
  [[14, 662, 257, 401], [377, 665, 281, 393], [719, 666, 268, 398], [1032, 676, 411, 393]],
  [[9, 5, 300, 301], [365, 8, 208, 296], [632, 9, 304, 294], [948, 7, 293, 291]],
  [[8, 321, 303, 298], [315, 315, 318, 297], [668, 313, 234, 307], [942, 327, 306, 281]],
  [[11, 629, 293, 301], [333, 631, 275, 291], [655, 640, 247, 285], [1009, 634, 190, 289]],
  [[8, 943, 301, 303], [358, 939, 230, 311], [682, 942, 199, 301], [990, 940, 218, 309]],
];

export const cast = [
  ['kuntilanak','babi_ngepet','hantu_jeruk_purut'],
  ['banaspati','kuyang','palasik'],
  ['leak','rangda','orang_bati'],
  ['ahool','cindaku','buto_ijo'],
];
const heights = [32,19,33,21,24,23,32,39,28,24,31,40];
const flying = new Set([0,3,4,5,8,9]);
export function spiritFrame(a,sheet,id,state,frame,flip,face,size) {
  const index=a.spirit, row=frames[index];
  const sx=face?face.x-face.y:flip?-1:1;
  const back=face && face.x+face.y < -.45;
  const striking=state==='attack'||state==='cast';
  const col=striking?(size && frame<2?0:3):back?2:state==='walk' && frame%4<2?1:0;
  const [sourceX,sourceY,sw,sh]=row[col];
  const scale=size ? size/Math.max(...row.flatMap(r=>r.slice(2))) : heights[index]/row[0][3];
  const hovering=flying.has(index) && state!=='dead';
  const bob=hovering?(-3+Math.sin(frame*Math.PI/4)*1.35):state==='walk'?-Math.abs(Math.sin(frame*Math.PI/2))*.85:0;
  return {sheet,sourceX,sourceY,sw,sh,dw:sw*scale,dh:sh*scale,mirror:sx<0,pivot:.99,pivotX:.5,bob,key:'spirit:'+id+':'+col+':'+scale};
}
export const realms=['makam_jeruk_purut','hutan_larangan','kawah_bara','pura_senja'];
