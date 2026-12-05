import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve,dirname,extname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../web');
const files=new Set(['index.html','manifest.webmanifest','register.js','sw.js','icon-192.png','icon-512.png']);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.webmanifest':'application/manifest+json','.png':'image/png'};
const port=Number(process.env.PORT||8765);
createServer(async(req,res)=>{
 try { const p=new URL(req.url,'http://localhost').pathname;const name=p==='/'?'index.html':p.slice(1);if(!files.has(name)){res.writeHead(404).end();return;}const data=await readFile(resolve(root,name));res.writeHead(200,{'Content-Type':types[extname(name)],'Cache-Control':'no-cache'});res.end(data); }catch {res.writeHead(500).end();}
}).listen(port,'127.0.0.1',()=>console.log(`AQUATICA: http://localhost:${port} — Ctrl+C para encerrar.`));
