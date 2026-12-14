'use strict';
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const {routes}=require('../vercel.json');
const {createHandler}=require('../api/enquiry.js');
const root=path.resolve(__dirname,'..');
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.txt':'text/plain','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.xml':'application/xml'};
const noSend=createHandler({env:{VERCEL_ENV:'preview'},request:()=>{throw Error('Outbound calls forbidden in preview tests')}});
async function serve(){
 const server=http.createServer(async (req,res)=>{
   const p=new URL(req.url,'http://127.0.0.1').pathname;
   if(p==='/api/enquiry')return noSend(req,res);
   const match=routes.find(r=>new RegExp('^'+r.src+'$').test(p));
   const rel=match&&p.replace(new RegExp('^'+match.src+'$'),match.dest);
   if(rel&&!rel.includes('..')){
     try{const buf=await fs.readFile(path.join(root,rel));res.writeHead(200,{'Content-Type':types[path.extname(rel)]||'application/octet-stream'}).end(buf);return}catch{}
   }
   res.writeHead(404).end('Not found');
 });
 await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res)});
 return {server,base:'http://127.0.0.1:'+server.address().port};
}
module.exports={serve};
