// Local same-origin setup for multiplayer development and two-browser playtests.
import http from 'node:http';
import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve,join,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createService} from '../server/main.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const world=createService({dataDir:process.env.DATA_DIR||join(tmpdir(),'dioblo-dev-realm')});
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.mp3':'audio/mpeg','.jpg':'image/jpeg'};
const api=world.server.listeners('request')[0];
world.server.removeListener('request',api);
world.server.on('request',async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  if(path.startsWith('/api/multi/'))return api(req,res);
  const resource=path==='/'?'index.html':path.slice(1);
  if(req.method!=='GET'||!(/^(?:index\.html|about\.html|intro\.css|interface\.css|(?:assets|src)\/[\w./-]+)$/.test(resource))||resource.split('/').some(p=>p.startsWith('.'))){
    res.writeHead(404).end();return;
  }
  const file=resolve(root,resource);
  try{
    if(!(await stat(file)).isFile())throw Error();
    res.writeHead(200,{'content-type':mime[extname(file)]||'application/octet-stream','cache-control':'no-store'});
    createReadStream(file).on('error',()=>res.destroy()).pipe(res);
  }catch{res.writeHead(404).end();}
});
const port=Number(process.env.PORT||8081);
world.server.listen(port,'127.0.0.1',()=>console.log('Multiplayer playtest at http://127.0.0.1:'+port+'/?mode=online'));
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>world.close());
