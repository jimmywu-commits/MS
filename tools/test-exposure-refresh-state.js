'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'..');
const childRoot=path.resolve(process.env.EXPOSURE_TEST_ROOT || path.join(root,'shopee2'));
const server=http.createServer((req,res)=>{
  const relative=decodeURIComponent(req.url.split('?')[0]).replace(/^\//,'');
  const base=relative.startsWith('shopee2/') ? childRoot : root;
  const file=path.resolve(base,relative.startsWith('shopee2/') ? relative.slice(8) : relative);
  if(!file.startsWith(base+path.sep)){res.writeHead(403);return res.end();}
  fs.readFile(file,(err,data)=>{
    if(err){res.writeHead(404);return res.end();}
    res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json',
      '.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)] || 'application/octet-stream');
    res.end(data);
  });
});
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH ||
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
  try{
    const context=await browser.newContext();
    await context.addInitScript(()=>localStorage.setItem('boda_onboarding_tour_v1','1'));
    const page=await context.newPage();
    page.on('console',m=>{if(/BNState|暫存.*失敗/.test(m.text()))console.log(m.type()+': '+m.text());});
    await page.goto('http://127.0.0.1:'+server.address().port+'/index.html#upload',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>typeof bodaUnlockWorkflow==='function');
    await page.evaluate(()=>{bodaUnlockWorkflow();showView('exposure');});
    async function editor(){
      const handle=await page.locator('#exposure-frame').elementHandle();
      const frame=await handle.contentFrame();
      await frame.waitForFunction(()=>window._bnStatePlugin && document.getElementById('bn-logo-inp'),null,{timeout:30000});
      if(await frame.evaluate(()=>!!window._bnStatePlugin.whenReady)) await frame.evaluate(()=>window._bnStatePlugin.whenReady());
      else await frame.waitForTimeout(3000);
      return frame;
    }
    let frame=await editor();
    const logo=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100"><desc>'+
      'refresh-image-persistence '.repeat(100)+'</desc><rect width="200" height="100" fill="red"/></svg>');
    await frame.setInputFiles('#bn-logo-inp',{name:'refresh-test.svg',mimeType:'image/svg+xml',buffer:logo});
    await frame.waitForSelector('#bn-lpe-modal.show');
    await frame.locator('#bn-lpe-modal [data-role="frame"]').evaluate(el=>
      el.dispatchEvent(new WheelEvent('wheel',{deltaY:120,bubbles:true,cancelable:true})));
    await frame.click('#bn-lpe-modal [data-action="confirm"]');
    await frame.waitForFunction(()=>window._bnLogos?.length===1);
    await frame.evaluate(()=>{
      const el=document.getElementById('txt-main');el.value='保留測試';
      el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));
      openPanel('ctaBg',{stopPropagation(){},clientX:100,clientY:100});
      applyColor('#aa22cc');
    });
    // Wait for ordinary autosave rather than force-saving through the test.
    await frame.waitForFunction(async()=>{
      const raw=sessionStorage.getItem('bn_editor_full_state_v2');
      const s=raw ? JSON.parse(raw) : await BnStore.big('bn_editor_state_db','states').get('current');
      return s?.texts?.main==='保留測試' && s.logos?.length===1;
    },null,{timeout:30000});
    const snapshot=()=>({src:window._bnLogos?.[0]?.src || '',zoom:window._bnLogos?.[0]?.editorPosition?.zoom,
      text:document.getElementById('txt-main').value,ctaBg:colorState.ctaBg,
      manualCtaBg:colorState.manualColors?.ctaBg});
    const before=await frame.evaluate(snapshot);
    for(let cycle=1;cycle<=2;cycle++){
      await page.reload({waitUntil:'domcontentloaded'});
      frame=await editor();
      await frame.waitForTimeout(3500);
      const after=await frame.evaluate(snapshot);
      assert.deepEqual(after,before,'host reload must restore text, image, zoom and manual color');
      assert.equal(new URL(page.url()).hash,'#exposure');
      console.log(childRoot+': reload '+cycle+' retained text, image, logo zoom and manual CTA color');
    }
    await context.close();
    console.log('Hosted exposure refresh state passed');
  }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
