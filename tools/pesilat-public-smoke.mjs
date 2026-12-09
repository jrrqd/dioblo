// Run from dioblo/. This compares actual public bytes with the tested files.
// A cache-busting query is intentionally absent so ordinary player URLs are tested.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const base=new URL(process.env.BASE_URL||'https://radr.nxtdev.xyz/gameradr/dioblo/');
const hash=data=>createHash('sha256').update(data).digest('hex');
async function body(path,agent){
 const r=await fetch(new URL(path,base),{headers:{'User-Agent':agent||'Dioblo-release-verification'}});
 assert.equal(r.status,200,r.url);
 return Buffer.from(await r.arrayBuffer());
}
for(const agent of ['TelegramBot (like TwitterBot)','WhatsApp/2.24']){
 const html=(await body('./',agent)).toString();
 const image=html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
 assert.ok(image?.endsWith('/dioblo-15-pesilat-share.jpg'));
 assert.match(html,/<meta property="og:image:width" content="1200"/);
 assert.match(html,/<meta property="og:image:height" content="630"/);
 assert.match(html,/<meta property="og:description" content="[^"]*Pesilat/);
 const b=await body(image,agent);assert.equal(b.readUInt16BE(0),0xffd8);
 assert.equal(hash(b),hash(await readFile('assets/dioblo-15-pesilat-share.jpg')));
}
const index=(await body('index.html')).toString();
assert.equal(hash(index),hash(await readFile('index.html')));
const map=JSON.parse(index.match(/<script type="importmap">([\s\S]+?)<\/script>/)[1]).imports;
const files=['src/classes.js','src/main.js','src/painted.js','src/hero-portraits.js','src/hero-frames.js','src/pesilat.js','src/pesilat-hud.js','src/entities/player.js','src/scenes/classSelect.js','src/interface.js','src/audio/pesilat.js','src/pesilat-vfx.js','src/guardian-run.js','src/hero-motion.js','src/hud-metal.js','src/combat-hud.js',
'interface.css','assets/ui/kraton-controls.webp','assets/ui/kraton-bronze.webp','assets/painted/cinematic-idle.webp',
'about.html','assets/dioblo-15-pesilat-share.jpg','assets/painted/silat-icons.webp','assets/gallery/pesilat-duels.jpg',
...['satria','pemburu','dukun','pesilat'].map(x=>'assets/painted/epic-'+x+'.webp'),
...['satria','pemburu','dukun','pesilat'].flatMap(id=>['','-female'].flatMap(suffix=>
  ['travel','battle','cast','evade'].map(action=>'assets/painted/heroes-cinematic/'+action+'-'+id+suffix+'.webp')) )];
for(let i=0;i<files.length;i+=6)await Promise.all(files.slice(i,i+6).map(async f=>{
 const local=await readFile(join('.',f)),expected=hash(local),url=map['./'+f]||f;
 if(f.endsWith('.js'))assert.ok(url.endsWith(expected.slice(0,10)),f);
 assert.equal(hash(await body(url)),expected,f);
}));
const about=(await body('about.html')).toString();
const film='https://github.com/jrrqd/dioblo/releases/download/dioblo-1.5-media/cinematic-heroes-hud.mp4';
assert.ok(about.includes(film),'the current gameplay film must use its GitHub release URL');
const video=await fetch(film,{method:'HEAD'});
assert.equal(video.status,200);
assert.ok(Number(video.headers.get('content-length'))>100000);
console.log(files.length+' public asset and page checksums match. Chat previews and the GitHub gameplay film passed.');
