// Optional browser acceptance test: node tests/receipt-photo-sync-browser.cjs.
// Google OAuth and Drive are stubbed in real, isolated browser profiles.
const assert=require('node:assert/strict'), http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'), prefix='/CULOchanGyomuPro/', files=new Map();
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 const name=path.resolve(root,(pathname.startsWith(prefix)?pathname.slice(prefix.length):pathname)||'index.html');
 if(!name.startsWith(root+'/') || !fs.existsSync(name) || !fs.statSync(name).isFile()){res.writeHead(404).end();return;}
 res.setHeader('Content-Type',types[path.extname(name)]||'application/octet-stream');fs.createReadStream(name).pipe(res);
});
const fakeId='123456-works.apps.googleusercontent.com';
const fakeEmail='test-work@example.invalid';
const imageWidth=240, imageHeight=375;
async function main() {
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||'/usr/bin/chromium',args:['--no-sandbox','--ignore-certificate-errors']});
 try{
 const start=async(mobile=false)=>{
  const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1250,height:900},serviceWorkers:'block'});
  await ctx.addInitScript(()=>{document.addEventListener('DOMContentLoaded',()=>{try{window.__cocomiOpening&&window.__cocomiOpening.skip()}catch(e){}})}); // 起動オープニングは読み込み直後に閉じる
  await ctx.addInitScript(v=>localStorage.setItem('culo_google_calendar_client_id',v),fakeId);
  await ctx.route('https://accounts.google.com/gsi/client',route=>route.fulfill({contentType:'application/javascript',body:'window.google={accounts:{oauth2:{hasGrantedAllScopes:()=>true,initTokenClient:o=>({requestAccessToken:()=>o.callback({access_token:"test-token",expires_in:3600})})}}};'}));
  await ctx.route('https://www.googleapis.com/**',async route=>{
   const req=route.request(),url=new URL(req.url()), headers={'access-control-allow-origin':'*','access-control-allow-headers':'authorization,content-type','access-control-allow-methods':'GET,POST,OPTIONS'};
   if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
   if(req.headers().authorization!=='Bearer test-token')return route.fulfill({status:401});
   const answer=json=>route.fulfill({json,headers});
   if(url.pathname==='/drive/v3/about')return answer({user:{emailAddress:fakeEmail,permissionId:'dummy'}});
   if(url.pathname==='/upload/drive/v3/files'){
    assert.equal(req.method(),'POST');assert.equal(url.searchParams.get('uploadType'),'multipart');
    const boundary=req.headers()['content-type'].split('boundary=')[1], raw=req.postDataBuffer();
    const start=raw.indexOf('\r\n\r\n')+4, split=raw.indexOf('\r\n--'+boundary+'\r\n',start);
    const meta=JSON.parse(raw.subarray(start,split).toString()), mid=raw.indexOf('\r\n\r\n',split)+4;
    const body=raw.subarray(mid,raw.indexOf('\r\n--'+boundary+'--',mid));
    assert.deepEqual(meta.parents,['appDataFolder']);
    assert.deepEqual(meta.appProperties,{app:'CULOReceiptPhoto1',channel:'gyomupro-main'});
    const item={id:'test-'+(files.size+1),name:meta.name,size:String(body.length),body};files.set(item.id,item);
    return answer({id:item.id,name:item.name,size:item.size});
   }
   if(url.pathname==='/drive/v3/files'){
    assert.equal(url.searchParams.get('spaces'),'appDataFolder');
    const query=url.searchParams.get('q')||'';
    if(!query.includes('CULOReceiptPhoto1'))return answer({files:[]});
    assert.ok(query.includes('gyomupro-main'));
    const exact=/name = '([^']+)'/.exec(query)?.[1];
    if(!exact){assert.equal(url.searchParams.get('orderBy'),'modifiedTime desc,name');assert.equal(url.searchParams.get('pageSize'),'60');}
    return answer({files:[...files.values()].filter(x=>exact?x.name===exact:x.name.startsWith('draft-')).map(({id,name,size})=>({id,name,size}))});
   }
   const item=files.get(url.pathname.split('/').pop());return item?route.fulfill({body:item.body,headers}):route.fulfill({status:404});
  });
  if(process.env.JSPDF_DIST)await ctx.route('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',route=>route.fulfill({path:process.env.JSPDF_DIST,contentType:'application/javascript'}));
  const page=await ctx.newPage();
  page.on('dialog',async d=>{if(d.type()==='alert')console.log('UI alert:', d.message());await d.accept();});
  await page.goto(origin+prefix,{waitUntil:'domcontentloaded',timeout:40000});
  await page.locator('[data-tab="expense"]').click();
  return page;
 };
 const source=await start();
 await source.evaluate(async({imageWidth,imageHeight})=>{
    const items=Array.from({length:6},(_,i)=>{
      const c=document.createElement('canvas');c.width=i===2?imageHeight-42:imageWidth;c.height=i===2?imageWidth-28:imageHeight;
      const g=c.getContext('2d');g.fillStyle=['#dc2626','#16a34a','#2563eb','#9333ea','#ea580c','#0891b2'][i];g.fillRect(0,0,c.width,c.height);
      g.fillStyle='white';g.font='22px sans-serif';g.fillText('TEST ONLY - '+(100+i),20,70);
      return {id:'sample'+i,date:'2026-12-0'+Math.max(1,i),amount:100+i,visitCompany:'架空訪問先'+(i+1),
        machineName:'TEST-'+(i+1),purpose:i%2?'修理':'点検',...(i===2?{rotation:90,pdfScale:90}:{}),imageDataUrl:c.toDataURL('image/png')};
    });
    await ExpenseDraftStore.save({id:'draft_photo_acceptance',createdAt:100,updatedAt:200,
      destCompany:'試験用・竹芝',rows:[{date:'2026-12-01',parking:'660',parkingImports:{sample:660}}],
      parkingReceipts:{pageSize:6,items},etcEvidence:{records:[]}},null);
    await ExpenseManager.renderDraftList();
 },{imageWidth,imageHeight});
 const send=source.getByRole('button',{name:'写真付き下書きをDriveに送る'});
 for(let retry=0;retry<2;retry++){
    if(retry)await source.locator('#receiptSyncStatus').evaluate(el=>el.textContent='');
    await send.click();
    await source.getByText('同期用に保存しました。',{exact:false}).waitFor({timeout:10000});
 }
 assert.equal(files.size,7);
 const phone=await start(true);
 await phone.getByRole('button',{name:'Driveの下書きを探す'}).click();
 const pick=phone.getByRole('button',{name:'写真付きで取り込む'});
 await pick.waitFor();
 const [photoId,photo]=[...files.entries()].find(([,e])=>e.name.startsWith('photo-'));
 files.delete(photoId);
 await pick.click();
 await phone.getByText('写真の同期待ちです。',{exact:false}).waitFor();
 assert.equal(await phone.locator('#expDraftList [data-draft-action="pdf"]').count(),0);
 files.set(photoId,photo);
 await pick.click();
 await phone.getByText('領収書 6枚付きで取り込みました。',{exact:false}).waitFor();
 await pick.click();
 await phone.getByText('この下書きは取り込み済みです。',{exact:false}).waitFor();
 assert.equal(await phone.locator('#expDraftList [data-draft-action="pdf"]').count(),1);
 assert.equal(await phone.evaluate(async()=>(await ExpenseDraftStore.get('draft_photo_acceptance')).rows[0].parking),'660');
 await phone.getByRole('button',{name:'領収書PDFを見る'}).click();
 await phone.locator('#parkingPdfDialog[open]').waitFor({timeout:20000});
 assert.equal(await phone.locator('#parkingPdfPages img').count(),1);
 assert.match(await phone.locator('#parkingPdfSummary').innerText(),/A4横向き・1ページ6枚配置 ／ 領収書6枚・全1ページ/);
 const [download]=await Promise.all([phone.waitForEvent('download'),phone.getByRole('link',{name:'PDFを保存',exact:true}).click()]);
 const pdf=fs.readFileSync(await download.path());assert.match(pdf.subarray(0,9).toString(),/^%PDF-/);assert.ok(pdf.length>5000);
 const received=await phone.evaluate(async()=>(await ExpenseDraftStore.get('draft_photo_acceptance')).parkingReceipts.items);
 for(let i=0;i<6;i++){assert.equal(received[i].visitCompany,'架空訪問先'+(i+1));assert.equal(received[i].machineName,'TEST-'+(i+1));assert.equal(received[i].purpose,i%2?'修理':'点検');}
 assert.equal(received[0].date,received[1].date);assert.notEqual(received[0].visitCompany,received[1].visitCompany);
 assert.equal(received[2].rotation,90);
 if(process.env.TEST_PDF_OUTPUT)fs.writeFileSync(process.env.TEST_PDF_OUTPUT,pdf);
 console.log('PASS: production app checked in isolated desktop and mobile-size profiles; only production Drive namespace; six photos plus manifest, missing photo blocked, repeat import not duplicated, same-day captions kept distinct, one A4 landscape PDF saved.');
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
