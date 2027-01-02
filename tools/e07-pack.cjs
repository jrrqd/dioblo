// Keep E06 captures frozen. Run e01-browser.cjs --e07=rimba, --e07=alt, --e07=bow, --e07=relic for current poses.
const fs=require('node:fs');
const pages=[];
for(const suffix of ['','-alt','-bow','-relic'])for(const h of [2,3])for(let d=0;d<8;d++)for(const stage of ['e07/before','e07/after']){
 const bytes=fs.readFileSync('output/'+stage+suffix+'/'+h+'-'+d+'.webp');
 pages.push('data:image/webp;base64,'+bytes.toString('base64'));
}
const html=fs.readFileSync('docs/e07/index.html','utf8');
fs.writeFileSync('output/Dioblo-E07.html',html.replace('/*DATA*/null',()=>JSON.stringify(pages)));
