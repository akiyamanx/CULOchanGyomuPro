const test=require('node:test'), assert=require('node:assert/strict');
const Journey=require('../expense/etc-journey.js'), Document=require('../expense/etc-document.js');
const date='2026-11-08', day={date,stops:[],legs:[]};
function proof(id,amount,owner='hq',exit='出口') {
 const r={id,issuer:'T1234567890123',date,time:'09:06',entry:'入口',exit,amount,owner,claimAmount:amount,legId:'shared',visitCompany:'試験用',machineName:'試験用',purpose:'点検',note:'照合'};
 Journey.confirm(r,day);return r;
}
test('reissued fare is held even if one record has already been confirmed',()=>{
 const old=proof('orig',1160), next=proof('reissue',980,'hold');
 const records=Document.merge([old],[next]).records;
 assert.equal(records.length,2);
 assert.equal(Journey.totals(records,day).revisionConflict,true);
 assert.equal(Journey.totals(records,day).amount,0);
 next.owner='hq';Journey.confirm(next,day);
 assert.equal(Journey.totals(records,day).amount,0);
 old.owner='other';Journey.confirm(old,day);
 assert.equal(Journey.totals(records,day).revisionConflict,false);
 assert.equal(Journey.totals(records,day).amount,980);
});
test('trips on other gates are not grouped; verifying distinct trips is bound to the current group',()=>{
 const a=proof('one',200), b=proof('two',300), c=proof('elsewhere',400,'hq','別の出口');
 assert.equal(Journey.totals([a,c],day).amount,600);
 const group=Journey.revisionGroups([a,b,c],date).get(a.id);assert.equal(group.records.length,2);
 a.distinctTripKey=b.distinctTripKey=group.key;
 assert.equal(Journey.totals([a,b,c],day).amount,900);
 assert.equal(Journey.totals([a,b,c,proof('another',450)],day).revisionConflict,true);
});
