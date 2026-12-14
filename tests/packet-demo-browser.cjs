'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {serve}=require('./preview-server.cjs');
const {chromium}=require(process.env.BUN_DEPS?path.join(process.env.BUN_DEPS,'playwright'):'playwright');
(async()=>{
  const {server,base}=await serve();
  const browser=await chromium.launch({executablePath:process.env.BUN_BROWSER||undefined});
  try{
    for(const width of [390,1440]){
      const p=await browser.newPage({viewport:{width,height:900}});
      const requests=[],errors=[];
      p.on('request',request=>requests.push(request.url()));
      p.on('pageerror',error=>errors.push(error.message));
      await p.goto(base+'/packet-demo/');
      const initialRequests=requests.length;
      assert.equal(await p.locator('#packet-result').isVisible(),false);
      await p.locator('[data-sample=freight]').focus();
      assert.equal(await p.locator(':focus').getAttribute('data-sample'),'freight');
      await p.keyboard.press('Enter');
      assert.match(await p.getByRole('status').innerText(),/Ready for human review/);
      assert.match(await p.locator('#packet-total').innerText(),/\$975.00/);
      await p.locator('[data-sample=invoice]').click();
      assert.match(await p.getByRole('status').innerText(),/Blocked/);
      assert.match(await p.locator('#packet-evidence').innerText(),/Second approval missing/);
      await p.locator('[data-sample=milestone]').click();
      assert.match(await p.getByRole('status').innerText(),/Blocked/);
      assert.match(await p.locator('#packet-total').innerText(),/\$700.00; expected \$675.00/);
      await p.getByText('See the fictional source').click();
      assert.match(await p.locator('#packet-source').innerText(),/SAMPLE-S01/);
      await p.getByLabel('Pick a workflow').check();
      assert.equal(await p.locator('input[type=file]').count(),0);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      assert.deepEqual(errors,[]);
      assert.ok(requests.every(url=>new URL(url).origin===base));
      assert.equal(requests.length,initialRequests,'Synthetic sample interaction must not make requests');
      await p.close();
      console.log(width+'px: samples, keyboard, checklist and no network passed');
    }
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
