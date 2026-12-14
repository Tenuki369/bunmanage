const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require(process.env.BUN_PLAYWRIGHT || 'playwright');

(async () => {
  const root = path.join(__dirname, '..');
  const routes = new Map([
    ['/', 'index.html'],
    ...['intake', 'pricing', 'capital-operations', 'logistics-fleet', 'specialist-work'].map(name => ['/' + name, name + '.html']),
    ...['app.js', 'styles.css'].map(name => ['/' + name, name]),
  ]);
  const server = http.createServer(async (req, res) => {
    const route = new URL(req.url, 'http://localhost').pathname;
    const file = routes.get(route);
    if (!file) { res.writeHead(404).end(); return; }
    try {
      const body = await fs.readFile(path.join(root, file));
      const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' }[path.extname(file)];
      if (type) res.setHeader('Content-Type', type);
      res.end(body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.BUN_BROWSER || undefined });
    for (const viewport of [{width:1280,height:900},{width:390,height:844}]) {
      const p = await browser.newPage({viewport});
      const failures = [];
      p.on('pageerror', err => failures.push(err.message));
      const go = async route => { await p.goto(base + route, {waitUntil:'domcontentloaded'}); };
      const families = () => p.locator('input[name="subsystem"]:checked').evaluateAll(xs => xs.map(x=>x.value));
      const range = async (id, value) => {
        const slider = p.locator('#'+id);
        await slider.press('Home');
        for(let i=id==="priceVolume"?0:1;i<value;i++) await slider.press('ArrowRight');
      };
      for (const [count, volume, price, tier, product] of [
        [3,60,'$1,999','Network','logistics'],
        [1,5,'$399','Starter','specialist'],
        [1,6,'$999','Growth','capital'],
        [2,50,'$999','Growth','logistics'],
        [2,51,'$1,999','Network','capital'],
      ]) {
        await go('/pricing'+(product==='capital'?'':'?product='+product));
        await range('priceVerticals',count);
        await range('priceVolume',volume);
        assert.equal(await p.locator('#tierPrice').innerText(),price);
        await p.locator('#pricingIntakeLink').click();
        const url = new URL(p.url());
        assert.equal(url.pathname,'/intake');
        assert.equal(url.searchParams.get('families'),String(count));
        assert.equal(url.searchParams.get('volume'),String(volume));
        assert.equal(await p.locator('#intakePersona').inputValue(),product);
        assert.equal(await p.locator('#volumeRange').inputValue(),String(volume));
        assert.deepEqual(await families(),count===3?['capital','logistics','specialist']:[product]);
        assert.equal(await p.locator('#briefTier').textContent(),tier+' estimate');
        assert.match(await p.locator('#briefList').innerText(),new RegExp(price.replace('$','\\$')));
        assert.equal(await p.locator('#intakeFamilyHint').isVisible(),count===2);
        assert.equal(await p.locator('#prepareBrief').isEnabled(),count!==2);
        if (count===2) {
          await p.locator('input[name="subsystem"][value="specialist"]').check();
          assert.equal((await families()).length,2);
          assert.equal(await p.locator('#intakeFamilyHint').isVisible(),false);
          assert.equal(await p.locator('#prepareBrief').isEnabled(),true);
          assert.equal(await p.locator('#briefTier').textContent(),tier+' estimate');
        }
        if(count===3 && process.env.BUN_SCREEN_DIR) await p.screenshot({path:path.join(process.env.BUN_SCREEN_DIR,'bunmanage-'+viewport.width+'.png'),fullPage:true});
      }
      for (const route of ['/intake','/intake?families=0&volume=101&product=toString','/intake?families=3.0&volume=-1&product=control']) {
        await go(route);
        assert.deepEqual(await families(),['capital']);
        assert.equal(await p.locator('#volumeRange').inputValue(),'0');
        assert.equal(await p.locator('#briefTier').textContent(),'Starter estimate');
        assert.equal(await p.locator('#prepareBrief').isEnabled(),true);
      }
      for (const [route, product] of [['/capital-operations','capital'],['/logistics-fleet','logistics'],['/specialist-work','specialist']]) {
        await go(route);
        await p.locator('a[href="/pricing?product='+product+'"]').first().click();
        await p.locator('#pricingIntakeLink').click();
        assert.equal(await p.locator('#intakePersona').inputValue(),product);
      }
      await go('/');
      assert.deepEqual(await families(),['capital']);
      assert.deepEqual(failures,[]);
      console.log(viewport.width+'px: pricing, intake, invalid/default links, and product paths passed.');
      await p.close();
    }
  } finally {
    if (browser) await browser.close();
    server.close();
  }
})().catch(err => {console.error(err);process.exitCode=1;});
