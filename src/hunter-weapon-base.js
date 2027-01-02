// Masks are paths in the original 1024px Pemburu sheets. Clip before the
// armor pass, hand restoration, pivot expansion and left-facing mirror.
// The paths follow the outside of the hand, not the whole side of the pose.
import {rimbaBow} from './rimba.js';
import {heroPoses} from './hero-frames.js';

export function replacesBow(ch){
  const id=ch?.equipped?.weapon?.base;
  return ch?.cls==='pemburu' && (id==='sumpit'||id==='gada'||rimbaBow(ch.equipped?.weapon));
}

// Wrist x/y in the original battle painting. The bow-only atlas rotates
// a second arm over the painting, so its grip coordinates don't apply here.
const wrists=[
 [[103,122,360,62,548,63,756,136,928,132],
  [128,327,355,266,556,268,762,337,939,337],
  [148,505,349,464,541,467,759,532,950,532],
  [146,682,349,660,537,664,754,714,943,716],
  [144,873,348,864,544,865,749,931,934,935]],
 [[136,123,355,58,557,60,766,83,940,126],
  [141,326,353,261,555,263,760,295,940,330],
  [138,520,357,462,556,466,752,501,944,535],
  [140,716,360,663,557,666,760,700,939,716],
  [77,924,359,868,556,870,763,914,955,944]]
];

export function attackGrip(s,ch,p){
  const hand=wrists[Number(ch.gender==='female')][s.row];
  const scale=p.dh/.4/p.sh;
  s.x=(hand[2*s.col]-p.sourceX-p.pivotX*p.sw)*scale;
  s.y=(hand[2*s.col+1]-p.sourceY-p.sh)*scale;
}

// Travel: contour points at shoulder, wrist, glove and lower cloak.
const travel=[
 [[156,111],[363,110],[559,112],[756,110],[961,109]],
 [[151,315],[354,312],[550,311],[748,311],[957,313]],
 [[139,513],[331,514],[540,504],[738,511],[946,512]],
 [[131,717],[345,715],[549,713],[747,710],[941,720]],
 null
];
const travelF=[
 [[149,114],[350,115],[550,116],[751,116],[950,116]],
 [[146,319],[345,319],[544,320],[745,320],[947,320]],
 [[140,520],[337,518],[538,520],[740,519],[937,520]],
 [[139,713],[347,715],[545,713],[749,710],[940,716]],
 [[83,931],[283,926],[480,930],[679,934],[877,929]]
];
const cast=[
 [[148,94],[362,84],[560,84],[768,91],[970,98]],
 [[151,298],[358,291],[555,291],[765,295],[960,303]],
 [[138,495],[355,491],[550,493],[764,502],[955,510]],
 [[136,697],[349,689],[545,691],[757,705],[952,717]],
 [[63,893],[263,891],[460,892],[666,894],[868,903]]
];
const castF=[
 [[145,127],[351,129],[552,128],[754,128],[959,129]],
 [[145,327],[345,329],[544,329],[747,329],[954,331]],
 [[134,530],[338,529],[538,536],[742,535],[945,536]],
 [[133,726],[338,724],[541,719],[745,715],[946,730]],
 [[78,939],[279,924],[484,933],[683,936],[883,940]]
];
// Dash and hurt artwork is deliberately asymmetric. Each contour starts
// and ends in transparent space and runs around the visible fingers.
const evade=[
 [[159,86,168,119,175,143,165,151,158,143,147,185],[357,64,369,91,374,135,365,144,354,125,343,171],[551,76,581,118,592,135,579,142,561,125,566,163],[754,61,756,93,782,102,775,115,754,108,761,141]],
 [[149,293,165,335,162,349,148,349,138,340,136,380],[356,272,374,312,378,332,365,340,352,318,347,362],[553,276,583,320,586,339,574,342,563,337,563,369],[745,249,752,289,779,310,769,319,748,306,755,342]],
 [[149,496,146,530,165,546,158,555,145,552,137,566],[357,471,388,478,387,496,348,510,342,540],[553,476,552,509,578,529,569,540,553,536,545,554],[769,453,765,479,745,510,754,543]],
 [[159,698,155,746,168,760,164,769,149,774,169,793],[369,687,385,677,382,699,350,709,339,742],[556,685,549,717,571,735,569,745,559,746,584,776],[790,680,774,683,755,709,780,745]],
 [[158,906,157,950,172,968,166,977,178,989,180,1004],[369,883,367,906,335,922,339,948],[556,878,556,919,577,933,575,947,553,945,581,972],[793,894,769,914,761,935,780,956]]
];
const evadeF=[
 [[150,74,167,123,165,135,155,135,151,164],[355,54,374,83,365,94,355,91,361,130],[561,74,587,104,580,115,564,111,577,143],[767,62,779,94,793,103,785,113,772,108,788,145]],
 [[149,286,164,330,160,340,151,338,145,379],[365,279,379,299,372,307,361,300,359,344],[553,267,575,302,573,316,563,314,591,356],[757,270,787,304,782,316,762,305,779,349]],
 [[145,495,141,532,154,541,149,551,142,551,142,587],[377,474,376,493,386,501,379,513,365,510,386,542],[534,478,537,499,561,505,558,517,545,515,574,542],[765,466,765,489,753,510,785,550]],
 [[151,694,142,724,154,739,148,747,135,745,147,781],[398,654,394,703,371,732],[539,690,538,705,550,710,543,718,564,731,574,745,568,766],[790,687,774,710,792,753]],
 [null,null,null,null]
];

// Trace the silhouette toward the outside edge of a single cell.
function edge(g,points,side=1){
  g.beginPath();
  g.moveTo(points[0]+side*150,points[1]);
  for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
  g.lineTo(points.at(-2)+side*150,points.at(-1));g.closePath();g.fill();
}

// Where a painted shaft crosses opaque cloth, borrow a strip of the
// adjacent fabric, keeping the original alpha and silhouette.
function mend(g,source,points,dx,dy,width){
  g.save();g.globalCompositeOperation='source-atop';
  g.beginPath();
  for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]-width/2);
  for(let i=points.length-2;i>=0;i-=2)g.lineTo(points[i],points[i+1]+width/2);
  g.closePath();g.clip();
  g.fillStyle='#493929';g.fillRect(0,0,1024,1024);
  g.drawImage(source,dx,dy,1024,1024);
  g.restore();
}
function battleMask(g,s,female,img){
  const {row,col}=s,hand=wrists[Number(female)][row];
  const x=hand[col*2],y=hand[col*2+1];
  if(col===1||col===2){
    // Taper around the extended forearm, leaving the underlying cloak.
    const tip=x-[37,42,40,40,38][row];
    if(row<2)edge(g,[tip-6,y-70,tip-5,y-40,tip+6,y-25]);
    const waist=x-((female?[[20,20],[24,25],[28,30],[30,29],[30,30]]:
      [[19,18],[22,22],[27,27],[30,27],[29,27]])[row][col-1]);
    edge(g,[tip,y-75,tip+3,y-45,x-16,y-17,x-5,y-8,x+5,y-5,x+5,y+5,
      x-5,y+7,waist,y+11,waist-3,y+35,waist,y+53,waist+1,y+66,waist+11,y+75]);
    if(row>=2 && (col===1 || row===4)){
      edge(g,[tip-7,y-79,tip-5,y-52,tip-3,y-29,tip+2,y-13]);
    }
    // The taut string joins the silhouette at the brow on side views.
    if(!female && row>=2){
      const brow=[[299,508],[305,510],[305,508]][row-2][col-1];
      if(col===2){
        const [x0,y0]=[[491,439],[496,640],[494,837]][row-2];
        edge(g,[x0-3,y0-27,x0-1,y0-4,x0+1,y0,x0+6,y0+5]);
      }
      if(col===1&&row===2)edge(g,[295,418,294,439,298,445]);
      edge(g,[brow,y-69,brow,y-15,brow+2,y-10,x+4,y-9]);
    }
    if(row<4){
      const sy=(female?[[52,53],[251,254],[454,455],[657,658]]:[[52,54],[254,255],[455,456],[655,656]])[row][col-1];
      mend(g,img,[x-51,sy-1,x+3,sy+2],0,-9,9);
    }
    return;
  }
  if(col===4&&row===4){
    if(female)edge(g,[955,939,948,953,946,969]);
    return;
  }
  if(female && row===4 && col===3){
    edge(g,[740,845,736,885,750,897,771,904,776,914,740,914,733,931,737,949]);return;
  }
  if(female && row===3 && col===3){
    edge(g,[735,640,730,684,740,697,750,705,745,712,733,713,730,744]);return;
  }
  if(female&&col===3){
    const contours=[
      [732,0,749,43,753,72,771,79,770,89,751,89,733,130,742,144],
      [738,208,740,253,754,283,765,294,762,301,750,302,735,336,740,351],
      [744,418,739,461,747,489,757,498,753,506,741,507,727,538,735,550],
      [737,642,732,670,739,686,744,695,736,701,731,711,724,724,740,738],
      [740,849,738,880,741,891,762,908,774,920,745,926,741,947]
    ];
    edge(g,contours[row]);return;
  }
  if(row<2){
    if(col===0 && !female){
      // The drawn shaft descends across the tunic.
      if(!row){
        mend(g,img,[90,82,97,100,103,118],-10,0,18);
        mend(g,img,[102,133,113,145,131,149],0,-14,16);
      }else{
        mend(g,img,[87,271,101,280,111,301,126,325],-12,1,18);
      }

      if(row===1)edge(g,[137,326,135,340,145,364]);
      return;
    }
    if(col===4&&!female){
      if(!row){
        edge(g,[951,78,953,111,939,124,934,137,954,153]);
        edge(g,[866,107,876,122,869,147],-1);
        mend(g,img,[862,116,892,134,923,132],0,-16,20);
      }else{
        edge(g,[954,272,951,306,946,335,940,344,946,364]);
        mend(g,img,[887,339,914,346,939,338],0,-15,19);
      }
      return;
    }
    if(female){
      const bx=col===0?(row?128:124):(row?935:933);
      edge(g,[x+9,y-53,x+4,y-8,x+5,y+4,x-3,y+11,x+14,y+26]);
      mend(g,img,[bx-36,y+18,bx-20,y+14,x-5,y+9],0,13,17);
      return;
    }
    edge(g,[x+5,y-56,x+1,y-11,x+5,y+3,x-5,y+8,x-6,y+21,x+3,y+30]);
    mend(g,img,[x-56,y+16,x-28,y+12,x-3,y+5],0,14,18);
    return;
  }
  if(row===4 && col===0 && female){
    edge(g,[74,891,80,922,77,933,69,954],-1);return;
  }
  if(col===4&&female&&row===3){
    edge(g,[947,694,947,737,937,744,933,772]);return;
  }
  if(female&&row===2&&col===4)edge(g,[937,542,921,550,928,568]);
  if(!female&&row===3&&col===3)edge(g,[734,717,727,735]);
  const margin=col===0&&!female?26:10;
  edge(g,[x-margin,y-72,x-margin,y-34,x-10,y-18,x+4,y-4,x+4,y+5,x-7,y+7,
    x-margin-5,y+14,x-margin-5,y+48]);
}

// Disconnected tips and string fragments outside the main contour.
// Sheet -> pose index -> rectangles (x, y, width, height) in source pixels.
const fragments={
  battle:{10:[122,552,13,5,124,500,3,5],11:[319,519,5,5],13:[745,541,4,4],18:[730,719,4,4],22:[514,922,5,5,514,913,4,4]},
  cast:{6:[346,257,3,5,345,261,3,5],11:[334,503,6,14,345,476,4,8],12:[545,530,5,3]},
  evade:{23:[778,899,6,7]},
  travelF:{0:[139,149,4,20],1:[337,144,8,28],2:[538,144,7,26],3:[741,150,4,17],4:[940,147,4,23],5:[137,357,3,9],17:[539,685,4,8],20:[89,966,3,7],23:[684,960,5,19],24:[882,953,7,31,879,880,6,22]},
  battleF:{4:[958,151,6,9],5:[144,307,3,5],6:[325,401,5,4],11:[273,400,16,4]},
  castF:{5:[137,268,5,5],6:[337,360,6,9,336,268,6,7,324,242,4,4],8:[736,357,7,15],9:[942,272,9,9],10:[130,560,6,9],11:[336,563,6,12],12:[535,568,5,5],13:[749,477,16,9,736,563,6,14],14:[939,564,6,13,937,483,11,7],16:[343,766,8,9],17:[546,761,7,12],18:[754,672,16,12],19:[953,774,5,4],20:[61,878,14,22,73,931,5,10],21:[265,880,13,5],22:[469,882,13,12,479,925,5,15],23:[672,881,13,16],24:[872,883,18,18]},
  evadeF:{2:[582,142,8,4],7:[575,335,8,9,560,280,4,4],8:[761,275,6,7,771,287,5,5],17:[558,728,8,7],20:[42,979,13,15]},
};

// Pre-mirror, on the scratch canvas only. A cached source may be shared
// by a bow user and a non-bow user during the very same frame.
export function cleanHunterBase(g,canvas,p,ch,s){
  const female=ch.gender==='female';
  const {set,row,col}=s;
  g.save();
  g.globalCompositeOperation='destination-out';g.fillStyle='#000';
  if(p.index==null){
    g.scale(canvas.width/128,canvas.height/96);
    if(row!==4||female){
      const side=row===4?-1:1;
      g.translate(64,0);g.scale(side,1);
      const x=[16,16,13,12,13][row];
      edge(g,[x,26,x-1,48,x+1,53,x+1,59,x-2,62,x-4,82]);
    }
  }else{
    const key=set+'-pemburu'+(female?'-female':'');
    const [sx,sy,sw,sh]=heroPoses[key][p.index];
    g.scale(canvas.width/sw,canvas.height/sh);g.translate(-sx,-sy);
    const bits=fragments[set+(female?'F':'')]?.[p.index];
    if(bits)for(let i=0;i<bits.length;i+=4)g.fillRect(bits[i],bits[i+1],bits[i+2],bits[i+3]);
    if(set==='battle')battleMask(g,s,female,p.sheet);
    else if(set==='evade'){
      const contour=(female?evadeF:evade)[row][col];
      if(contour)edge(g,contour);
      if(female&&row===0&&col===0)edge(g,[149,142,149,177]);
      if(female&&row===4&&col===0)edge(g,[78,885,63,945],-1);
      if(!female && row===0 && col===3)edge(g,[744,32,752,81]);
      if(!female && row===2 && col===0)edge(g,[164,556,148,574]);
      if(female&&row===4&&col<2)edge(g,col===0?[70,889,60,930,54,980]:[259,869,253,919,258,953],-1);
    }else{
      const casting=set==='cast';
      const track=(casting?(female?castF:cast):(female?travelF:travel))[row];
      if(track){
        const [x,y]=track[col];
        g.translate(x,y);g.scale(row===4?-1:1,1);
        if(casting && !female){
          if(col===2 && (row===2||row===3)){
            // The casting arm crosses above the bow.
            edge(g,[0,-90,3,-63,8,-60]);
            edge(g,[-9,-32,-5,-17,-3,-9,5,-5,5,5,-6,7,-19,17,-19,38]);
          }else{
            edge(g,[-17,-86,-12,-44,-6,-10,5,-5,5,5,-6,7,-14,17,-16,39,-11,48]);
          }
        }else if(casting){
          if(row===4){
            edge(g,[-5,-40,-2,-10,4,-5,4,5,-3,8,-7,21,-3,32]);
          }else{
            // Keep the casting hand above the cut on raised-arm frames.
            const top=row<2?-68:row===3?-32:-50;
            const end=row===0?-7:row===1?-9:-6;
            edge(g,[-5,top,-4,-21,-2,-9,4,-3,4,5,-5,8,end,23,end+3,31,end+14,45]);
          }

        }else{
          if(female){
            const end=row===2||row===3?20:64;
            edge(g,[-5,-63,-3,-15,-1,-7,4,-3,4,6,-5,9,...(row===2||row===3?[-2,end,9,end+10]:[-9,end])]);
            if(row===2&&col===0)edge(g,[-3,16,-13,62]);
            if(row===2&&col===3)edge(g,[-1,17,-6,44]);
            if(row===4&&col===2)edge(g,[-5,10,-14,52]);
          }else{
            edge(g,[-2,-60,-2,-15,0,-6,4,-3,4,6,-4,9,-2,18,6,32]);
          }
        }
      }
    }
  }
  g.restore();
}
