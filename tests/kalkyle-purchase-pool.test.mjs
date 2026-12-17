import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applyPrices} from '../kalkyle-prices.js';
import {applyDetailedMaterialPrices} from '../kalkyle-market-reference.js';
import {poolMarketPurchases} from '../kalkyle-purchase-pool.js';
import {calculate} from '../kalkyle-engine.js';
import {materialList} from '../kalkyle-materials.js';
import {exportBasis} from '../kalkyle-codes.js';
import {preparePdfDocument} from '../kalkyle-pdf-model.js';
const rates={wage:300,direct:0,indirect:0,billing:100,laborMarkup:20,materialMarkup:20};
const stamp=new Date().toISOString(),date=stamp.slice(0,10);
const record=(k,id='sku')=>({prisnokkel:k,enhet:'stk',pris:1,kilde:'Leverandør, dokumentert SKU '+id,dato:date,checked_at:stamp,marketProductId:id,valuta:'NOK',mva:'ekskl',package_quantity:100,package_price_ex_vat_ore:10000,quantity_basis:'package',original_unit:'pakke'});
const row=(k,id,q=40)=>({id,taskKey:'terrace.new.deck.deck',name:id,enabled:true,quantity:q,materialQuantity:q,unit:'stk',materialUnit:'stk',material:0,hours:0,factor:1,priceKey:k,materialPriceChoice:'product'});
const rows=[row('test.a','A'),row('test.b','B')],records=[record('test.a'),record('test.b')],bindings={'test.a':'sku','test.b':'sku'};
const pool=(input=rows,prices=records)=>applyDetailedMaterialPrices(input,{mode:'market',marketPrices:prices,bindings,detailed:true});
test('Two rows for same SKU pool 80 screws into one pack, with proportional cost and sale export',()=>{
 const priced=pool();assert.equal(priced[0].marketSharedPurchase.purchased,100);assert.equal(priced[1].marketSharedPurchase.purchased,100);
 assert.deepEqual(priced.map(r=>r.marketMaterialCost),[50,50]);assert.equal(calculate(priced,rates,1).price,120);
 const m=materialList(priced,{bindings});assert.equal(m.length,1);assert.equal(m[0].quantity,80);assert.equal(m[0].purchaseQuantity,100);assert.equal(m[0].cost,100);
 const purchase=exportBasis({rows:priced,rates,bindings},'purchase');assert.equal(purchase.length,2);assert.equal(purchase[1][9],80);assert.equal(purchase[1][11],100);assert.equal(purchase[1][15],100);
 const sale=exportBasis({rows:priced,rates,bindings},'sale');assert.equal(sale.slice(1).reduce((s,r)=>s+r[9],0),120);assert.deepEqual(sale.slice(1).map(r=>r[6]),[40,40]);
 const pdf=preparePdfDocument({rows:priced,rates,bindings,project:{id:'p',name:'Test',customer:'Kunde'},profile:{company:'Test AS'},options:{type:'offer',date}});
 assert.equal(pdf.totals.price,12000);assert.equal(pdf.materials[0].purchaseQuantity,100);
});
test('Recompute when one task removed, when quantity crosses pack, or if price differs',()=>{
 const priced=pool();assert.equal(poolMarketPurchases(priced.map((r,i)=>i?{...r,enabled:false}:r))[0].marketMaterialCost,100);
 assert.equal(calculate(pool([rows[0],{...rows[1],materialQuantity:61}]),rates,1).cost,200);
 const different=applyPrices(rows,'market',[records[0],record('test.b','other')]);
 assert.equal(calculate(different,rates,1).cost,200);assert(different.every(r=>!r.marketSharedPurchase));
 assert.equal(calculate(pool(rows,[records[0],{...records[1],package_price_ex_vat_ore:11000}]),rates,1).cost,210);
});
test('Repeated pricing clears previous grouping after a manual price or invalid source',()=>{
 const priced=pool();const changed=pool([priced[0],{...priced[1],manualPrice:true,material:2}]);assert.equal(changed[0].marketMaterialCost,100);assert.equal(changed[1].marketSharedPurchase,undefined);
 assert.equal(calculate(changed,rates,1).cost,180);
 const bad=poolMarketPurchases([priced[0],{...priced[1],priceIssue:'mangler'}]);assert.equal(bad[0].marketMaterialCost,100);assert.equal(bad[1].marketMaterialCost,undefined);
});
test('Pooled material costs receive each task markup, not markup of the first row',()=>{
 const priced=pool([{...rows[0],rateOverrides:{materialMarkup:0}},{...rows[1],rateOverrides:{materialMarkup:100}}]);
 const calc=calculate(priced,rates,1);
 assert.deepEqual(calc.items.map(r=>r.materialPrice),[50,100]);assert.equal(calc.price,150);
 assert.equal(exportBasis({rows:priced,rates,bindings},'purchase')[1][15],100);
});
