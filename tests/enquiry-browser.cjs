'use strict';
const assert=require('node:assert/strict');
const http=require('node:http');
const path=require('node:path');
const fs=require('node:fs/promises');
const root=path.resolve(__dirname,'..');
const {chromium}=require(process.env.BUN_DEPS?path.join(process.env.BUN_DEPS,'playwright'):'playwright');
const files=new Map([['/','index.html'],['/intake','intake.html'],['/app.js','app.js'],['/styles.css','styles.css'],['/assets/bun-ligature.webp','assets/bun-ligature.webp'],['/assets/business-utility-network.webp','assets/business-utility-network.webp']]);
const found=[];
let accept=false;
let enabled=true;
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/api/enquiry'){
  res.setHeader('Content-Type','application/json');
  if(req.method==='GET'){res.end(JSON.stringify(enabled?{available:true,siteKey:'mock-public'}:{available:false}));return}
  const bytes=[];for await(const piece of req)bytes.push(piece);
  const data=JSON.parse(Buffer.concat(bytes));found.push(data);
  res.writeHead(accept?202:503);
  res.end(JSON.stringify(accept?{accepted:true,reference:data.requestId}:{error:'delivery_unconfirmed'}));return;
 }
 const f=files.get(url.pathname);
 if(!f){res.writeHead(404).end();return}
 const type={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp'}[path.extname(f)];
 res.setHeader('Content-Type',type);
 res.end(await fs.readFile(path.join(root,f)));
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const b=await chromium.launch({executablePath:process.env.BUN_BROWSER||undefined});
 try {
 const base='http://127.0.0.1:'+server.address().port;
 for(const [url,width] of [['/',390],['/intake?product=logistics&families=2&volume=42',1440]]){
  const p=await b.newPage({viewport:{width,height:900}});
  let tokenCount=0;
  await p.route('https://challenges.cloudflare.com/**',route=>{
   tokenCount++;
   return route.fulfill({contentType:'application/javascript',body:`window.turnstile={render:(selector,opt)=>{queueMicrotask(()=>opt.callback('mock-${tokenCount}-'+crypto.randomUUID()));return 'mock-widget'},remove:()=>{}};`})
  });
  await p.goto(base+url);
  const start=found.length;
  if(url==='/'){
   await p.locator('[data-domain-switch="logistics"]').click();
   await p.locator('input[name=subsystem][value=specialist]').check();
  } else await p.locator('input[name=subsystem][value=specialist]').check();
  await p.locator('#email').fill('lead@example.test');
  await p.locator('#prepareBrief').click();
  await p.locator('#sendEnquiry').waitFor();
  assert.equal(found.length,start,'Preparing cannot send');
  assert.equal(tokenCount,0,'Spam check is only loaded when requesting send');
  accept=false;
  await p.locator('#sendEnquiry').click();
  await p.getByText('We couldn’t confirm submission.',{exact:false}).waitFor();
  assert.equal(found.length,start+1);
  assert.equal(found[start].email,'lead@example.test');
  assert.equal(found[start].product,'logistics');
  assert.deepEqual(found[start].products,['logistics','specialist']);
  assert.equal(await p.locator('#briefDraft').isVisible(),true);
  accept=true;
  await p.locator('#sendEnquiry').click();
  await p.getByText('Request submitted. Reference:',{exact:false}).waitFor();
  assert.equal(found.length,start+2);
  assert.equal(found[start].requestId,found[start+1].requestId);
  assert.equal(await p.locator('#briefDraft').isVisible(),false);
  assert.equal(await p.locator('#openBriefEmail').getAttribute('href'),null);
  await p.close();
  console.log(width+'px: no send on prepare, error, retry, accepted receipt');
 }
 enabled=false;
 const p=await b.newPage();
 await p.goto(base+'/intake');
 await p.locator('#email').fill('lead@example.test');
 const start=found.length;
 const config=p.waitForResponse(x=>x.url().endsWith('/api/enquiry'));
 await p.locator('#prepareBrief').click();
 await config;
 assert.equal(await p.locator('#sendEnquiry').isVisible(),false);
 assert.match(await p.locator('#openBriefEmail').getAttribute('href'),/^mailto:hello@bunmanage\.com\?/);
 assert.equal(found.length,start);
 console.log('Unconfigured production retains the manual draft without claiming delivery');
 }finally{await b.close();server.close()}
})().catch(error=>{console.error(error);server.close();process.exitCode=1});
