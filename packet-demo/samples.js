'use strict';
const fixtures=Object.freeze({
  freight:'Rate confirmation and proof of delivery\nReference: SAMPLE-F01\nOwner: Billing Ops\nItem: Line haul | 850.00\nItem: Fuel | 125.00\nProof: Signed proof of delivery recorded\nExpected: 975.00',
  invoice:'Vendor invoice\nReference: SAMPLE-C01\nOwner: Controller\nItem: Calibration | 390.00\nItem: Replacement part | 125.00\nProof: Second approval missing\nExpected: 515.00',
  milestone:'Change order\nReference: SAMPLE-S01\nOwner: Client sponsor\nItem: Additional review | 275.00\nItem: Updated deliverable | 425.00\nProof: Client acceptance recorded\nExpected: 675.00'
});
function interpretSample(id){
  if(typeof id!=='string'||!Object.hasOwn(fixtures,id))return null;
  const source=fixtures[id];
  const cents=value=>Math.round(Number(value)*100);
  const lines=[...source.matchAll(/^Item: (.+) \| (\d+\.\d{2})$/gm)].map(([,label,value])=>({label,cents:cents(value)}));
  const totalCents=lines.reduce((total,item)=>total+item.cents,0);
  const expectedCents=cents(source.match(/^Expected: (.+)$/m)[1]);
  const evidence=source.match(/^Proof: (.+)$/m)[1];
  const checks=[
    {label:'Evidence recorded',documented:evidence.endsWith('recorded')},
    {label:'Line items match expected total',documented:totalCents===expectedCents}
  ];
  return {fictional:true,reference:source.match(/^Reference: (.+)$/m)[1],
    decisionOwner:source.match(/^Owner: (.+)$/m)[1],source,lines,totalCents,expectedCents,evidence,checks,
    state:checks.every(c=>c.documented)?'ready_for_review':'blocked'};
}
if(typeof module!=='undefined')module.exports={interpretSample};
