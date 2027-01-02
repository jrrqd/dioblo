// Embed the captured atlas pages so the review works without a server.
const fs=require('node:fs');
const urls=Array.from({length:64},(_,i)=>'data:image/webp;base64,'+fs.readFileSync('output/e01/'+Math.floor(i/8)+'-'+i%8+'.webp').toString('base64'));
const html=fs.readFileSync('docs/e01/index.html','utf8')
  .replace('const prefix=',()=> 'const pages='+JSON.stringify(urls)+';const prefix=')
  .replace("img.src=prefix+h+'-'+direction.value+'.webp'","img.src=pages[h*8+Number(direction.value)]");
fs.writeFileSync('output/Dioblo-E01.html',html);
