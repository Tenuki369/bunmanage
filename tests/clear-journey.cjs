'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {serve}=require('./preview-server.cjs');
const req=x=>require(process.env.BUN_DEPS?path.join(process.env.BUN_DEPS,x):x);
const {chromium}=req('playwright');
const routes=['/','/logistics-fleet','/capital-operations','/specialist-work','/pricing','/intake','/integrations','/trust','/packet-demo/'];
const marker='bm-2026-12-ops';
(async()=>{
 const {base,server}=await serve();
 let browser;
 try{
 browser=await chromium.launch({executablePath:process.env.BUN_BROWSER||undefined,args:['--no-sandbox']});
 for(const width of [320,390,768,1024,1101,1440]){
  const context=await browser.newContext({viewport:{width,height:840},permissions:['clipboard-read','clipboard-write']});
  const p=await context.newPage(),errors=[],outbound=[],failed=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)failed.push(r.url())});
  p.on('request',r=>{if(r.url().startsWith('http')&&new URL(r.url()).origin!==base)outbound.push(r.url())});
  for(const route of routes){
   const response=await p.goto(base+route);
   assert.equal(response.status(),200,route);
   assert.equal(await p.locator('main h1').count(),1);
   assert.deepEqual(await p.locator('[data-site-shell]').evaluateAll(els=>els.map(x=>x.dataset.siteShell)),[marker,marker],route);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),route+' overflow at '+width);
   if([390,1440].includes(width)){
    await p.addScriptTag({content:req('axe-core').source});
    const violations=await p.evaluate(async()=>(await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]));
    assert.deepEqual(violations,[],route+' at '+width);
   }
  }
  await p.goto(base+'/');
  if(width<691){
   const menu=p.locator('.clear-mobile summary');
   await menu.press('Enter');assert.equal(await p.locator('.clear-mobile nav').isVisible(),true);
   await p.keyboard.press('Escape');assert.equal(await p.locator('.clear-mobile nav').isVisible(),false);
   await menu.press('Enter');await p.locator('.clear-mobile nav a[href="/#workflows"]').click();
   assert.equal(await p.locator('.clear-mobile nav').isVisible(),false);
  } else {await p.locator('.clear-nav a[href="/#workflows"]').click();}
  for(const key of ['cash','invoice','payment','operations','tracking','freight']){
   await p.locator('a[data-demo-link='+key+']').click();
   assert.equal(await p.locator('#ops-scenario').inputValue(),key);
   await p.locator('[data-ops-next]').click();
   assert.ok(await p.locator('.ops-plan').isVisible());
   assert.match(await p.locator('.ops-status').textContent(),/Nothing has been sent/);
   await p.locator('[data-ops-next]').click();
   assert.match(await p.locator('.ops-status').textContent(),/simulation only/);
   assert.equal(await p.locator('[data-ops-reset]').evaluate(b=>document.activeElement===b),true);
   await p.locator('[data-ops-reset]').click();
   assert.equal(await p.locator('.ops-plan').isVisible(),false);
   await p.goto(base+'/#workflows');
  }
  await p.locator('[data-ops-jump]').click();
  assert.equal(await p.locator('#ops-scenario').evaluate(p=>p===document.activeElement),true);
  await p.locator('#ops-scenario').selectOption('payment');
  await p.reload();
  assert.equal(await p.locator('#ops-scenario').inputValue(),'payment');
  for(const [slug,product,sample] of [['logistics-fleet','logistics','freight'],['capital-operations','capital','invoice'],['specialist-work','specialist','milestone']]){
   await p.goto(base+'/#workflows');await p.locator('footer a[href="/'+slug+'"]').click();
   const action=p.locator('[data-toggle]');
   await p.locator('[data-sample-jump]').click();
   assert.equal(await action.evaluate(b=>b===document.activeElement),true);
   await action.press('Enter');assert.equal(await p.locator('[data-state=ready]').isVisible(),true);
   assert.equal(await action.evaluate(b=>b===document.activeElement),true);
   await action.click();assert.equal(await p.locator('[data-state=missing]').isVisible(),true);
   await p.locator('[data-share]').click();
   assert.match(await p.evaluate(()=>navigator.clipboard.readText()),new RegExp('/'+slug+'$'));
   await p.locator('a[href*="/packet-demo/?workflow"]').click();
   assert.equal(await p.locator('[data-sample='+sample+']').getAttribute('aria-pressed'),'true');
   assert.ok(await p.locator('#packet-result').isVisible());
   await p.getByText('Copy or download the fictional record').click();
   await p.locator('#copy-sample').click();
   assert.equal(JSON.parse(await p.evaluate(()=>navigator.clipboard.readText())).fictional,true);
   const csv=p.waitForEvent('download');await p.locator('#save-csv').click();
   assert.match((await csv).suggestedFilename(),/fictional-sample[.]csv$/);
   await p.goto(base+'/'+slug);
   const download=p.waitForEvent('download');await p.locator('a[download]').click();assert.match((await download).suggestedFilename(),new RegExp(product));
   await p.locator('main a[href="/intake?product='+product+'"]').click();
   assert.equal(await p.locator('#intakePersona').inputValue(),product);
  }
  await p.goto(base+'/pricing?product=logistics');
  const set=(id,value)=>p.locator('#'+id).evaluate((input,v)=>{input.value=v;input.dispatchEvent(new Event('input',{bubbles:true}))},value);
  await set('priceVerticals',2);await set('priceVolume',51);
  assert.equal(await p.locator('#tierPrice').textContent(),'$1,999');
  await p.locator('#pricingIntakeLink').click();
  await p.locator('input[value=specialist]').check();
  await p.locator('#currentStack').selectOption({label:'Custom internal system'});
  await p.locator('#copyBlueprintLink').click();
  const share=await p.locator('#blueprintLink').inputValue();
  const url=new URL(share);
  assert.equal(url.searchParams.get('products'),'logistics,specialist');
  assert.equal(url.searchParams.get('volume'),'51');
  assert.equal(url.searchParams.get('stack'),'3');
  await p.locator('#email').fill('fictional@example.test');
  assert.equal(await p.locator('#blueprintLink').inputValue(),share);
  await p.goto(share);await p.reload();
  assert.equal(await p.locator('#email').inputValue(),'');
  await p.locator('#prepareBrief').click();
  assert.match(await p.locator('#briefStatus').textContent(),/Nothing has been sent/);
  assert.equal(await p.locator('#sendEnquiry').isVisible(),false);
  assert.deepEqual(await (await p.request.get(base+'/api/enquiry')).json(),{available:false});
  assert.equal((await p.request.get(base+'/assets/clear-social.png')).status(),200);
  assert.equal((await p.request.get(base+'/not-a-page')).status(),404);
  assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);assert.deepEqual(failed,[]);
  await context.close();
  console.log(width+'px: nine routes, three samples and downloads, exact estimate and brief, draft only.');
 }
 } finally {await browser?.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
