'use strict';

const productData={
  capital:{
    label:'Capital Operations',
    mode:'Capital Operations',
    brief:'Capital Operations Pilot',
    summary:'Capital Operations keeps requests, approvals, bank references, and reconciliation on one accountable record.',
    route:'/capital-operations',
    heroTitle:'Money has to explain itself.',
    heroCopy:'Start with the Money Room when approvals, settlement, reconciliation, and close evidence are the daily drag. BunManage turns each money movement into a receipt chain.',
    heroMetrics:['42','Approval records waiting for owner action','$1.8M','Settlement value held behind proof','0','Target unmatched exports after rollout'],
    metrics:['42','Open approvals','$1.8M','Pending settlement','0','Unmatched exports'],
    records:[
      {title:'Vendor payout approval',body:'Docs verified. Waiting on controller approval before release.',status:'Approval',risk:'High',owner:'Controller',receipt:'policy_check.passed',next:'Approve or return for more evidence',desk:'Approval Desk'},
      {title:'Client invoice reconciliation',body:'Three payments matched to ledger entries and ready for close export.',status:'Matched',risk:'Ready',owner:'Finance Ops',receipt:'match_state.ready',next:'Include in close packet',desk:'Match Drawer'},
      {title:'Entity transfer review',body:'Banking reference attached and counterparty evidence retained for audit.',status:'Review',risk:'Today',owner:'Treasury',receipt:'entity_transfer.review',next:'Second approval required',desk:'Close Packet'}
    ]
  },
  logistics:{
    label:'Logistics & Fleet',
    mode:'Logistics & Fleet',
    brief:'Logistics & Fleet Pilot',
    summary:'Logistics & Fleet connects dispatch, delivery evidence, exceptions, billing, and carrier settlement.',
    route:'/logistics-fleet',
    heroTitle:'Freight has to become billable.',
    heroCopy:'Start with the Move Room when dispatch truth and invoice truth keep separating. BunManage keeps load state, carrier proof, exception owner, and settlement handoff in one receipt chain.',
    heroMetrics:['18','Load exceptions with named owners','96.4%','Target lane compliance after proof capture','<24h','Exception review target for pilot lanes'],
    metrics:['18','Active exceptions','96.4%','Target lane compliance','7','Carrier scorecards due'],
    records:[
      {title:'Load BM-2841 exception',body:'Late document uploaded by carrier and assigned before billing handoff.',status:'Exception',risk:'Owner',owner:'Dispatch Lead',receipt:'load_receipt.exception',next:'Confirm POD and release billing packet',desk:'Exception Desk'},
      {title:'Lane margin review',body:'Fuel variance and accessorial note attached to settlement context.',status:'Margin',risk:'Review',owner:'Lane Manager',receipt:'margin_signal.attached',next:'Approve margin adjustment',desk:'Carrier Receipt'},
      {title:'Asset status update',body:'Delivery event confirmed and ready to become invoice context.',status:'Closed',risk:'Ready',owner:'Billing Ops',receipt:'load_receipt.ready',next:'Send to settlement packet',desk:'Settlement Packet'}
    ]
  },
  specialist:{
    label:'Specialist Work',
    mode:'Specialist Work',
    brief:'Specialist Work Pilot',
    summary:'Specialist Work keeps scope, delivery evidence, client acceptance, revisions, and release conditions together.',
    route:'/specialist-work',
    heroTitle:'Done has to prove itself.',
    heroCopy:'Start with the Make Room when scope, acceptance, and payout live in different stories. BunManage binds milestone evidence to client decision and release gates.',
    heroMetrics:['11','Milestones waiting on client decision','$420K','Payout value gated behind acceptance','5','Proof packets needing review'],
    metrics:['11','Milestones in review','$420K','Payouts gated','5','Client approvals needed'],
    records:[
      {title:'Advisory milestone approval',body:'Evidence packet attached and client review state captured.',status:'Milestone',risk:'Review',owner:'Client Sponsor',receipt:'milestone_evidence.sent',next:'Accept or request revision',desk:'Evidence Room'},
      {title:'Escrow release condition',body:'Scope completion awaiting second approval before funds can release.',status:'Payout',risk:'Blocked',owner:'Engagement Lead',receipt:'release_gate.blocked',next:'Resolve missing approval',desk:'Release Gate'},
      {title:'Specialist onboarding',body:'W-9 and contract records synced to engagement receipt.',status:'Complete',risk:'Ready',owner:'Ops Admin',receipt:'specialist.ready',next:'Open milestone room',desk:'Client Record'}
    ]
  },
  control:{
    label:'Risk Rail',
    mode:'Control mode',
    brief:'Control Review',
    heroTitle:'Risk needs one place to land.',
    heroCopy:'Use the Risk Rail when exceptions, missing proof, and policy breaks cut across rooms. BunManage turns loose operational risk into named work.',
    heroMetrics:['7','Cross-room exceptions open','3','Release gates blocked','100%','Receipts keep owner and source proof'],
    metrics:['7','Open control issues','3','Blocked releases','100%','Owner assignment target'],
    records:[
      {title:'Missing proof sweep',body:'Records with release pressure but incomplete source evidence.',status:'Review',risk:'High',owner:'Control Lead',receipt:'control_sweep.open',next:'Collect proof or block release',desk:'Risk Rail'},
      {title:'Duplicate reference alert',body:'Potential reused bank reference found across two payout requests.',status:'Exception',risk:'High',owner:'Controller',receipt:'duplicate_ref.flagged',next:'Verify counterparty and account',desk:'Policy Watch'},
      {title:'Aging exception queue',body:'Freight and capital records over target review window.',status:'Review',risk:'Owner',owner:'Ops Lead',receipt:'aging_queue.ready',next:'Assign room owners',desk:'Exception Aging'}
    ]
  }
};

const intakeProducts=['capital','logistics','specialist'];
let pendingFamilyCount=0;
let previousPersona='capital';
let deliveryDraft=null;
let deliveryConfig=null;
let challengeScript=null;
let challengeId=null;
let sending=false;

const get=id=>document.getElementById(id);
const fields=()=>[...document.querySelectorAll('input[name="subsystem"]')];
function syncPrimaryProduct(){
  const persona=get('intakePersona')?.value;
  if(!persona)return;
  const inputs=fields();
  const next=inputs.find(input=>input.value===persona);
  if(!next)return;
  if(!next.checked){
    const previous=inputs.find(input=>input.value===previousPersona);
    if(previous)previous.checked=false;
    next.checked=true;
  }
  inputs.forEach(input=>{input.disabled=input===next});
  previousPersona=persona;
}
function clearDraft(){
  const draft=get('briefDraft');
  if(!draft || draft.hidden)return;
  draft.hidden=true;
  deliveryDraft=null;
  if(challengeId!==null){window.turnstile?.remove(challengeId);challengeId=null}
  get('briefText').value='';
  get('openBriefEmail').removeAttribute('href');
  setText('briefStatus','Your answers changed. Prepare the brief again for an updated draft.');
}
function intakeProduct(value){return intakeProducts.includes(value) ? value : null}
function queryInteger(params,key,max){
  const value=params.get(key);
  return /^[1-9][0-9]*$/.test(value ?? '') && Number(value)<=max ? Number(value) : null;
}

function dollars(value){return value>=100?'$100M+':'$'+value+'M'}
function tierFor(verticals,volume){
  if(verticals>=3 || volume>50)return {name:'Network',price:'$1,999',standard:'$2,499',note:'Network fits all three product families or routed volume above $50M, with rollout planning and dedicated implementation support.'};
  if(verticals>=2 || volume>5)return {name:'Growth',price:'$999',standard:'$1,249',note:'Growth fits two active product families or routed volume above $5M, with cross-product records and priority mapping.'};
  return {name:'Starter',price:'$399',standard:'$499',note:'Starter fits one product family and up to $5M in routed monthly volume.'};
}
function setText(id,value){const node=document.getElementById(id);if(node)node.textContent=value}
function statusClass(value){return 'status-'+String(value || '').toLowerCase().replace(/[^a-z0-9]+/g,'-')}
function selectedSubsystems(){
  return [...document.querySelectorAll('input[name="subsystem"]')].filter(input=>input.checked).map(input=>input.value);
}
function renderDrawer(record){
  if(!record)return;
  setText('drawerLabel',record.desk);
  setText('drawerTitle',record.title);
  setText('drawerBody',record.body);
  setText('drawerOwner',record.owner);
  setText('drawerReceipt',record.receipt);
  setText('drawerNext',record.next);
}
function renderWorkspace(product){
  const data=productData[product] || productData.capital;
  setText('modeChip',data.mode);
  setText('workspaceMetricOne',data.metrics[0]);setText('workspaceMetricOneLabel',data.metrics[1]);
  setText('workspaceMetricTwo',data.metrics[2]);setText('workspaceMetricTwoLabel',data.metrics[3]);
  setText('workspaceMetricThree',data.metrics[4]);setText('workspaceMetricThreeLabel',data.metrics[5]);
  const records=document.getElementById('records');
  if(records){
    records.innerHTML=data.records.map((row,index)=>'<button class="record'+(index===0?' active':'')+'" type="button" aria-controls="recordDrawer" aria-pressed="'+(index===0)+'" data-record-index="'+index+'"><div><strong>'+row.title+'</strong><small>'+row.body+'</small></div><span class="status-badge '+statusClass(row.status)+'">'+row.status+'</span><span class="status-badge '+statusClass(row.risk)+'">'+row.risk+'</span></button>').join('');
    records.querySelectorAll('.record').forEach(button=>{
      button.addEventListener('click',()=>{
        records.querySelectorAll('.record').forEach(item=>{item.classList.toggle('active',item===button);item.setAttribute('aria-pressed',String(item===button))});
        renderDrawer(data.records[Number(button.dataset.recordIndex)]);
      });
    });
    renderDrawer(data.records[0]);
  }
}
function setDomain(product){
  const data=productData[product] || productData.capital;
  setText('heroTitle',data.heroTitle);
  setText('heroCopy',data.heroCopy);
  setText('heroMetricOne',data.heroMetrics[0]);setText('heroMetricOneLabel',data.heroMetrics[1]);
  setText('heroMetricTwo',data.heroMetrics[2]);setText('heroMetricTwoLabel',data.heroMetrics[3]);
  setText('heroMetricThree',data.heroMetrics[4]);setText('heroMetricThreeLabel',data.heroMetrics[5]);
  document.querySelectorAll('[data-domain-switch]').forEach(button=>{
    const selected=button.dataset.domainSwitch===product;
    button.classList.toggle('active',selected);
    button.setAttribute('aria-pressed',String(selected));
  });
  document.querySelectorAll('[data-room-card]').forEach(card=>card.classList.toggle('active',card.dataset.roomCard===product));
  document.querySelectorAll('[data-plane]').forEach(plane=>plane.classList.toggle('active',plane.dataset.plane===product));
  document.querySelectorAll('[data-workspace-product]').forEach(button=>button.classList.toggle('active',button.dataset.workspaceProduct===product));
  const intakePersona=document.getElementById('intakePersona');
  if(intakePersona && intakeProduct(product)){
    intakePersona.value=product;
    syncPrimaryProduct();
  }
  setText('domainSummary',data.summary || data.heroCopy);
  const domainLink=document.getElementById('domainLink');
  if(domainLink && data.route){domainLink.href=data.route;domainLink.innerHTML='Explore '+data.label+' <span aria-hidden="true">→</span>'}
  renderWorkspace(product);
  updateIntake();
}
function syncPricing(verticals,volume){
  const tier=tierFor(verticals,volume);
  setText('priceVerticalsValue',String(verticals));
  setText('priceVolumeValue',dollars(volume));
  get('priceVolume')?.setAttribute('aria-valuetext',volume===100?'100 million dollars or more':volume+' million dollars');
  get('priceVerticals')?.setAttribute('aria-valuetext',verticals+(verticals===1?' product family':' product families'));
  setText('tierName',tier.name);
  setText('tierPrice',tier.price);
  setText('tierStandard',tier.standard);
  setText('tierNote',tier.note);
  const handoff=document.getElementById('pricingIntakeLink');
  if(handoff){
    const origin=new URLSearchParams(window.location.search);
    const params=new URLSearchParams({families:String(verticals),volume:String(volume)});
    const product=intakeProduct(get('intakePersona')?.value || origin.get('product'));
    if(product)params.set('product',product);
    const intakeUrl='/intake?'+params.toString();
    handoff.href=intakeUrl;
    document.querySelectorAll('[data-estimate-link]').forEach(link=>{link.href=intakeUrl});
    handoff.removeAttribute('aria-disabled');
    const fullPricing=get('fullPricingLink');
    if(fullPricing)fullPricing.href='/pricing?'+params.toString();
  }
  const one=document.getElementById('unlockOne');
  const two=document.getElementById('unlockTwo');
  const three=document.getElementById('unlockThree');
  if(one)one.classList.toggle('active',verticals>=1);
  if(two)two.classList.toggle('active',verticals>=2 || volume>5);
  if(three)three.classList.toggle('active',verticals>=3 || volume>50);
}
function updatePricing(){
  const priceVerticals=document.getElementById('priceVerticals');
  const priceVolume=document.getElementById('priceVolume');
  if(!priceVerticals || !priceVolume)return;
  syncPricing(Number(priceVerticals.value),Number(priceVolume.value));
}
function updateIntake(){
  const intakePersona=document.getElementById('intakePersona');
  const volumeRange=document.getElementById('volumeRange');
  const currentStack=document.getElementById('currentStack');
  if(!intakePersona || !volumeRange || !currentStack)return;
  const persona=intakePersona.value;
  const subs=selectedSubsystems();
  const needsAnotherFamily=pendingFamilyCount>subs.length;
  const verticalCount=Math.max(1,pendingFamilyCount,subs.length);
  const hint=document.getElementById('intakeFamilyHint');
  const prepare=document.getElementById('prepareBrief');
  if(hint)hint.hidden=!needsAnotherFamily;
  if(prepare)prepare.disabled=needsAnotherFamily;
  clearDraft();
  const volume=Number(volumeRange.value);
  const tier=tierFor(verticalCount,volume);
  setText('volumeValue',dollars(volume));
  volumeRange.setAttribute('aria-valuetext',volume===100?'100 million dollars or more':volume+' million dollars');
  setText('briefTitle',(productData[persona] || productData.capital).brief);
  setText('briefTier',tier.name+' fit');
  const briefList=document.getElementById('briefList');
  if(briefList){
    briefList.innerHTML=[
      'Starting product: '+(productData[persona] || productData.capital).label,
      'Products sharing context: '+subs.map(s=>(productData[s] || productData.capital).label).join(', ')+(needsAnotherFamily ? ' (choose one more)' : ''),
      'Monthly routed volume: '+dollars(volume),
      'Current system: '+currentStack.value,
      'Recommended tier: '+tier.name+' at '+tier.price+' / mo launch'
    ].map(item=>'<li>'+item+'</li>').join('');
  }
  if(document.body.dataset.product==='capital' && document.querySelector('[data-domain-switch]')){
    const params=new URLSearchParams({product:persona,products:subs.join(','),volume:String(volume),stack:String(currentStack.selectedIndex)});
    document.querySelectorAll('[data-home-access-link]').forEach(link=>{link.href='/intake?'+params.toString()});
  }
  updatePricing();
}
function initPricingFromQuery(){
  if(get('intakeForm'))return;
  const params=new URLSearchParams(location.search);
  const families=queryInteger(params,'families',3);
  const volume=queryInteger(params,'volume',100);
  if(families!==null && get('priceVerticals'))get('priceVerticals').value=String(families);
  if(volume!==null && get('priceVolume'))get('priceVolume').value=String(volume);
}
function initIntakeFromQuery(){
  const intakePersona=document.getElementById('intakePersona');
  if(!intakePersona)return;
  const params=new URLSearchParams(window.location.search);
  const product=intakeProduct(params.get('product'));
  const intakeInputs=[...document.querySelectorAll('input[name="subsystem"]')];
  if(product)intakePersona.value=product;
  const hint=document.getElementById('intakeFamilyHint');
  const families=hint ? queryInteger(params,'families',3) : null;
  const volume=hint ? queryInteger(params,'volume',100) : null;
  const range=document.getElementById('volumeRange');
  if(volume!==null && range)range.value=String(volume);
  const exact=(params.get('products')||'').split(',');
  const exactProducts=hint && product && exact.length<=3 && new Set(exact).size===exact.length
    && exact.every(intakeProduct) && exact.includes(product) ? exact : null;
  const stackIndex=params.get('stack');
  const currentStack=get('currentStack');
  if(hint && currentStack && /^[0-3]$/.test(stackIndex??''))currentStack.selectedIndex=Number(stackIndex);
  if(product || families!==null){
    intakeInputs.forEach(input=>{input.checked=exactProducts ? exactProducts.includes(input.value) : families===3 || input.value===intakePersona.value});
  }
  pendingFamilyCount=!exactProducts && families===2 ? 2 : 0;
  syncPrimaryProduct();
}
function prepareBrief(event){
  event.preventDefault();
  const intakePersona=document.getElementById('intakePersona');
  const volumeRange=document.getElementById('volumeRange');
  const currentStack=document.getElementById('currentStack');
  const email=document.getElementById('email');
  if(!intakePersona || !volumeRange || !currentStack || !event.currentTarget.reportValidity())return;
  const subs=selectedSubsystems();
  const volume=Number(volumeRange.value);
  if(sending || pendingFamilyCount>subs.length)return;
  const tier=tierFor(Math.max(1,subs.length),volume);
  const body=[
    'Hi BunManage team,',
    '',
    'I built a BunManage access brief from the public intake.',
    '',
    'Email: '+(email ? email.value : ''),
    'Starting product: '+(productData[intakePersona.value] || productData.capital).label,
    'Products sharing context: '+subs.map(s=>(productData[s] || productData.capital).label).join(', '),
    'Monthly routed volume: '+dollars(volume),
    'Current system: '+currentStack.value,
    'Recommended tier: '+tier.name+' at '+tier.price+' / mo launch',
    '',
    'Please follow up with founding customer access.'
  ].join('\n');
  get('briefText').value=body;
  get('openBriefEmail').href='mailto:hello@bunmanage.com?subject='+encodeURIComponent('Early Access Configuration - BunManage')+'&body='+encodeURIComponent(body);
  get('briefDraft').hidden=false;
  get('sendEnquiry').hidden=true;
  setText('draftInstructions','Nothing has been sent. Open a draft in your email app, or copy it into webmail for hello@bunmanage.com.');
  if(window.crypto?.randomUUID){
    const fields={email:email.value,product:intakePersona.value,products:subs,stack:currentStack.value,volume};
    const prior=deliveryDraft;
    deliveryDraft={fields,requestId:JSON.stringify(prior?.fields)===JSON.stringify(fields)?prior.requestId:crypto.randomUUID()};
    const currentDraft=deliveryDraft;
    loadDeliveryConfig().then(config=>{
      if(!config?.available || currentDraft!==deliveryDraft || get('briefDraft').hidden)return;
      get('sendEnquiry').hidden=false;
      setText('draftInstructions','Nothing has been sent. Send this request here, or use the email and copy options below.');
    });
  }
  setText('briefStatus','Your draft is ready. Nothing has been sent.');
  get('openBriefEmail').focus();
}
function loadDeliveryConfig(){
  if(!deliveryConfig){
    deliveryConfig=fetch('/api/enquiry',{headers:{Accept:'application/json'},cache:'no-store',signal:AbortSignal.timeout(6000)})
      .then(response=>response.ok?response.json():null)
      .catch(()=>null);
  }
  return deliveryConfig;
}
function loadChallenge(){
  if(window.turnstile)return Promise.resolve(window.turnstile);
  if(!challengeScript){
    challengeScript=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async=true;
      const timer=setTimeout(()=>{script.remove();reject(new Error('verification_timeout'))},10000);
      script.onload=()=>{clearTimeout(timer);window.turnstile?resolve(window.turnstile):reject(new Error('verification_unavailable'))};
      script.onerror=()=>{clearTimeout(timer);script.remove();reject(new Error('verification_unavailable'))};
      document.head.append(script);
    }).catch(error=>{challengeScript=null;throw error});
  }
  return challengeScript;
}
function sendEnquiry(){
  if(sending || !deliveryDraft)return;
  const draft=deliveryDraft;
  const button=get('sendEnquiry');
  const controls=[...get('intakeForm').elements];
  const disabled=controls.map(control=>control.disabled);
  controls.forEach(control=>{control.disabled=true});
  button.disabled=true;
  sending=true;
  let finished=false;
  let requested=false;
  const finish=(status,submitted=false)=>{
    if(finished)return;
    finished=true;
    sending=false;
    controls.forEach((control,index)=>{control.disabled=disabled[index]});
    button.disabled=false;
    if(challengeId!==null){window.turnstile?.remove(challengeId);challengeId=null}
    if(submitted){
      deliveryDraft=null;
      get('briefDraft').hidden=true;
      get('briefText').value='';
      get('openBriefEmail').removeAttribute('href');
      get('sendEnquiry').hidden=true;
    }
    setText('briefStatus',status);
    get('briefStatus').focus();
  };
  setText('briefStatus','Starting the spam check. Complete it if prompted.');
  Promise.all([loadDeliveryConfig(),loadChallenge()]).then(([config,widget])=>{
    if(!config?.available || !config.siteKey)throw Error('disabled');
    challengeId=widget.render('#enquiryChallenge',{
      sitekey:config.siteKey, action:'send_enquiry', appearance:'interaction-only',
      callback:async token=>{
        if(finished || requested)return;
        requested=true;
        setText('briefStatus','Sending your enquiry…');
        try{
          const response=await fetch('/api/enquiry',{
            method:'POST',
            headers:{'Content-Type':'application/json',Accept:'application/json'},
            body:JSON.stringify({...draft.fields,requestId:draft.requestId,token,website:get('enquiryWebsite').value}),
            signal:AbortSignal.timeout(14000),
          });
          const result=await response.json();
          if(response.status===202 && result.accepted===true && result.reference===draft.requestId){
            finish('Request submitted. Reference: '+result.reference+'.',true);
          }else{
            finish('We couldn’t confirm submission. Try again, or use the email options below.');
          }
        }catch{finish('We couldn’t confirm submission. Try again, or use the email options below.')}
      },
      'error-callback':()=>{if(!requested)finish('The spam check couldn’t load. Try again or use the email options below.')},
      'expired-callback':()=>{if(!requested)finish('The spam check expired. Try again or use the email options below.')},
      'timeout-callback':()=>{if(!requested)finish('The spam check timed out. Try again or use the email options below.')},
    });
  }).catch(()=>finish('The spam check couldn’t load. Try again or use the email options below.'));
}
async function copyBrief(){
  const field=get('briefText');
  try{
    await navigator.clipboard.writeText(field.value);
    setText('briefStatus','Brief copied. Paste it into your email and send it when ready.');
  }catch{
    field.focus();
    field.select();
    setText('briefStatus','Select and copy the email body, then paste it into your email.');
  }
}
function init(){
  document.querySelectorAll('[data-domain-switch]').forEach(button=>{
    button.addEventListener('click',()=>setDomain(button.dataset.domainSwitch));
  });
  document.querySelectorAll('[data-workspace-product]').forEach(button=>{
    button.addEventListener('click',()=>{
      const product=button.dataset.workspaceProduct;
      if(productData[product])setDomain(product);
    });
  });
  document.querySelectorAll('input[name="subsystem"]').forEach(input=>{
    input.addEventListener('change',()=>{
      const count=selectedSubsystems().length;
      if(count===0)input.checked=true;
      if(pendingFamilyCount && count>=pendingFamilyCount)pendingFamilyCount=0;
      updateIntake();
    });
  });
  const intakePersona=get('intakePersona');
  if(intakePersona)intakePersona.addEventListener('change',()=>{syncPrimaryProduct();updateIntake()});
  const volumeRange=document.getElementById('volumeRange');
  if(volumeRange)volumeRange.addEventListener('input',updateIntake);
  const currentStack=document.getElementById('currentStack');
  if(currentStack)currentStack.addEventListener('change',updateIntake);
  const priceVerticals=document.getElementById('priceVerticals');
  if(priceVerticals)priceVerticals.addEventListener('input',updatePricing);
  const priceVolume=document.getElementById('priceVolume');
  if(priceVolume)priceVolume.addEventListener('input',updatePricing);
  get('intakeForm')?.addEventListener('submit',prepareBrief);
  get('copyBrief')?.addEventListener('click',copyBrief);
  get('sendEnquiry')?.addEventListener('click',sendEnquiry);
  get('email')?.addEventListener('input',clearDraft);
  get('useOneFamily')?.addEventListener('click',()=>{pendingFamilyCount=0;updateIntake();get('prepareBrief')?.focus()});
  document.querySelectorAll('.customer-menu,.product-menu').forEach(menu=>{
    const close=()=>{menu.open=false};
    menu.addEventListener('keydown',event=>{if(event.key==='Escape' && menu.open){event.preventDefault();close();menu.querySelector('summary').focus()}});
    menu.addEventListener('click',event=>{if(event.target.closest('a'))close()});
    document.addEventListener('click',event=>{if(menu.open && !menu.contains(event.target))close()});
  });
  initPricingFromQuery();
  initIntakeFromQuery();
  const startingProduct=document.body.dataset.product || 'capital';
  if(document.querySelector('[data-domain-switch]'))setDomain(startingProduct);
  else renderWorkspace(startingProduct);
  updateIntake();
  updatePricing();
}
document.addEventListener('DOMContentLoaded',init);
