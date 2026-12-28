import {createServer} from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('./public/',import.meta.url));
const privatePreview=process.env.PRIVATE_PREVIEW_URL||'';
if(privatePreview){
 const u=new URL(privatePreview);
 if(u.protocol!=='http:'||u.hostname!=='127.0.0.1'||!u.port||u.pathname!=='/'||u.search||u.hash||u.username||u.password||u.href!==privatePreview)throw Error('PRIVATE_PREVIEW_URL requires an exact local loopback origin with explicit port');
}
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.txt':'text/plain; charset=utf-8'};
const server=createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://127.0.0.1');
    const relative=decodeURIComponent(url.pathname).replace(/^\/+/,'');
    let file=path.resolve(root,relative);
    const rel=path.relative(root,file);
    if(rel.startsWith('..')||path.isAbsolute(rel))throw Error('Path');
    if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');
    res.setHeader('content-type',types[path.extname(file)]||'application/octet-stream');
    if(privatePreview&&path.relative(root,file)===path.join('echiquier','index.html')){
      const html=(await fs.readFile(file,'utf8')).replace('href="./duels-prives/" data-private-preview-link','href="'+privatePreview+'" data-private-preview-link').replace('Préproduction fermée · accès invités en préparation.','Préproduction privée · accessible depuis cet ordinateur.');
      res.end(html);
    }else res.end(await fs.readFile(file));
  }catch{res.writeHead(404);res.end('Introuvable');}
});
const port=Number(process.env.PORT||8788);
server.listen(port,'127.0.0.1',()=>console.log('Échiquier du Néant : http://localhost:'+server.address().port+'/echiquier/'));
