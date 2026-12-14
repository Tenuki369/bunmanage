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
const buttons=[...document.querySelectorAll('button[data-sample]')];
buttons.forEach(button=>button.addEventListener('click',()=>{
  const packet=interpretSample(button.dataset.sample);
  if(!packet)return;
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

})();
