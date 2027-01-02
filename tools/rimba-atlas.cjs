// Bake the approved E02 texture regions into one small runtime atlas.
// Coordinates in the two 1536 x 1024 plates. Run from the repo root.
const {chromium}=require('playwright'),fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const page=await b.newPage();
  const data=await page.evaluate(async urls=>{
   const [a,e]=await Promise.all(urls.map(async url=>{
     const img=new Image();img.src=url;await img.decode();return img;
   }));
   const sheet=document.createElement('canvas');sheet.width=512;sheet.height=512;
   const g=sheet.getContext('2d');g.imageSmoothingQuality='high';
   function tile(img,src,dst,path){
     const [x,y,w,h]=src,[u,v,W,H]=dst;
     g.save();g.translate(u,v);g.scale(W/w,H/h);g.translate(-x,-y);
     if(path)g.clip(new Path2D(path));
     g.drawImage(img,x,y,w,h,x,y,w,h);g.restore();
   }
   tile(e,[165,18,204,910],[0,0,108,480],
    'M365 90 Q360 47 315 22 Q350 50 341 82 L315 61 Q365 100 289 143 L281 105 Q285 160 244 162 Q227 160 214 175 Q271 148 202 255 L205 235 Q175 256 171 285 Q189 256 213 311 Q250 354 244 389 L233 399 L244 535 Q246 567 223 582 Q186 696 168 635 Q170 657 195 675 L227 743 Q220 764 188 740 Q200 760 243 771 Q279 792 280 841 L286 801 Q345 817 316 872 L337 857 Q354 890 321 921 Q386 897 342 829 C309 766 225 786 235 670 Q237 629 272 598 L278 531 L276 421 Q289 360 262 317 Q214 228 305 157 Q340 138 365 90 Z');
   tile(e,[541,106,455,465],[116,0,196,196],'M545 338 a224 228 0 1 0 448 0 a224 228 0 1 0 -448 0');
   tile(e,[418,708,32,114],[321,0,24,84],'M434 820 L421 742 L433 711 L447 742 Z');
   tile(e,[1176,287,164,230],[352,0,70,96],'M1184 402 a76 111 0 1 0 152 0 a76 111 0 1 0 -152 0');
   tile(e,[1180,673,122,52],[432,0,76,34]);
   tile(e,[799,757,112,76],[432,48,76,50]);
   tile(a,[298,251,140,185],[116,204,140,185]);
   tile(a,[744,262,118,167],[264,204,118,167]);
   tile(a,[286,528,56,83],[392,204,56,83]);
   tile(a,[736,202,110,52],[392,296,110,52]);
   tile(a,[296,389,146,49],[116,396,146,49]);
   tile(a,[1200,237,84,47],[272,396,84,47]);
   tile(a,[404,199,55,53],[392,390,55,53],'M408 226 a23 21 0 1 0 46 0 a23 21 0 1 0 -46 0');
   tile(a,[320,173,80,38],[116,460,80,38]);
   return sheet.toDataURL('image/webp',.94).split(',')[1];
  },['01-baju-rimba','02-perlengkapan'].map(n=>'data:image/png;base64,'+fs.readFileSync('docs/e02/pemburu/'+n+'.png').toString('base64')));
  fs.writeFileSync('assets/painted/rimba.webp',Buffer.from(data,'base64'));
 }finally{await b.close()}
})();
