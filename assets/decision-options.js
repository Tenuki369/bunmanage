'use strict';
(() => {
  const cash=Object.freeze({ opening:62000, confirmed:24000, pending:14000, payroll:94000 });
  const freight=Object.freeze({ dueMinutes:600, bookedMinutes:655, alternateMinutes:590, alternateCost:180 });
  const variants=Object.freeze({
    cash:Object.freeze({legend:'What if the pending $14,000 arrives?',options:Object.freeze(['Not yet confirmed','Assume it arrives by payroll'])}),
    freight:Object.freeze({legend:'Compare the two dispatch choices',options:Object.freeze(['Keep the booked truck','Consider the nearby truck'])})
  });
  const usd=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(n);
  function compare(key,alternate=false){
    if(typeof alternate!=='boolean')return null;
    if(key==='cash'){
      const balance=cash.opening+cash.confirmed+(alternate?cash.pending:0)-cash.payroll;
      const label=balance<0?'Shortfall':'Projected buffer';
      const impact=label+': '+usd(Math.abs(balance));
      return {balance,impact,
        title:balance<0?'Payroll could come up '+usd(-balance)+' short.':'If the invoice arrives, payroll leaves '+usd(balance)+'.',
        signal:usd(cash.opening)+' on hand + '+usd(cash.confirmed)+' in expected receipts'+(alternate?' + '+usd(cash.pending)+' if the pending invoice arrives':'')+' against '+usd(cash.payroll)+' in payroll.',
        plan:alternate?'Ask accounts receivable to confirm the incoming invoice before the controller relies on this buffer. Keep the original forecast as the fallback.':'Ask accounts receivable to confirm the pending invoice date. If it won’t arrive in time, ask the controller to review a funding plan before payroll.'};
    }
    if(key==='freight'){
      const difference=(alternate?freight.alternateMinutes:freight.bookedMinutes)-freight.dueMinutes;
      const cost=alternate?freight.alternateCost:0;
      return {difference,cost,impact:Math.abs(difference)+' min '+(difference<0?'early':'late')+' · '+usd(cost)+' added dispatch cost',
        title:alternate?'If confirmed, the backup truck could make the pickup.':'Pickup could run '+difference+' minutes late.',
        signal:alternate?'The nearby truck could arrive at 9:50 for a 10:00 pickup. The estimate includes $180 to reposition it. The dispatcher hasn’t confirmed it.':'The booked truck is still on another route. Estimated arrival is 10:55 for a 10:00 pickup.',
        plan:alternate?'Draft the backup assignment for the dispatcher to confirm truck availability and driver hours. Prepare a revised arrival notice and flag the $180 for billing review.':'Ask dispatch to confirm the booked truck’s arrival. Draft a delay notice and have the account owner review it before sending.'};
    }
    return null;
  }
  const api=Object.freeze({compare,variants});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else globalThis.BunManageDecisionSamples=api;
})();
