/* npm install --no-save playwright axe-core; npx playwright install chromium
   node tests/customer-journeys.cjs [deployed-base-url]
   BUN_BROWSER and BUN_DEPS may point to a separate Chromium/dependencies install.
   The test checks the draft and mailto URL without launching or sending mail. */
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
const from = name => require(process.env.BUN_DEPS ? path.join(process.env.BUN_DEPS,name) : name);
const { chromium } = from('playwright');
const { routes } = require('../vercel.json');
const {execFileSync}=require('node:child_process');
execFileSync(process.execPath,[path.join(root,'scripts/sync-public-shell.cjs'),'--check']);
const productPaths = [['/capital-operations','capital'], ['/logistics-fleet','logistics'], ['/specialist-work','specialist']];
const pages = ['/', ...productPaths.map(p=>p[0]), '/pricing', '/intake'];
const widths = (process.env.BUN_WIDTHS || '320,390,768,1024,1101,1440').split(',').map(Number);
const screenshot = process.env.BUN_EVIDENCE;
const cssChecks = ['wcag2a','wcag2aa','wcag21a','wcag21aa'];
const contentTypes = {'.html':'text/html','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.txt':'text/plain','.xml':'application/xml'};
const server = http.createServer(async (req,res)=>{
  const pathname = new URL(req.url,'http://localhost').pathname;
  if(pathname==='/api/enquiry'){res.writeHead(200,{'Content-Type':'application/json'}).end('{"available":false}');return}
  const match = routes.find(r=>new RegExp('^'+r.src+'$').test(pathname));
  const file = match && pathname.replace(new RegExp('^'+match.src+'$'),match.dest);
  if (file && !file.includes('..')){
    try {
      const data = await fs.readFile(path.join(root,file));
      res.writeHead(200,{'Content-Type':contentTypes[path.extname(file)]||'application/octet-stream'}).end(data);
      return;
    } catch {}
  }
  res.writeHead(404).end('Not found');
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base = process.argv[2] || 'http://localhost:'+server.address().port;
  const browser = await chromium.launch({executablePath:process.env.BUN_BROWSER||undefined, ...(process.env.BUN_PROXY?{proxy:{server:process.env.BUN_PROXY}}:{})});
  const results = await Promise.allSettled(widths.map(async width=>{
    const ctx=await browser.newContext({viewport:{width,height:900},ignoreHTTPSErrors:process.env.BUN_IGNORE_PROXY_CERT==='1'});
    const p=await ctx.newPage();
    const errors=[];
    p.on('pageerror', e=>errors.push(e.message));
    p.on('response',r=>{if(r.status()>=400 && r.request().resourceType()!=='document' && new URL(r.url()).hostname===new URL(base).hostname)errors.push(r.status()+' '+r.url())});
    const go = async route=>{const response=await p.goto(base+route,{waitUntil:'domcontentloaded'});assert.equal(response.status(),200,route);await p.locator('h1').waitFor()};
    const click = async loc=>{await loc.click();await p.waitForLoadState('domcontentloaded');};
    const assertShell=async route=>{
      assert.equal(await p.locator('header.public-header').getAttribute('data-site-shell'),'network-2026-12-combined',route);
      assert.equal(await p.locator('footer.public-footer').getAttribute('data-site-shell'),'network-2026-12-combined',route);
      assert.equal(await p.locator('.site-nav,.nav-links,.brand-line').count(),0,route+' legacy chrome');
      assert.equal(await p.locator('body.brand-home').count(),1,route+' missing brand');
      assert.equal(await p.locator('link[href^="/styles.css"]').getAttribute('href'),'/styles.css?v=network-2026-12-combined');
      assert.equal(await p.locator('script[src^="/app.js"]').getAttribute('src'),'/app.js?v=network-2026-12-combined');
      assert.equal(await p.locator('.customer-menu nav [aria-current=page]').count(),1,route);
      const nav=await p.locator('.customer-menu nav a').evaluateAll(a=>a.map(x=>new URL(x.href).pathname));
      assert.deepEqual(nav,pages);
    };
    const slider = async(id,num)=>{await p.locator('#'+id).evaluate((e,value)=>{e.value=String(value);e.dispatchEvent(new Event('input',{bubbles:true}))},num)};
    const select = async id=>p.locator('#'+id).inputValue();
    const products = async()=>p.locator('input[name=subsystem]:checked').evaluateAll(a=>a.map(x=>x.value));
    const overflow = async label=>{
      const info=await p.evaluate(()=>({extra:document.documentElement.scrollWidth-innerWidth,off:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().height>0 && e.getBoundingClientRect().right>innerWidth+1).slice(0,8).map(e=>[e.localName,e.className,Math.round(e.getBoundingClientRect().right)])}));
      assert.ok(info.extra<=1,label+' horizontal overflow: '+JSON.stringify(info));
    };
    const scan = async label=>{
      if(![390,1440].includes(width))return;
      await p.addScriptTag({content:from('axe-core').source});
      const violations=await p.evaluate(async tags=>(await axe.run({runOnly:{type:'tag',values:tags}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>[n.target,n.failureSummary?.split('\n').at(-1)])})),cssChecks);
      assert.deepEqual(violations,[],label+' accessibility');
    };
    try{
      for(const [i,route] of pages.entries()){
        await go(route);
        await overflow(route);
        await assertShell(route);
        assert.equal(await p.locator('main').count(),1);
        assert.equal(await p.locator('h1').count(),1);
        if (screenshot && [390,1440].includes(width))await p.screenshot({path:path.join(screenshot,width+'-'+i+'.png'),fullPage:true});
        await scan(route);
        const targets=await p.locator('a[href]').evaluateAll(anchors=>anchors.map(a=>new URL(a.href)).filter(u=>u.origin===location.origin).map(u=>[u.pathname,u.hash]));
        for(const [pathname,hash] of targets){
          assert.ok([...pages,"/integrations","/trust","/packet-demo/"].includes(pathname)||/^\/examples\/(capital|logistics|specialist)-handoff\.txt$/.test(pathname),route+' has unexpected target '+pathname);
          if(hash && pathname===route)assert.ok(await p.locator(hash).count(),route+' missing '+hash);
        }
        if(i>0 && i<4){
          const room=p.locator('[data-bm-sample-room]');
          assert.match(await room.locator('.bp-state').textContent(),/Blocked/);
          const next=room.locator('[data-bp-next]');
          await next.press('Enter');
          assert.match(await room.locator('.bp-state').textContent(),/Ready for review/);
          await next.press('Enter');
          assert.ok(await room.locator('dialog').isVisible());
          await room.getByRole('button',{name:'Sample JSON',exact:true}).click();
          assert.equal(JSON.parse(await room.locator('pre').textContent()).fictional,true);
          await p.keyboard.press('Escape');
          assert.equal(await next.evaluate(e=>e===document.activeElement),true);
          const sample=await p.request.get(base+await p.locator("a[download]").getAttribute("href"));
          assert.equal(sample.status(),200);
          assert.match(await sample.text(),/BLOCKED:[\s\S]*READY FOR HANDOFF:/);
        }
      }
      await go('/');
      await p.keyboard.press('Tab');
      assert.equal(await p.locator(':focus').textContent(),'Skip to content');
      await p.keyboard.press('Enter');
      assert.equal(await p.locator(':focus').getAttribute('id'),'main');
      if(width<=1100){
        const summary=p.locator('.customer-menu summary');
        await summary.press('Enter');
        assert.ok(await p.getByRole('navigation',{name:'Mobile primary'}).getByText('Pricing').isVisible());
        await overflow('Open mobile menu');
        await summary.press('Escape');
        assert.equal(await p.locator('.customer-menu').getAttribute('open'),null);
        for(const target of pages.slice(1)){
          await go('/');
          await summary.click();
          if(screenshot && width===390 && target==='/capital-operations')await p.screenshot({path:path.join(screenshot,'390-menu.png')});
          await click(target==='/intake'?p.locator('.customer-menu nav a[data-home-access-link]'):p.locator('.customer-menu nav a[href="'+target+'"]'));
          assert.equal(new URL(p.url()).pathname,target);
          await assertShell(target);
        }
      }else{
        for(const [target] of productPaths){
          await go('/');
          await p.locator('.product-menu summary').click();
          await click(p.locator('.product-menu-panel a[href="'+target+'"]'));
          assert.equal(new URL(p.url()).pathname,target);
          await assertShell(target);
        }
        await go('/');
        await click(p.locator('.public-nav a[href="/pricing"]'));
        await assertShell('/pricing');
        await go('/');
        await click(p.locator('.header-primary'));
        await assertShell('/intake');
      }
      for(const [route,product] of productPaths){
        await go('/');
        await p.locator('[data-domain-switch="'+product+'"]').click();
        assert.equal(await p.locator('#domainLink').getAttribute('href'),route);
        assert.equal(await p.locator('[data-domain-switch="'+product+'"]').getAttribute('aria-pressed'),'true');
        assert.deepEqual(await products(),[product]);
        await click(p.locator('#domainLink'));
        assert.equal(new URL(p.url()).pathname,route);
        await click(p.locator('main a[href="/intake?product='+product+'"]').first());
        assert.equal(await select('intakePersona'),product);
        assert.deepEqual(await products(),[product]);
        await go(route);
        await click(p.locator('main a[href="/pricing?product='+product+'"]'));
        await p.waitForFunction(product=>document.querySelector('#pricingIntakeLink')?.href.includes('product='+product),product);
        await click(p.locator('#pricingIntakeLink'));
        assert.equal(await select('intakePersona'),product);
      }
      await go('/');
      await p.locator('[data-domain-switch="logistics"]').click();
      await p.locator('input[name=subsystem][value=specialist]').check();
      await slider('volumeRange',42);
      await p.locator('#currentStack').selectOption({label:'Custom internal system'});
      // At the narrowest size use the exact same Request access link from the mobile menu.
      if(width<=360)await p.locator('.customer-menu summary').click();
      await click(width<=360?p.locator('.customer-menu nav a[data-home-access-link]'):p.locator('.header-primary'));
      assert.equal(await select('intakePersona'),'logistics');
      assert.deepEqual(await products(),['logistics','specialist']);
      assert.equal(await select('volumeRange'),'42');
      assert.equal(await select('currentStack'),'Custom internal system');
      await click(p.locator('footer [data-intake-pricing]'));
      assert.equal(await select('priceVerticals'),'2');
      assert.equal(await select('priceVolume'),'42');
      assert.equal(await p.locator('#tierName').textContent(),'Growth');
      await click(p.locator('#pricingIntakeLink'));
      assert.equal(await select('intakePersona'),'logistics');
      assert.deepEqual(await products(),['logistics','specialist']);
      assert.equal(await select('volumeRange'),'42');
      assert.equal(await select('currentStack'),'Custom internal system');
      await go('/pricing?families=1&volume=0');
      assert.equal(await select('priceVolume'),'0');
      for(const [vol,tier] of [[0,'Starter'],[5,'Starter'],[6,'Growth'],[50,'Growth'],[51,'Network'],[100,'Network']]){
        await slider('priceVolume',vol);
        assert.equal(await p.locator('#tierName').textContent(),tier);
      }
      await go('/');
      const currentEstimate=p.locator('#fullPricingLink');
      await p.locator('#intakePersona').selectOption('specialist');
      assert.deepEqual(await products(),['specialist']);
      await slider('priceVerticals',2);await slider('priceVolume',51);
      await click(currentEstimate);
      assert.equal(await select('priceVolume'),'51');
      assert.equal(await select('priceVerticals'),'2');
      assert.equal(await p.locator('#tierName').textContent(),'Network');
      assert.equal(await p.locator('#tierPrice').textContent(),'$1,999');
      const estimateUrl=await p.locator('#pricingIntakeLink').getAttribute('href');
      assert.deepEqual(await p.locator('[data-estimate-link]').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),[estimateUrl,estimateUrl,estimateUrl,estimateUrl]);
      await click(p.locator('#pricingIntakeLink'));
      assert.deepEqual(await products(),['specialist']);
      assert.equal(await select('volumeRange'),'51');
      assert.ok(await p.locator('#intakeFamilyHint').isVisible());
      assert.equal(await p.locator('#prepareBrief').isEnabled(),false);
      await p.locator('#useOneFamily').click();
      assert.equal(await p.locator('#prepareBrief').isEnabled(),true);
      await p.locator('#intakePersona').selectOption('logistics');
      assert.deepEqual(await products(),['logistics']);
      await p.locator('#prepareBrief').click();
      assert.equal(await p.locator('#email').evaluate(e=>e.validity.valueMissing),false);
      assert.equal(await p.locator('#briefDraft').isVisible(),true);
      assert.match(await p.locator('#briefText').inputValue(),/pilot/);
      assert.equal(await p.locator('#sendEnquiry').isVisible(),false);
      await p.locator('#email').fill('not-an-email');
      await p.locator('#prepareBrief').click();
      assert.equal(await p.locator('#email').evaluate(e=>e.validity.typeMismatch),true);
      assert.equal(await p.locator('#briefDraft').isVisible(),false);
      await p.locator('#email').fill('qa@example.test');
      await p.locator('#currentStack').selectOption({label:'Custom internal system'});
      await p.locator('#email').press('Enter');
      await p.locator('#briefDraft').waitFor();
      const body=await p.locator('#briefText').inputValue();
      assert.match(body,/qa@example\.test/);
      assert.match(body,/Starting product: Logistics & Fleet/);
      assert.match(body,/Monthly value of work in scope: \$51M/);
      assert.match(body,/Custom internal system/);
      assert.match(body,/Network at \$1,999/);
      const mailto=new URL(await p.locator('#openBriefEmail').getAttribute('href'));
      assert.equal(mailto.pathname,'hello@bunmanage.com');
      assert.equal(mailto.searchParams.get('body'),body);
      assert.match(await p.locator('#briefStatus').textContent(),/Nothing has been sent/);
      assert.equal(new URL(p.url()).pathname,'/intake');
      await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.copiedBrief=text}}}));
      await p.locator('#copyBrief').click();
      assert.equal(await p.evaluate(()=>window.copiedBrief),body);
      await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('denied')}}}));
      await p.locator('#copyBrief').click();
      assert.equal(await p.locator('#briefText').evaluate(e=>e.selectionEnd-e.selectionStart),body.length);
      if(screenshot&&[390,1440].includes(width))await p.locator('#briefDraft').screenshot({path:path.join(screenshot,width+'-draft.png')});
      await overflow('Draft');
      await slider('volumeRange',4);
      assert.equal(await p.locator('#briefDraft').isVisible(),false);
      assert.equal(await p.locator('#openBriefEmail').getAttribute('href'),null);
      for(const [family,volume,tier] of [[1,5,'Starter'],[1,6,'Growth'],[2,5,'Growth'],[2,50,'Growth'],[2,51,'Network'],[3,1,'Network'],[1,100,'Network']]){
        await go('/pricing?families='+family+'&volume='+volume);
        assert.equal(await p.locator('#tierName').textContent(),tier);
        await click(p.locator('#pricingIntakeLink'));
        assert.equal(await p.locator('#briefTier').textContent(),tier+' estimate');
        assert.equal(await select('volumeRange'),String(volume));
        if(family===2){await p.locator('input[name=subsystem][value=logistics]').check();assert.equal(await p.locator('#prepareBrief').isEnabled(),true);}
      }
      await go('/intake?families=0&volume=101&product=toString');
      assert.deepEqual(await products(),['capital']);
      assert.equal(await select('volumeRange'),'0');
      await go('/#intake');
      await p.locator('#email').fill('qa@example.test');
      await p.locator('#prepareBrief').click();
      assert.ok(await p.locator('#briefDraft').isVisible());
      for(const asset of ['/robots.txt','/sitemap.xml','/og.svg','/assets/bun-ligature.webp','/assets/business-utility-network.webp']){
        assert.equal((await ctx.request.get(base+asset)).status(),200,asset);
      }
      const missing=await p.goto(base+'/nonexistent-customer-journey-qa',{waitUntil:'domcontentloaded'});
      assert.equal(missing.status(),404);
      assert.deepEqual(errors,[]);
      console.log(width+'px passed: six public routes, product demos, navigation, seven price cases, request draft, clipboard fallback, invalid URLs and assets');
    } catch(e){throw new Error(width+'px at '+p.url()+': '+e.stack)}
    finally{await ctx.close()}
  }));
  await browser.close();server.close();
  for(const result of results){if(result.status==='rejected'){console.error(result.reason.message);process.exitCode=1}}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
