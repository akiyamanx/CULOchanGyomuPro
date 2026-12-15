const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
function setup(){
 const fields=new Map();
 const row={dataset:{},querySelector(k){if(!fields.has(k))fields.set(k,{_value:'',get value(){return this._value;},set value(v){this._value=String(v);},validity:{},closest:()=>row});return fields.get(k);}};
 const box={document:{querySelectorAll:()=>[row],getElementById:()=>null},ExpenseImport:{normalizeDate:v=>v}};
 const source=fs.readFileSync(path.join(__dirname,'../expense/expense-manager.js'),'utf8');
 const manager=vm.runInNewContext(source+'\nExpenseManager',box);
 row.querySelector('.exp-date').value='2026-12-15';
 row.querySelector('.exp-distance').value='97';
 return {manager,row,measured:row.querySelector('.exp-measured-distance')};
}
test('reference distance is never rounded',()=>{const {manager}=setup();assert.equal(manager.getClaimRows()[0].distance,'97');assert.equal(manager.getClaimRows()[0].gasCost,'');});
test('measured distance changes the claim, not the stored route distance',()=>{const {manager,measured}=setup();measured.value='101.9';assert.equal(manager.getRowsData()[0].distance,'97');assert.equal(manager.getRowsData()[0].measuredDistance,'101.9');assert.equal(manager.getClaimRows()[0].distance,'101.9');assert.equal(manager.getClaimRows()[0].gasCost,'30');measured.value='';assert.equal(manager.getClaimRows()[0].distance,'97');});
test('explicit zero is retained and invalid values are blocked',()=>{const {manager,measured}=setup();measured.value='0';assert.equal(manager.getClaimRows()[0].distance,'0');for(const v of ['-1','1e3','infinity']){measured.value=v;assert.throws(()=>manager.getClaimRows(),/0以上/);}});
test('ETC exclusion remains intact with measured mileage',()=>{const {manager,measured,row}=setup();measured.value='100';row.querySelector('.exp-highway').value='300';row.querySelector('.exp-toll-status').value='hold';assert.equal(manager.getRowsData()[0].highway,'300');assert.equal(manager.getClaimRows()[0].highway,'');assert.equal(manager.getClaimRows()[0].distance,'100');});
test('the precise map estimate reaches PDF rows without changing the allowance basis', () => {
 const {manager,row,measured}=setup();
 manager.applyRoute('2026-12-15',102,{}, {routeDisplayDistance:101.2});
 assert.equal(row.querySelector('.exp-distance').value,'101.2');
 assert.equal(manager.getRowsData()[0].distance,'102');
 assert.equal(manager.getRowsData()[0].routeDisplayDistance,'101.2');
 assert.equal(manager.getClaimRows()[0].distance,'101.2');
 assert.equal(manager.getClaimRows()[0].routeAllowanceDistance,'102');
 assert.equal(manager.getClaimRows()[0].gasCost,'60');
 manager.applyRoute('2026-12-15',100,{}, {routeDisplayDistance:101.2});
 assert.equal(manager.getClaimRows()[0].gasCost,'');
 assert.equal(manager.getClaimRows()[0].distance,'101.2');
 measured.value='105.7';
 assert.equal(manager.getClaimRows()[0].distance,'105.7');
 assert.equal(manager.getClaimRows()[0].gasCost,'150');
 assert.equal(manager.getClaimRows()[0].routeAllowanceDistance,undefined);
 manager.applyRoute('2026-12-15',186,{}, {fromEtc:true});
 assert.equal(manager.getRowsData()[0].routeDisplayDistance,undefined);
 assert.equal(manager.getClaimRows()[0].distance,'105.7');
});
