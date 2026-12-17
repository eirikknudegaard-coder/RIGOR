// Allocate one project order per identical, confirmed market product and package price.
// Allocate the cost proportionally to consumption; only the first row carries the
// group's physical order, while the material list/CSV aggregate it.
export function poolMarketPurchases(rows) {
 const result=rows.map(row=>{
  const r={...row,marketSharedPurchase:undefined},p=r.marketPurchaseSpec,q=r.materialQuantity??r.quantity;
  if(!p)return r;
  if(r.priceIssue||r.manualPrice||['market_reference','imported_agreement','manual_project','example','missing'].includes(r.priceBasis))return {...r,marketPurchaseSpec:undefined,marketMaterialCost:undefined,marketPackages:undefined,marketPurchasedQuantity:undefined};
  if(!Number.isFinite(q)||q<0||!Number.isFinite(p.size)||p.size<=0||!Number.isFinite(p.price)||p.price<0)return r;
  const packs=Math.ceil(q/p.size);
  return {...r,marketMaterialCost:p.kind==='package'&&Number.isSafeInteger(p.priceOre)?packs*p.priceOre/100:packs*p.price,marketPurchasedQuantity:packs*p.size,marketPackages:p.kind==='package'?packs:undefined,priceSource:(p.source||'')+' · '+(p.kind==='package'?'kjøp '+packs+' '+(p.originalUnit||'pakker')+' / '+packs*p.size+' '+p.unit+' · frakt ikke inkludert':'enhetspris; frakt ikke inkludert')};
 });
 const groups=new Map();
 result.forEach((r,i)=>{
  const p=r.marketPurchaseSpec,q=r.materialQuantity??r.quantity;
  if(!r.enabled||r.priceIssue||r.manualPrice||!p||!Number.isFinite(q)||q<=0||!Number.isFinite(p.size)||p.size<=0||!Number.isFinite(p.price)||p.price<0||['market_reference','imported_agreement','manual_project','example','missing'].includes(r.priceBasis))return;
  const key=JSON.stringify([p.product,p.unit,p.size,p.price,p.kind,p.source,p.date]);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push({r,i,q,p});
 });
 for(const [key,group] of groups){
  if(group.length<2)continue;
  const p=group[0].p,needed=group.reduce((sum,v)=>sum+v.q,0),packages=Math.ceil(needed/p.size),purchased=packages*p.size,total=p.kind==='package'&&Number.isSafeInteger(p.priceOre)?packages*p.priceOre/100:packages*p.price;
  // Allocate exact total to the rows, preserving full precision until output.
  let allocated=0;
  group.forEach(({r,q},i)=>{
   const last=i===group.length-1,first=i===0,cost=last?total-allocated:total*q/needed;
   allocated+=cost;
   r.marketMaterialCost=cost;
   r.marketPurchasedQuantity=first?purchased:0;
   r.marketPackages=p.kind==='package'?(first?packages:0):undefined;
   r.marketSharedPurchase={key,leader:first,needed,purchased,packages:p.kind==='package'?packages:null,total,rows:group.length};
   // Preserve original supplier/date text, but replace the old individual pack count.
   r.priceSource=(r.priceSource||'').split(' · kjøp ')[0]+' · samordnet innkjøp; kostnad fordelt etter forbruk';
  });
 }
 return result;
}
