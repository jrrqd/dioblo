// Keep before captures frozen. Run pesilat-browser.cjs once per pair as described in docs/pesilat.
const fs=require('node:fs');
const pages=[];
for(const suffix of ['','-gelap','-roh','-detail'])for(const h of [2,3])for(let d=0;d<8;d++)for(const stage of ['pesilat/before','pesilat/after']){
 const bytes=fs.readFileSync('output/'+stage+suffix+'/'+h+'-'+d+'.webp');
 pages.push('data:image/webp;base64,'+bytes.toString('base64'));
}
const html=fs.readFileSync('docs/pesilat/index.html','utf8');
fs.writeFileSync('output/Dioblo-Pesilat.html',html.replace('/*DATA*/null',()=>JSON.stringify(pages)));
