// Rebuild the shared static navigation, footer, and asset URLs on all public pages.
// Node only; no new client-side rendering or production build dependency.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
const release = 'network-2026-12-combined';
const products = [
  ['/capital-operations','Capital Operations','capital'],
  ['/logistics-fleet','Logistics &amp; Fleet','logistics'],
  ['/specialist-work','Specialist Work','specialist'],
];
const routes = [['/','Home'],...products,['/pricing','Pricing'],['/intake','Build a pilot brief']];
const extraRoutes=[['/integrations','Systems'],['/trust','Trust'],['/packet-demo/','Packet walkthrough']];
const files={'/packet-demo/':'packet-demo/index.html'};
const active = (url,current)=>url===current?' aria-current="page"':'';
const anchor = (url,label,current,attrs='')=>'<a href="'+url+'"'+active(url,current)+attrs+'>'+label+'</a>';
const access = current=>{
  const product=products.find(([url])=>url===current)?.[2];
  return product?'/intake?product='+product:'/intake';
};
const accessLink = (current,label,attrs='')=>anchor(access(current),label,current,
   attrs+(current==='/pricing'?' data-estimate-link':current==='/'?' data-home-access-link':''));
const makeLinks = (current)=>routes.map(([url,label])=>url==='/intake'?accessLink(current,label):anchor(url,label,current,url==='/pricing'&&current==='/intake'?' data-intake-pricing':'')).join('');
function header(current){
  const cta=current==='/intake'?anchor('/pricing','See pricing',current,' data-intake-pricing class="bm-button bm-button-small header-primary"'):
    accessLink(current,'Build a pilot brief',' class="bm-button bm-button-small header-primary"');
  return `<header class="bm-header public-header" data-site-shell="${release}">
  <a class="bm-brand" href="/"><img src="/assets/bun-ligature.webp" alt="BUN" width="104" height="42"><span class="bm-brand-word">MANAGE</span></a>
  <nav class="bm-nav public-nav" aria-label="Primary navigation">
    <details class="product-menu">
      <summary>Products</summary>
      <div class="product-menu-panel">${products.map(([url,label])=>anchor(url,label,current)).join('')}</div>
    </details>
    ${anchor('/#platform','Examples',current)}
    ${anchor('/pricing','Pricing',current,current==='/intake'?' data-intake-pricing':'')}
    ${anchor('/#about','Company',current)}
  </nav>
  <div class="bm-header-actions">
    <details class="customer-menu"><summary>Menu</summary><nav aria-label="Mobile primary">${makeLinks(current)}</nav></details>
    ${cta}
  </div>
</header>`;
}
function footer(current){
  return `<footer class="bm-footer public-footer" id="company" data-site-shell="${release}">
  <div><span class="footer-brand">BUNMANAGE</span><span>Business Utility Network Management</span></div>
  <nav aria-label="Footer">${makeLinks(current)}${extraRoutes.map(([url,label])=>anchor(url,label,current)).join('')}</nav>
  <span>Bains Fund Management LLC · Early access</span>
</footer>`;
}
for(const [url] of [...routes,...extraRoutes]){
  const file=path.join(root,files[url] ?? (url==='/'?'index.html':url.slice(1)+'.html'));
  const original=fs.readFileSync(file,'utf8');
  if(!/<header\b[\s\S]*?<\/header>/.test(original)||!/<footer\b[\s\S]*?<\/footer>/.test(original))throw Error('Missing public shell on '+url);
  const updated=original.replace(/<header\b[\s\S]*?<\/header>/,header(url))
    .replace(/<footer\b[\s\S]*?<\/footer>/,footer(url))
    .replace(/href="\/styles\.css(?:\?[^"]*)?"/,'href="/styles.css?v='+release+'"')
    .replace(/src="\/app\.js(?:\?[^"]*)?"/,'src="/app.js?v='+release+'"');
  if(updated!==original){
    if(process.argv.includes('--check')){console.error(file+' needs the shared shell');process.exitCode=1}
    else fs.writeFileSync(file,updated);
  }
}
