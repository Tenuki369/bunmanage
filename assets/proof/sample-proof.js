(() => {
  'use strict';
  const rooms = {
    capital: { name:'Money Room', id:'SAMPLE-CAP-1', owner:'Controller', missing:'Budget-owner approval', evidence:'Illustrative invoice and cost center', next:'Send the proposed approval record to Finance for human review.' },
    logistics: { name:'Move Room', id:'SAMPLE-BM-2841', owner:'Dispatch lead', missing:'Signed proof of delivery', evidence:'Illustrative rate confirmation and delivery notes', next:'Share the billing handoff with the billing team in its existing system.' },
    specialist: { name:'Make Room', id:'SAMPLE-MAKE-1', owner:'Client sponsor', missing:'Milestone acceptance', evidence:'Illustrative scope and deliverable notes', next:'Ask Finance to review the acceptance record; no payout was initiated.' }
  };
  const roman = ['Blocked','Ready for review','Sample packet generated'];
  const csvCell = value => '"' + String(value).replaceAll('"','""') + '"';
  function mount(root, key) {
    const room = rooms[key];
    if (!room) return;
    let step = 0;
    root.classList.add('bp');
    root.innerHTML = `<p class="bp-note">Fictional walkthrough. No documents are verified, systems connected, or funds moved.</p>
      <h3></h3><p class="bp-state" role="status"></p><p class="bp-detail"></p>
      <div class="bp-actions"><button type="button" data-bp-next>Attach sample evidence</button><button type="button" data-bp-reset hidden>Reset sample</button></div>
      <dialog class="bp-dialog" aria-label="Fictional sample packet"><form method="dialog"><button autofocus>Close sample packet</button></form>
      <h3>Sample packet</h3><div class="bp-actions"><button type="button" data-format="trail" aria-pressed="true">Sample review trail</button><button type="button" data-format="json" aria-pressed="false">Sample JSON</button><button type="button" data-format="csv" aria-pressed="false">Sample CSV</button></div>
      <ol class="bp-trail"></ol><pre hidden tabindex="0"></pre><div class="bp-actions"><button data-download="json" type="button">Download sample JSON</button><button data-download="csv" type="button">Download sample CSV</button><button data-copy type="button">Copy sample JSON</button></div><p role="status" class="bp-copy-result"></p></dialog>`;
    const q = selector => root.querySelector(selector);
    const next = q('[data-bp-next]'), reset=q('[data-bp-reset]'), dialog=q('dialog'), pre=q('pre'), trail=q('ol');
    q('h3').textContent = room.name + ' sample';
    const packet={fictional:true,reference:room.id,vertical:key,state:'sample_packet_generated',decisionOwner:room.owner,evidence:[{label:room.evidence,present:true},{label:room.missing,present:true}],rules:[{id:'sample-required-evidence',label:'Check sample evidence',outcome:'documented',note:'Fictional input; no independent verification.'}],nextStep:room.next};
    const formats={json:JSON.stringify(packet,null,2),csv:['fictional,reference,vertical,decision_owner,evidence,next_step','true,'+[room.id,key,room.owner,room.evidence+'; '+room.missing,room.next].map(csvCell).join(',')].join('\r\n')};
    [room.missing+' was missing.',room.missing+' was marked present in this sample.',room.next].forEach(text=>{const li=document.createElement('li');li.textContent=text;trail.append(li)});
    function render(){
      q('.bp-state').textContent=roman[step]+' (sample)';
      q('.bp-detail').textContent=[room.missing+' is missing. Owner: '+room.owner+'.','Sample evidence was added. '+room.owner+' still decides whether to proceed.',room.next][step];
      next.textContent=['Attach sample evidence','Generate sample packet','Reopen sample packet'][step];
      reset.hidden=step===0;
    }
    function show(mode){
      const plain=mode!=='trail';
      trail.hidden=plain;pre.hidden=!plain;pre.textContent=plain?formats[mode]:'';
      root.querySelectorAll('[data-format]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.format===mode)));
      q('[data-copy]').dataset.copy=mode==='csv'?'csv':'json';
      q('[data-copy]').textContent=mode==='csv'?'Copy sample CSV':'Copy sample JSON';
      q('.bp-copy-result').textContent='';
    }
    next.addEventListener('click',()=>{step=Math.min(2,step+1);render();if(step===2){show('trail');dialog.showModal()}});
    dialog.addEventListener('close',()=>next.focus());
    reset.addEventListener('click',()=>{step=0;render();next.focus()});
    root.querySelectorAll('[data-format]').forEach(btn=>btn.addEventListener('click',()=>show(btn.dataset.format)));
    root.querySelectorAll('[data-download]').forEach(btn=>btn.addEventListener('click',()=>{
      const ext=btn.dataset.download,url=URL.createObjectURL(new Blob([formats[ext]],{type: ext==='json'?'application/json':'text/csv'}));
      const link=document.createElement('a');link.href=url;link.download='bunmanage-fictional-'+key+'.'+ext;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }));
    q('[data-copy]').addEventListener('click',async ()=>{
      const mode=q('[data-copy]').dataset.copy;
      try{await navigator.clipboard.writeText(formats[mode]);q('.bp-copy-result').textContent='Sample copied.'}
      catch{show(mode);pre.focus();q('.bp-copy-result').textContent='Clipboard unavailable. Select the text or use Download.'}
    });
    render();
  }
  function cross(root){
    root.classList.add('bp');
    root.innerHTML='<h3>Cross-room sample</h3><label>Fictional workflow <select><option value="logistics">Freight → Finance</option><option value="specialist">Specialist → Finance</option></select></label><p role="status"></p>';
    const select=root.querySelector('select'), status=root.querySelector('[role=status]');
    const render=()=>{const room=rooms[select.value];status.textContent=room.owner+' supplies '+room.missing.toLowerCase()+'. Finance reviews the handoff in its existing system. Nothing is sent by this demo.'};
    select.addEventListener('change',render);render();
  }
  function estimate(root){
    root.classList.add('bp');
    root.innerHTML='<h3>Estimate time spent on follow-ups</h3><p>Hypothetical scenario only. Enter your own assumptions; this is not a BunManage performance claim.</p><form><label>Handoffs per month <input name="count" type="number" min="0" max="1000000" step="1" required></label> <label>Follow-up minutes per handoff <input name="minutes" type="number" min="0" max="1440" step="any" required></label> <label>Assumed percentage of follow-up avoided <input name="pct" type="number" min="0" max="100" step="any" required></label> <button>Calculate scenario</button></form><p>Formula: handoffs × minutes × (percentage ÷ 100) ÷ 60.</p><p role="status"></p>';
    const form=root.querySelector('form'), out=root.querySelector('[role=status]');
    form.addEventListener('input',()=>{out.textContent=''});
    form.addEventListener('submit',event=>{event.preventDefault();const data=new FormData(form);const hours=Number(data.get('count'))*Number(data.get('minutes'))*Number(data.get('pct'))/6000;out.textContent='Scenario result: '+new Intl.NumberFormat('en',{maximumFractionDigits:2}).format(hours)+' hours per month.'});
  }
  const init=()=>{
    document.querySelectorAll('[data-bm-sample-room]').forEach(host=>{
      const key=host.dataset.bmSampleRoom;
      if(!Object.hasOwn(rooms,key))return;
      const fallback=[...host.children], el=document.createElement('section');
      mount(el,key);
      host.append(el);
      fallback.forEach(child=>{child.hidden=true;child.style.display='none'});
    });
    document.querySelectorAll('[data-proof-cross]').forEach(cross);
    document.querySelectorAll('[data-proof-estimate]').forEach(estimate);
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
