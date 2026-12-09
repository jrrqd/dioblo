// Run after npm run assets. Checks the copy that will actually be shipped,
// including filename case on a case-insensitive development machine.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {INTRO_SHOTS} from '../src/intro-manifest.js';
import {BASE_ITEMS} from '../src/data/items.js';
import {rewardIcon} from '../src/reward-art.js';
import {heroPoses} from '../src/hero-frames.js';
import {poses,rituals} from '../src/motion-frames.js';
import {skillTile} from '../src/skill-art.js';
import {CLASSES} from '../src/classes.js';
import {BOSS_MOVES} from '../src/boss-moves.js';
import {cast} from '../src/nusantara-art.js';
import {portraitSource} from '../src/hero-portraits.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=relative=>readFile(path.join(root,relative),'utf8');
const checked=new Set();
const folders=new Map();
const failures=[];
async function names(dir) {
  if(!folders.has(dir))folders.set(dir,await readdir(dir));
  return folders.get(dir);
}
async function verify(from,ref) {
  if(/^(?:[a-z]+:|\/\/|#)/i.test(ref))return;
  const pathname=decodeURIComponent(ref.split(/[?#]/)[0]);
  if(!pathname)return;
  // These resources are served by the live realm behind the same-origin proxy.
  if(from==='src/online/presence.js' && pathname==='../../api/multi/presence')return;
  if(from==='src/online/client.js' && pathname==='./api/multi/')return;
  const parent=path.dirname(path.join(root,from));
  const target=path.resolve(parent,pathname);
  if(checked.has(target))return;
  checked.add(target);
  let dir=root;
  for(const name of path.relative(root,target).split(path.sep).filter(Boolean)){
    if(!(await names(dir)).includes(name)){
      failures.push(from+' refers to missing or mis-cased '+ref);
      return;
    }
    dir=path.join(dir,name);
  }
}
const index=await read('index.html');
const map=JSON.parse(index.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
const digest=file=>readFile(path.join(root,file)).then(bytes=>createHash('sha256').update(bytes).digest('hex').slice(0,10));
for(const [file,url] of Object.entries(map)){
  await verify('index.html',file);
  const expected=file+'?v='+await digest(file);
  if(url!==expected)failures.push('Stale import-map entry for '+file);
}
async function checkModuleDirectory(relative) {
  for(const entry of await readdir(path.join(root,relative),{withFileTypes:true})){
    const file=relative+'/'+entry.name;
    if(entry.isDirectory())await checkModuleDirectory(file);
    else if(file.endsWith('.js')){
      // The audio worker loads under its own entry point.
      if(file!=='src/audio/print.js' && !map['./'+file])failures.push('No import-map entry for '+file);
      const source=await read(file);
      for(const ref of source.matchAll(/(?:from\s*|import\(\s*|import\s+)['"](\.[^'"]+\.js)['"]/g))await verify(file,ref[1]);
      for(const ref of source.matchAll(/new URL\(\s*['"](\.[^'"]+)['"]\s*,/g))await verify(file,ref[1]);
    }
  }
}
await checkModuleDirectory('src');
for(const file of ['index.html','about.html']){
  for(const ref of (await read(file)).matchAll(/(?:src|href|poster|data-fallback)=["']([^"']+)["']/g))await verify(file,ref[1]);
}
for(const file of ['interface.css','intro.css']){
  for(const ref of (await read(file)).matchAll(/url\(['"]?([^'"\)]+)['"]?\)/g))await verify(file,ref[1]);
}
if(!index.includes('interface.css?v='+await digest('interface.css')))failures.push('Stale interface.css version');
const docfiles=['README.md',...(await names(path.join(root,'docs'))).filter(f=>f.endsWith('.md')).map(f=>'docs/'+f)];
for(const file of docfiles){
  for(const ref of (await read(file)).matchAll(/!?\[[^\]\n]*\]\(([^\s)]+)\)/g))await verify(file,ref[1]);
}
for(const ref of (await read('README.md')).matchAll(/(?:node|python3)\s+(tools\/[\w./-]+)/g))await verify('README.md',ref[1]);
for(const command of Object.values(JSON.parse(await read('package.json')).scripts)){
  for(const ref of command.matchAll(/\b(tools\/[\w./-]+)/g))await verify('package.json',ref[1]);
}
for(const shot of INTRO_SHOTS){
  await verify('index.html','assets/cinematic/'+shot.image);
  await verify('index.html','assets/cinematic/narration/'+shot.voice);
}
for(const id of Object.keys(CLASSES)){
  const slots=new Set();
  for(let index=0;index<6;index++){
    const tile=skillTile(id,index);
    assert.ok(tile && tile.col>=0 && tile.col<tile.cols && tile.row>=0 && tile.row<tile.rows);
    slots.add([tile.file,tile.row,tile.col].join('/'));
    await verify('index.html','assets/painted/'+tile.file);
  }
  assert.equal(slots.size,6,id+' needs six distinct medallions');
}
for(const id of Object.keys(CLASSES))await verify('index.html','assets/painted/'+portraitSource(id).file+'.webp');
for(const [folder,entries] of [['heroes-cinematic',heroPoses],['motion',poses],['rituals',rituals]]){
  for(const id of Object.keys(entries))await verify('index.html','assets/painted/'+folder+'/'+id+'.webp');
}
for(const file of ['src/painted.js','src/temple-renderer.js']){
  for(const ref of (await read(file)).matchAll(/(?:fetchImage\(|artImage\(|file:)['"]([\w-]+\.webp)['"]/g)){
    await verify('index.html','assets/painted/'+ref[1]);
  }
}
for(const cls of ['satria','dukun'])await verify('index.html','assets/painted/hero-casts/'+cls+'.webp');
for(const [index] of cast.entries())await verify('index.html','assets/painted/nusantara-'+index+'.webp');
for(const id of Object.keys(BOSS_MOVES)){
  await verify('index.html','assets/painted/sorcery/'+id+'.webp');
  await verify('index.html','assets/painted/courts/'+id+'.webp');
  await verify('index.html',path.relative(root,fileURLToPath(rewardIcon({relicOf:id}).url)));
}
for(const scene of ['src/boss-court.js','src/court-canvas.js']){
  for(const ref of (await read(scene)).matchAll(/view\(['"]([\w-]+)['"]\)/g)){
    await verify('index.html','assets/painted/courts/'+ref[1]+'.webp');
  }
}
for(const base of Object.keys(BASE_ITEMS)){
  const art=rewardIcon({base});
  if(!art){failures.push('No reward art for '+base);continue;}
  await verify('index.html',path.relative(root,fileURLToPath(art.url)));
}
assert.deepEqual(failures,[]);
console.log(checked.size+' local paths and '+Object.keys(map).length+' module versions verified, including the public pages, package commands, opening, motion sheets, gear art, and documentation.');
