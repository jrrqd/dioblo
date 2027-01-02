// Keep E05 captures frozen. Run e01-browser.cjs --e06=rimba, --e06=alt, --e06=bow for current poses.
const fs=require('node:fs');
const pages=[];
for(const suffix of ['','-alt','-bow'])for(const h of [2,3])for(let d=0;d<8;d++)for(const stage of ['e06/before','e06/after']){
 const bytes=fs.readFileSync('output/'+stage+suffix+'/'+h+'-'+d+'.webp');
 pages.push('data:image/webp;base64,'+bytes.toString('base64'));
}
const html=fs.readFileSync('docs/e06/index.html','utf8');
fs.writeFileSync('output/Dioblo-E06.html',html.replace('/*DATA*/null',()=>JSON.stringify(pages)));
