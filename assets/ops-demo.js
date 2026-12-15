'use strict';
(() => {
  const view=document.querySelector('[data-ops-demo]');
  if(!view)return;
  const plans=Object.freeze({
    cash:['Financial planning','Payroll could come up $8,000 short.','Projected cash before payroll: $62,000 on hand + $24,000 in expected receipts. Payroll due: $94,000.','Ask accounts receivable to confirm the arrival date of a $14,000 invoice. If it slips, rerun the forecast before the controller approves a funding plan.','Controller'],
    invoice:['Invoicing','Three completed jobs haven’t been billed.','The jobs are marked complete and priced at $9,400 total. The billing queue has no draft invoices for them.','Draft an invoice from the work orders for each job. Flag one disputed charge for review before anything is sent.','Billing lead'],
    payment:['Payments','A supplier charge may be listed twice.','Two $3,250 entries have the same supplier, invoice number, and due date. Only one appears on the purchase order.','Recommend holding the suspected duplicate and draft a note asking accounts payable to compare both source entries. Leave the original in the review queue.','Accounts payable lead'],
    operations:['Workload planning','Tomorrow’s installation schedule is over capacity.','Five jobs need 36 technician hours. Only 28 hours are staffed, and two jobs have a flexible window.','Draft a plan to move one flexible job to Thursday and reassign another crew for four hours. Have the scheduler confirm availability before notifying customers.','Operations manager'],
    tracking:['Order tracking','A customer order is likely to miss its promised date.','A critical component is due one day after the customer’s promised ship date. There’s no confirmed alternate source.','Ask procurement to confirm the revised arrival, prepare a customer update, and route it to the account owner for review.','Account owner'],
    freight:['Freight','A late pickup could delay a load and its invoice.','The scheduled trailer is still on another route. A nearby truck is due back in time, but dispatch hasn’t confirmed it.','Draft a backup truck assignment for dispatch, prepare a revised arrival notice, and flag billing to review any resulting extra charges.','Dispatcher']
  });
  const handoffs=Object.freeze({
    cash:'Accounts receivable → Finance',
    invoice:'Service delivery → Billing',
    payment:'Purchasing → Accounts payable',
    operations:'Scheduling → Field team',
    tracking:'Procurement → Customer team',
    freight:'Dispatch → Tracking → Billing'
  });
  const el=s=>view.querySelector(s);
  const next=el('[data-ops-next]'),reset=el('[data-ops-reset]');
  const panel=el('.ops-plan'),status=el('.ops-status');
  const compare=el('[data-decision-compare]');
  const compareOptions=el('[data-decision-options]');
  const impact=el('[data-decision-impact]');
  const sample=globalThis.BunManageDecisionSamples;
  let step=0;
  const tablist=document.querySelector('[role=tablist]');
  const tabs=[...tablist.querySelectorAll('[data-stream-tab]')];
  const panels=[...document.querySelectorAll('[id^=stream-][role=tabpanel]'),document.getElementById('stream-overview')];
  const parking=document.querySelector('[data-demo-parking]');
  let active='overview';
  panels.at(-1).setAttribute('role','tabpanel');
  panels.at(-1).setAttribute('aria-labelledby','tab-overview');
  tablist.hidden=false;

  el('.ops-controls').hidden=false;

  function stage(key,alternate=false){
    const [,baseTitle,baseSignal,basePlan,owner]=plans[key];
    const scenario=sample?.compare(key,alternate);
    const fields={title:scenario?.title??baseTitle,signal:scenario?.signal??baseSignal,plan:scenario?.plan??basePlan,owner,handoff:handoffs[key]};
    for(const [id,value] of Object.entries(fields))el('[data-ops-'+id+']').textContent=value;
    impact.replaceChildren();
    if(scenario){
      const current=document.createElement('span');
      current.textContent=scenario.impact;
      impact.append(current);
      if(alternate){
        const compareTo=document.createElement('small');
        compareTo.textContent=key==='cash'
          ? 'If the invoice arrives by payroll. Without it: $8,000 shortfall.'
          : 'If dispatch confirms the nearby truck. Booked truck: 55 min late, no added dispatch cost.';
        impact.append(compareTo);
      }
    }
    step=0;panel.hidden=true;reset.hidden=true;status.textContent='';
    next.hidden=false;next.textContent='Review the action';
  }
  function setPlan(key){
    const variant=sample?.variants[key];

    compareOptions.replaceChildren();
    compare.hidden=!variant;
    if(variant){
      compare.querySelector('legend').textContent=variant.legend;
      variant.options.forEach((name,index)=>{
        const label=document.createElement('label'),input=document.createElement('input');
        input.type='radio';input.name='decision-choice';input.checked=index===0;
        input.addEventListener('change',()=>stage(key,index===1));
        label.append(input,document.createTextNode(name));compareOptions.append(label);
      });
    }
    stage(key);
  }
  function fromUrl(){
    const params=new URLSearchParams(location.search);
    const stream=params.get('stream')||params.get('demo');
    return Object.hasOwn(plans,stream)?stream:'overview';
  }
  function open(key,{historyEntry=false,focus=false}={}){
    if(key!=='overview'&&!Object.hasOwn(plans,key))key='overview';
    const option=document.getElementById('tab-'+key);
    const panel=document.getElementById('stream-'+key);
    tabs.forEach(tab=>{
      tab.setAttribute('aria-selected',String(tab===option));
      tab.tabIndex=tab===option?0:-1;
    });
    panels.forEach(p=>{p.hidden=p!==panel;});
    panel.tabIndex=0;
    if(key==='overview')parking.append(view);
    else if(key!==active||view.parentElement!==panel.querySelector('[data-demo-mount]')){
      panel.querySelector('[data-demo-mount]').append(view);
      setPlan(key);
    }
    active=key;
    if(historyEntry){
      const url=new URL(location.href);
      url.hash='';url.searchParams.delete('demo');
      if(key==='overview')url.searchParams.delete('stream');
      else url.searchParams.set('stream',key);
      if(url.href!==location.href)history.pushState(null,'',url);
    }
    if(focus)option.focus();
    if(historyEntry && window.scrollY>0)window.scrollTo({top:0,behavior:'instant'});
  }
  const plain=e=>!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&e.button===0;
  for(const tab of tabs){
    tab.addEventListener('click',e=>{
      if(!plain(e))return;
      e.preventDefault();open(tab.dataset.streamTab,{historyEntry:true,focus:true});
    });
  }
  tablist.addEventListener('keydown',e=>{
    const index=tabs.indexOf(document.activeElement);
    if(index<0)return;
    const targets={ArrowLeft:(index+tabs.length-1)%tabs.length,ArrowRight:(index+1)%tabs.length,Home:0,End:tabs.length-1};
    if(!Object.hasOwn(targets,e.key))return;
    e.preventDefault();open(tabs[targets[e.key]].dataset.streamTab,{historyEntry:true,focus:true});
  });
  for(const link of document.querySelectorAll('[data-stream-open]'))link.addEventListener('click',e=>{
    if(!plain(e))return;
    e.preventDefault();open(e.currentTarget.dataset.streamOpen,{historyEntry:true,focus:true});
  });
  window.addEventListener('popstate',()=>open(fromUrl()));
  open(fromUrl());
  if(location.hash==='#example'&&active!=='overview')view.scrollIntoView({block:'start'});
  next.addEventListener('click',()=>{
    if(step===0){
      step=1;panel.hidden=false;reset.hidden=false;next.textContent='Mark reviewed (demo)';
      status.textContent='Nothing has been sent.';
    }else{
      step=2;next.hidden=true;status.textContent='Marked reviewed in the simulation only. Nothing was sent or changed.';
      reset.focus();
    }
  });
  reset.addEventListener('click',()=>{setPlan(active);next.focus();});
})();
