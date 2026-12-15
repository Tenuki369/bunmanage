(() => {
'use strict';
const get=id=>document.getElementById(id);
const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const format=cents=>money.format(cents/100);
function setList(id,items){
  get(id).replaceChildren(...items.map(item=>{
    const li=document.createElement('li');
    li.textContent=item;
    return li;
  }));
}
let active;
const buttons=[...document.querySelectorAll('button[data-sample]')];
buttons.forEach(button=>button.addEventListener('click',()=>{
  const packet=interpretSample(button.dataset.sample);
  if(!packet)return;
  active={fictional:true,...packet};
  get('export-status').textContent='';
  get('export-text').hidden=true;
  for(const b of buttons)b.setAttribute('aria-pressed',String(b===button));
  const state=packet.state==='blocked'?'Blocked in the example':'Ready for human review in the example';
  get('packet-title').textContent=packet.reference;
  get('packet-owner').textContent='Decision owner: '+packet.decisionOwner;
  setList('packet-lines',packet.lines.map(line=>line.label+': '+format(line.cents)));
  get('packet-total').textContent='Extracted '+format(packet.totalCents)+'; expected '+format(packet.expectedCents)+'.';
  get('packet-evidence').textContent=packet.evidence;
  setList('packet-checks',packet.checks.map(check=>check.label+': '+(check.documented?'documented in sample':'needs review')));
  get('packet-source').textContent=packet.source;
  get('packet-result').hidden=false;
  get('packet-status').textContent=packet.reference+': '+state+'.';
}));
function sampleJson(){return JSON.stringify(active,null,2)+'\n';}
function download(data,type,ext){
  if(!active)return;
  const url=URL.createObjectURL(new Blob([data],{type}));
  const link=document.createElement('a');
  link.href=url;link.download='bunmanage-fictional-sample.'+ext;
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
get('copy-sample').addEventListener('click',async()=>{
  if(!active)return;
  try{await navigator.clipboard.writeText(sampleJson());get('export-status').textContent='Sample JSON copied.';}
  catch{const text=get('export-text');text.hidden=false;text.value=sampleJson();text.focus();text.select();get('export-status').textContent='Select and copy the sample JSON.';}
});
get('save-json').addEventListener('click',()=>{if(active)download(sampleJson(),'application/json','json');});
get('save-csv').addEventListener('click',()=>{
  if(!active)return;
  const quote=value=>'"'+String(value).replace(/"/g,'""')+'"';
  const lines=[['fictional','reference','status','owner','line_item','amount_usd'],...active.lines.map(line=>['true',active.reference,active.state,active.decisionOwner,line.label,(line.cents/100).toFixed(2)])];
  download(lines.map(line=>line.map(quote).join(',')).join('\r\n')+'\r\n','text/csv','csv');
});
const workflow=new URLSearchParams(location.search).get('workflow');
const initial={logistics:'freight',capital:'invoice',specialist:'milestone'};
if(Object.hasOwn(initial,workflow))buttons.find(button=>button.dataset.sample===initial[workflow])?.click();
})();
