'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {createHandler}=require('../api/enquiry');
const env={
  ENQUIRY_ENABLED:'1', ENQUIRY_FROM:'hello@notify.example.test', ENQUIRY_TO:'private@example.test',
  RESEND_API_KEY:'test-secret',TURNSTILE_SECRET_KEY:'mock-secret',TURNSTILE_SITE_KEY:'mock-public-key',
};
const requestId='7ac12345-6123-4155-a31e-533c9d128d37';
const data={email:'visitor@example.test',product:'logistics',products:['logistics','specialist'],stack:'Custom internal system',volume:51,requestId,token:'mock-token',website:''};
function make(config=env,check={success:true,action:'send_enquiry',hostname:'www.bunmanage.com'},mail={id:'mock-mail-id'},failure=false){
  const calls=[];
  const fn=createHandler({env:config,request:async (url,options)=>{
    calls.push({url,options});
    if(url.includes('cloudflare.com'))return new Response(JSON.stringify(check),{status:200});
    assert.equal(url,'https://api.resend.com/emails');
    return new Response(JSON.stringify(mail),{status:failure?429:200});
  }});
  return {fn,calls};
}
async function run(fn,method='POST',body=data,headers={}){
  const result={headers:{}};
  const req={method,body,headers:{origin:'https://www.bunmanage.com','content-type':'application/json',...headers}};
  await fn(req,{set statusCode(v){result.status=v},setHeader(k,v){result.headers[k]=v},end(raw){result.json=JSON.parse(raw)}});
  return result;
}
test('readiness exposes only the public site key, never addresses or credentials',async()=>{
  const {fn,calls}=make();
  const response=await run(fn,'GET');
  assert.deepEqual(response.json,{available:true,siteKey:'mock-public-key'});
  assert.equal(response.headers['Cache-Control'],'private, no-store');
  assert.equal(calls.length,0);
});
test('disabled or misconfigured deployments cannot email anyone',async()=>{
  const {fn,calls}=make({...env,ENQUIRY_ENABLED:'0'});
  assert.deepEqual((await run(fn,'GET')).json,{available:false});
  assert.equal((await run(fn)).status,503);
  assert.equal(calls.length,0);
});
test('rejects cross-site, wrong type, malformed, oversized, duplicate products and traps',async()=>{
  const {fn,calls}=make();
  assert.equal((await run(fn,'POST',data,{origin:'https://outside.example.test'})).status,403);
  assert.equal((await run(fn,'POST',data,{'content-type':'text/plain'})).status,415);
  assert.equal((await run(fn,'POST','{')).status,400);
  assert.equal((await run(fn,'POST',JSON.stringify({...data,website:'x'.repeat(5000)}))).status,413);
  assert.equal((await run(fn,'POST',{...data,products:['logistics','logistics']})).status,400);
  assert.equal((await run(fn,'POST',{...data,website:'bot'})).status,400);
  assert.equal((await run(fn,'POST',{...data,email:'ok@example.test\nBcc: offender@example.test'})).status,400);
  assert.equal((await run(fn,'PUT')).status,405);
  assert.equal(calls.length,0);
});
test('blocked challenge, mismatched action or hostname never reaches mail provider',async()=>{
  for(const invalid of [{success:false},{success:true,action:'other',hostname:'www.bunmanage.com'},{success:true,action:'send_enquiry',hostname:'preview.example.test'}]){
    const {fn,calls}=make(env,invalid);
    assert.equal((await run(fn)).status,422);
    assert.equal(calls.length,1);
  }
});
test('accepts exact consented payload, sets reply-to, dedupes retries and hides the recipient',async()=>{
  const {fn,calls}=make();
  const a=await run(fn);
  const b=await run(fn,'POST',{...data,token:'fresh-single-use-token'});
  assert.equal(a.status,202);
  assert.deepEqual(a.json,{accepted:true,reference:requestId});
  assert.deepEqual(b.json,a.json);
  const mail=calls[1].options;
  const retry=calls[3].options;
  const key=mail.headers['Idempotency-Key'];
  assert.equal(key,retry.headers['Idempotency-Key']);
  assert.equal(mail.body,retry.body);
  const content=JSON.parse(mail.body);
  assert.deepEqual(content.to,['private@example.test']);
  assert.equal(content.reply_to,'visitor@example.test');
  assert.match(content.text,/Logistics & Fleet, Specialist Work/);
  assert.match(content.text,/Estimated plan: Network/);
  assert.match(content.text,/\$51M/);
  assert.equal(JSON.stringify(a.json).includes('private'),false);
});
test('upstream rejection or bad acceptance response cannot produce a success receipt',async()=>{
  for(const [details,status] of [[{},false],[{id:'ignored'},true]]){
    const {fn}=make(env,undefined,details,status);
    assert.equal((await run(fn)).status,503);
  }
});

test('accepts the exact under-$1M band and rejects non-string product fields before contacting providers',async()=>{
  const {fn,calls}=make();
  for(const body of [{...data,product:['logistics'],products:[['logistics']]},{...data,products:['logistics',['specialist']]},{...data,volume:'0'}]){
    assert.equal((await run(fn,'POST',body)).status,400);
  }
  assert.equal(calls.length,0);
  assert.equal((await run(fn,'POST',{...data,volume:0})).status,202);
  assert.match(JSON.parse(calls[1].options.body).text,/Under \$1M/);
});

test('preview cannot expose sending even if provider settings are configured', async () => {
  const handler = createHandler({env:{...env,VERCEL_ENV:'preview'},request:async()=>{throw Error('Unexpected provider call')}});
  const result = await run(handler,'GET');
  assert.deepEqual(result.json,{available:false});
});
