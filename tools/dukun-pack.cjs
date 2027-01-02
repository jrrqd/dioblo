// Keep before captures frozen. Run dukun-browser.cjs once per pair as described in docs/dukun.
const fs=require('node:fs');
const pages=[];
for(const suffix of ['','-alt','-bow','-relic'])for(const h of [2,3])for(let d=0;d<8;d++)for(const stage of ['dukun/before','dukun/after']){
 const bytes=fs.readFileSync('output/'+stage+suffix+'/'+h+'-'+d+'.webp');
 pages.push('data:image/webp;base64,'+bytes.toString('base64'));
}
const html=fs.readFileSync('docs/dukun/index.html','utf8');
fs.writeFileSync('output/Dioblo-Dukun.html',html.replace('/*DATA*/null',()=>JSON.stringify(pages)));
