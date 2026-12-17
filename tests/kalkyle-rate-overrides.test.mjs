import test from 'node:test';
import assert from 'node:assert/strict';
import {calculate} from '../kalkyle-engine.js';
import {exportBasis} from '../kalkyle-codes.js';
import {validRateOverrides} from '../kalkyle-rate-overrides.js';
import {preparePdfDocument} from '../kalkyle-pdf-model.js';
const rates={wage:200,direct:0,indirect:0,billing:100,laborMarkup:25,materialMarkup:10};
const row={id:'test.work',name:'Oppgave',enabled:true,quantity:2,materialQuantity:6,material:10,materialUnit:'stk',unit:'stk',hours:3,factor:1,priceKey:'test.item'};

test('independent overrides allow explicit zero, preserve fallback and project rates',()=>{
 const override={...row,rateOverrides:{hourlyCost:300,laborMarkup:0,materialMarkup:50}};
 const result=calculate([row,override],rates,1);
 assert.deepEqual(result.items.map(r=>[r.cost,r.laborPrice,r.materialPrice]),[[1260,1500,66],[1860,1800,90]]);
 assert.equal(result.hourly,200);
 assert.equal(result.gross,result.price*1.25);
 assert.equal(calculate([{...row,rateOverrides:{hourlyCost:0}}],rates,1).items[0].laborPrice,0);
});
test('sale CSV uses the row hourly sale rate and amount',()=>{
 const testRow={...row,rateOverrides:{hourlyCost:300,laborMarkup:15,materialMarkup:0}};
 const csv=exportBasis({rows:[testRow],rates},'sale');
 assert.deepEqual(csv[1].slice(6,11),[6,'t',345,2070,25]);
 assert.deepEqual(csv[2].slice(6,11),[6,'stk',10,60,25]);
});
test('bad overrides fail validation rather than silently replacing rates',()=>{
 for(const v of [null,[],{hourlyCost:-1},{laborMarkup:Infinity},{materialMarkup:'10'},{wage:300}]){
  assert.equal(validRateOverrides(v),false);
  assert.throws(()=>calculate([{...row,rateOverrides:v}],rates,1),/overstyrte satser/);
 }
});
test('internal PDF model retains the reloaded row override and reconciles with sale CSV',()=>{
 const reloaded=JSON.parse(JSON.stringify({...row,rateOverrides:{hourlyCost:300,laborMarkup:15,materialMarkup:0}}));
 const model=preparePdfDocument({rows:[reloaded],rates,project:{name:'Prøve',id:'p'},profile:{},options:{type:'calculation'}});
 assert.equal(model.items[0].effectiveRates.hourlyCost,300);
 assert.equal(model.items[0].effectiveRates.hourlySale,345);
 assert.equal(model.items[0].laborOre,207000);
 assert.equal(model.totals.price,213000);
});
