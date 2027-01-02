// Keep E07 captures frozen. Run e01-browser.cjs --e08=rimba, --e08=alt, --e08=bow, --e08=relic for current poses.
const fs=require('node:fs');
const pages=[];
for(const suffix of ['','-alt','-bow','-relic'])for(const h of [2,3])for(let d=0;d<8;d++)for(const stage of ['e08/before','e08/after']){
 const bytes=fs.readFileSync('output/'+stage+suffix+'/'+h+'-'+d+'.webp');
 pages.push('data:image/webp;base64,'+bytes.toString('base64'));
}
const html=fs.readFileSync('docs/e08/index.html','utf8');
fs.writeFileSync('output/Dioblo-E08.html',html.replace('/*DATA*/null',()=>JSON.stringify(pages)));
