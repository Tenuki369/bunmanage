'use strict';
document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('#intakeForm');
  const panel = document.querySelector('#pilot-blueprint');
  if (!form || !panel) return;
  const get = id => document.getElementById(id);
  const products = ['capital', 'logistics', 'specialist'];
  const firstCheck = {
    capital: 'Identify the invoice or request and note when its approval evidence is missing.',
    logistics: 'Match the load reference with signed proof of delivery before giving it to billing.',
    specialist: 'Match the milestone to its written acceptance criteria and client decision.',
  };
  const sourceCheck = [
    'Reconcile the reference against QuickBooks or your spreadsheet before handing it off.',
    'Record the ERP reference and retain the separate manual approval decision.',
    'Check that the TMS load reference matches the finance export.',
    'Agree which internal record is authoritative and include its stable reference.',
  ];
  const button = get('copyBlueprintLink');
  const shared = get('blueprintLink');
  const status = get('blueprintStatus');
  const list = get('blueprintChecks');
  const update = persist => {
    const product = get('intakePersona').value;
    const chosen = [...form.querySelectorAll('input[name=subsystem]:checked')].map(x => x.value);
    const volume = get('volumeRange').value;
    const stack = get('currentStack').selectedIndex;
    const unresolved = !get('intakeFamilyHint').hidden;
    const valid = products.includes(product) && chosen.includes(product) && chosen.every(x => products.includes(x)) &&
      /^(0|[1-9][0-9]?|100)$/.test(volume) && stack >= 0 && stack < 4;
    button.disabled = !valid || unresolved;
    shared.hidden = button.disabled;
    panel.querySelector('label[for="blueprintLink"]').hidden = button.disabled;
    if (!valid) return;
    const params = new URLSearchParams({product,families:String(unresolved ? 2 : chosen.length), volume, stack:String(stack)});
    if (!unresolved) params.set('products',chosen.join(','));
    const target = new URL('/intake', window.location.origin);
    target.search = params.toString();
    if (persist) history.replaceState(null,'',target.pathname+target.search+location.hash);
    target.hash = 'pilot-blueprint';
    shared.value = button.disabled ? '' : target.href;
    list.replaceChildren(...[firstCheck[product], sourceCheck[stack],
      chosen.length > 1
      ? 'Name the receiving owner in each workflow. Return incomplete handoffs with a specific reason.'
      : 'Name the person who reviews the handoff and specify what evidence they should send back for.'
    ].map(text => Object.assign(document.createElement('li'), {textContent:text})));
    get('blueprintEstimate').textContent = get('briefTier').textContent;
    return valid && !unresolved;
  };
  const edited = e => {
    if (e.target.id === 'email') return;
    if (update(true)) status.textContent = '';
    window.BunManageAnalytics?.emit('intake_step_completed');
  };
  form.addEventListener('input', e => {if(e.target.id==='volumeRange') edited(e);});
  form.addEventListener('change', e => {if(e.target.id!=='volumeRange') edited(e);});
  get('useOneFamily').addEventListener('click', () => update(true));
  button.addEventListener('click', async () => {
    if (!update(false)) return;
    try {
      await navigator.clipboard.writeText(shared.value);
      status.textContent = 'Blueprint link copied.';
      window.BunManageAnalytics?.emit('pilot_brief_copied');
    } catch {
      shared.focus();
      shared.select();
      status.textContent = 'Select and copy the link.';
    }
  });
  update(true);
  panel.hidden = false;
});
