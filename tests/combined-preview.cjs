'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {serve}=require('./preview-server.cjs');
const root=process.env.BUN_DEPS;
const req=name=>require(root?path.join(root,name):name);
const {chromium}=req('playwright');
(async()=>{
 const {server,base}=await serve();
 let browser;
 try{
 browser=await chromium.launch({executablePath:process.env.BUN_BROWSER||undefined});
 for(const width of [390,1440]){
  const ctx=await browser.newContext({viewport:{width,height:880},permissions:['clipboard-read','clipboard-write']});
  const tab=await ctx.newPage(), errors=[], bad=[], outbound=[];
  tab.on('pageerror',e=>errors.push(e.message));
  tab.on('request',r=>{if(r.url().startsWith('http')&&new URL(r.url()).origin!==base)outbound.push(r.url())});
  tab.on('response',r=>{if(r.status()>=400&&r.request().resourceType()!=='favicon')bad.push(r.status()+' '+new URL(r.url()).pathname)});
  const snap=async name=>{if(process.env.BUN_EVIDENCE)await tab.screenshot({path:path.join(process.env.BUN_EVIDENCE,width+'-'+name+'.png')})};
  const scan=async name=>{
    await tab.addScriptTag({content:req('axe-core').source});
    const findings=await tab.evaluate(async()=>(await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]));
    assert.deepEqual(findings,[],name+' WCAG A/AA automated scan');
    assert.ok(await tab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflow');
  };
  await tab.goto(base+'/');
  await tab.locator('[data-proof-cross] select').selectOption('specialist');
  assert.match(await tab.locator('[data-proof-cross] [role=status]').textContent(),/Finance reviews/);
  await tab.locator('.product-path[href="/logistics-fleet"]').click();
  const sample=tab.locator('#sample');
  await sample.locator('[data-bp-next]').click();
  await sample.locator('[data-bp-next]').click();
  await sample.getByRole('button',{name:'Sample JSON',exact:true}).click();
  assert.equal(JSON.parse(await sample.locator('pre').textContent()).fictional,true);
  const download=tab.waitForEvent('download');
  await sample.getByRole('button',{name:'Download sample CSV'}).click();
  const file=await download;
  assert.match(await fs.readFile(await file.path(),'utf8'),/SAMPLE-BM-2841/);
  await snap('packet-inspector');
  await scan('sample inspector');
  await tab.keyboard.press('Escape');
  await tab.locator('main a[href="/pricing?product=logistics"]').click();
  const set=async(id,n)=>tab.locator('#'+id).evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))},n);
  await set('priceVerticals',2);await set('priceVolume',51);
  assert.equal(await tab.locator('#tierPrice').textContent(),'$1,999');
  const calculator=tab.locator('[data-proof-estimate]');
  await calculator.locator('[name=count]').fill('100');
  await calculator.locator('[name=minutes]').fill('12');
  await calculator.locator('[name=pct]').fill('25');
  await calculator.getByRole('button',{name:'Calculate scenario'}).click();
  assert.match(await calculator.getByRole('status').textContent(),/5 hours per month/);
  await tab.locator('#pricingIntakeLink').click();
  await tab.locator('input[value=specialist]').check();
  await tab.locator('#currentStack').selectOption({label:'Custom internal system'});
  await tab.locator('#copyBlueprintLink').click();
  const share=await tab.locator('#blueprintLink').inputValue();
  assert.match(share,/#pilot-blueprint$/);
  const parsed=new URL(share);assert.equal(parsed.searchParams.get('products'),'logistics,specialist');assert.equal(parsed.searchParams.get('volume'),'51');assert.equal(parsed.searchParams.get('stack'),'3');
  await tab.locator('#email').fill('fictional@example.test');
  assert.equal(await tab.locator('#blueprintLink').inputValue(),share);assert.ok(!tab.url().includes('fictional'));
  await tab.goto(share);
  await tab.reload();
  assert.equal(await tab.locator('#intakePersona').inputValue(),'logistics');
  assert.equal(await tab.locator('#email').inputValue(),'');
  await snap('shared-blueprint');
  await tab.locator('#prepareBrief').click();
  assert.match(await tab.locator('#briefStatus').textContent(),/Nothing has been sent/);
  assert.equal(await tab.locator('#sendEnquiry').isVisible(),false);
  assert.deepEqual(await (await tab.request.get(base+'/api/enquiry')).json(),{available:false});
  for(const [href,title] of [['/integrations',/integration boundaries/],['/trust',/Trust/],['/packet-demo/',/Inspect a sample/]]){
   const link=tab.locator('footer a[href="'+href+'"]');
   await link.click();assert.equal(new URL(tab.url()).pathname,href);assert.match(await tab.locator('h1').textContent(),title);
   await scan(href);
  }
  await tab.locator('[data-sample=invoice]').click();assert.match(await tab.locator('#packet-status').textContent(),/Blocked/);
  assert.equal(await tab.locator('input[type=file]').count(),0);
  await snap('synthetic-packet');
  assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);assert.deepEqual(outbound,[]);
  await ctx.close();console.log(width+'px combined journey passed: home → sample → export → estimate → share → no-email draft → trust and synthetic packet. No outbound browser calls.');
 }
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
