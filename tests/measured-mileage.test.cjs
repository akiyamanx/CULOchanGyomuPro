const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
function setup(){
 const fields=new Map();
 const row={dataset:{},querySelector(k){if(!fields.has(k))fields.set(k,{value:'',validity:{},closest:()=>row});return fields.get(k);}};
 const box={document:{querySelectorAll:()=>[row],getElementById:()=>null},ExpenseImport:{normalizeDate:v=>v}};
 const source=fs.readFileSync(path.join(__dirname,'../expense/expense-manager.js'),'utf8');
 const manager=vm.runInNewContext(source+'\nExpenseManager',box);
 row.querySelector('.exp-date').value='2026-12-15';
 row.querySelector('.exp-distance').value='97';
 return {manager,row,measured:row.querySelector('.exp-measured-distance')};
}
test('reference distance is never rounded',()=>{const {manager}=setup();assert.equal(manager.getClaimRows()[0].distance,'97');assert.equal(manager.getClaimRows()[0].gasCost,'');});
test('measured distance changes the claim, not the stored route distance',()=>{const {manager,measured}=setup();measured.value='101.9';assert.equal(manager.getRowsData()[0].distance,'97');assert.equal(manager.getRowsData()[0].measuredDistance,'101.9');assert.equal(manager.getClaimRows()[0].distance,'101.9');assert.equal(manager.getClaimRows()[0].gasCost,'57');measured.value='';assert.equal(manager.getClaimRows()[0].distance,'97');});
test('explicit zero is retained and invalid values are blocked',()=>{const {manager,measured}=setup();measured.value='0';assert.equal(manager.getClaimRows()[0].distance,'0');for(const v of ['-1','1e3','infinity']){measured.value=v;assert.throws(()=>manager.getClaimRows(),/0以上/);}});
test('ETC exclusion remains intact with measured mileage',()=>{const {manager,measured,row}=setup();measured.value='100';row.querySelector('.exp-highway').value='300';row.querySelector('.exp-toll-status').value='hold';assert.equal(manager.getRowsData()[0].highway,'300');assert.equal(manager.getClaimRows()[0].highway,'');assert.equal(manager.getClaimRows()[0].distance,'100');});
test('小数の距離も手当に含め、合計金額の1円未満だけ切り捨てる',()=>{
 const {manager}=setup();
 for(const [distance,want] of [
  ['99.9',0],['100',0],['101',30],['101.2',36],['101.9',57],
  ['199.9',2997],['200',3000],['200.1',3003],['201',3038],
  ['270.8',5690],['101.234',37],['100.01',0]
 ]) assert.equal(manager.calcGasCost(distance),want,distance);
});

test('地図の101.2 kmをPDF距離と金額に使い、101.9 kmの実測で57円に増える',()=>{
 const {manager,row,measured}=setup();
 row.querySelector('.exp-distance').value='101.2';
 assert.equal(manager.getClaimRows()[0].distance,'101.2');
 assert.equal(manager.getClaimRows()[0].gasCost,'36');
 measured.value='101.9';
 assert.equal(manager.getClaimRows()[0].distance,'101.9');
 assert.equal(manager.getClaimRows()[0].gasCost,'57');
 measured.value='';
 assert.equal(manager.getClaimRows()[0].gasCost,'36');
});
