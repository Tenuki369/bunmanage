'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {serve}=require('./preview-server.cjs');
const req=x=>require(process.env.BUN_DEPS?path.join(process.env.BUN_DEPS,x):x);
const {chromium}=req('playwright');
const routes=['/','/logistics-fleet','/capital-operations','/specialist-work','/pricing','/intake','/integrations','/trust','/packet-demo/'];
const marker='bm-2026-12-handoff';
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
  assert.equal(await p.getByRole('tab',{name:'Overview'}).getAttribute('aria-selected'),'true');
  assert.match(await p.locator('.bun-ethos').innerText(),/Business Utility Network/);
  const photo=p.locator('.bun-workday img');
  await photo.evaluate(img=>img.decode());
  assert.ok(await photo.evaluate(img=>img.naturalWidth>0 && img.getBoundingClientRect().width>0));
  assert.match(await photo.getAttribute('alt'),/Illustration/);
  assert.equal(await p.getByRole('tabpanel').count(),1);
  await p.locator('.decision-row[data-stream-open=cash]').click();
  assert.equal(await p.getByRole('tab',{name:'Cash planning'}).getAttribute('aria-selected'),'true');
  await p.keyboard.press('ArrowRight');
  assert.equal(await p.getByRole('tab',{name:'Invoicing'}).getAttribute('aria-selected'),'true');
  assert.equal(await p.locator('#tab-invoice').evaluate(el=>el===document.activeElement),true);
  await p.goBack();assert.equal(await p.locator('#tab-cash').getAttribute('aria-selected'),'true');
  for(const key of ['cash','invoice','payment','operations','tracking','freight']){
   await p.locator('#tab-'+key).click();
   assert.equal(await p.locator('#tab-'+key).getAttribute('aria-selected'),'true');
   assert.equal(await p.getByRole('tabpanel').count(),1);
   assert.equal(new URL(p.url()).searchParams.get('stream'),key);
   assert.ok(await p.locator('[data-ops-signal]').isVisible());
   assert.match(await p.locator('[data-ops-handoff]').textContent(),/→/);
   await p.locator('[data-ops-next]').click();
   assert.ok(await p.locator('.ops-plan').isVisible());
   assert.match(await p.locator('.ops-status').textContent(),/Nothing has been sent/);
   await p.locator('[data-ops-next]').click();
   assert.match(await p.locator('.ops-status').textContent(),/simulation only/);
   assert.equal(await p.locator('[data-ops-reset]').evaluate(b=>document.activeElement===b),true);
   await p.locator('[data-ops-reset]').click();
   assert.equal(await p.locator('.ops-plan').isVisible(),false);
   if([390,1440].includes(width)){
    await p.addScriptTag({content:req('axe-core').source});
    const violations=await p.evaluate(async()=>(await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]));
    assert.deepEqual(violations,[],key+' at '+width);
   }
  }
  await p.getByRole('radio',{name:'Consider the nearby truck'}).check();
  assert.match(await p.locator('[data-decision-impact]').textContent(),/10 min early · [$]180/);
  await p.locator('[data-ops-next]').click();
  assert.match(await p.locator('[data-ops-plan]').textContent(),/backup assignment/);
  await p.getByRole('radio',{name:'Keep the booked truck'}).check();
  assert.match(await p.locator('[data-decision-impact]').textContent(),/55 min late · [$]0/);
  assert.equal(await p.locator('.ops-plan').isVisible(),false);
  await p.locator('#tab-cash').click();
  await p.getByRole('radio',{name:'Assume it arrives by payroll'}).check();
  assert.match(await p.locator('[data-decision-impact]').textContent(),/Projected buffer: [$]6,000.*Without it: [$]8,000 shortfall/);
  await p.getByRole('radio',{name:'Not yet confirmed'}).check();
  assert.match(await p.locator('[data-decision-impact]').textContent(),/Shortfall: [$]8,000/);
  await p.locator('#tab-freight').click();
  await p.reload();
  assert.equal(await p.locator('#tab-freight').getAttribute('aria-selected'),'true');
  await p.goto(base+'/?demo=payment#example');
  assert.ok(await p.locator('#example').evaluate(el=>el.getBoundingClientRect().top+1>=document.querySelector('.stream-bar').getBoundingClientRect().bottom));
  assert.equal(await p.locator('#tab-payment').getAttribute('aria-selected'),'true');
  await p.locator('#tab-overview').click();
  assert.equal(await p.locator('main h1').isVisible(),true);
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
   await p.waitForFunction(()=>!document.documentElement.classList.contains('intake-pricing-pending'));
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
  for(const width of [640,1120]){
   const image=await p.request.get(base+'/assets/bun-handoff-'+width+'.webp');
   assert.equal(image.status(),200);assert.equal(image.headers()['content-type'],'image/webp');
   assert.ok((await image.body()).length<95000,'photo exceeds budget');
  }
  assert.equal((await p.request.get(base+'/not-a-page')).status(),404);
  assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);assert.deepEqual(failed,[]);
  await context.close();
  console.log(width+'px: nine routes, three samples and downloads, exact estimate and brief, draft only.');
 }
 } finally {await browser?.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
