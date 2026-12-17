import test from 'node:test';
import assert from 'node:assert/strict';
import {importActualHours,reviewActualEntry,referenceFromEntry,plannedForActual} from '../kalkyle-actual-hours.js';
const row={id:'r1',taskKey:'terrace.strip.deck.boards',name:'Rive terrassebord',unit:'m²',enabled:true,quantity:10,hours:.2,factor:1.5};
test('Actual hours compare to saved planned hours, not the changed estimate',()=>{
 const old=reviewActualEntry(row,{hours:9,quantity:20,source:'Timeliste 1'});
 assert.equal(old.planned,3);assert.equal(old.plannedQuantity,10);assert.equal(plannedForActual(old),6);
 const updated=reviewActualEntry({...row,quantity:999},{hours:10,quantity:20,source:'Timeliste 1'},old);assert.equal(updated.planned,3);assert.equal(plannedForActual(updated),6);
 assert.equal(referenceFromEntry(old,{hoursPerUnit:.45,source:old.source}).hours,.45);
});
test('Actual CSV resolves project rows only, rejects duplicates and does not mutate records',()=>{
 const csv='post_id;timer;utfort_mengde;kilde\nr1;4,5;10;Timeliste';
 const existing={};
 const next=importActualHours(csv,[row],existing);
 assert.equal(next.r1.hours,4.5);assert.deepEqual(existing,{});
 assert.throws(()=>importActualHours(csv+'\nr1;5;10;Timeliste',[row]),/Duplisert/);
 assert.throws(()=>importActualHours(csv,[]),/ukjent/);
 assert.throws(()=>importActualHours(csv.replace('4,5',''),[row]),/utførte timer/);
 assert.throws(()=>importActualHours(csv,[{...row,materialOnly:true}]),/arbeidsoppgave/);
});
