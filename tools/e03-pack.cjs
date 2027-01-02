// Keep E01 captures frozen. Run e01-browser.cjs --e03 for current poses.
const fs=require('node:fs');
const pages=[];
for(const h of [2,3])for(let d=0;d<8;d++)for(const stage of ['e01','e03']){
 const bytes=fs.readFileSync('output/'+stage+'/'+h+'-'+d+'.webp');
 pages.push('data:image/webp;base64,'+bytes.toString('base64'));
}
const html=fs.readFileSync('docs/e03/index.html','utf8');
fs.writeFileSync('output/Dioblo-E03.html',html.replace('/*DATA*/null',()=>JSON.stringify(pages)));
