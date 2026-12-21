'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {chromium} = require('playwright-core');
const root = path.resolve(__dirname,'..');
const server = http.createServer((req,res)=>{
  const file=path.resolve(root,decodeURIComponent(req.url.split('?')[0]).replace(/^\//,'') || 'index.html');
  if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
  fs.readFile(file,(err,data)=>{
    if(err){res.writeHead(404);return res.end();}
    res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css',
      '.json':'application/json','.png':'image/png','.svg':'image/svg+xml'})[path.extname(file)] || 'application/octet-stream');
    res.end(data);
  });
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH ||
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
  try{
    const context=await browser.newContext();
    await context.addInitScript(()=>localStorage.setItem('boda_onboarding_tour_v1','1'));
    const page=await context.newPage();
    const base='http://127.0.0.1:'+server.address().port+'/index.html';
    await page.goto(base+'#exposure',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>typeof window.bodaUnlockWorkflow==='function' && document.querySelector('#view-upload.active'));
    assert.equal(new URL(page.url()).hash,'#upload','fresh user must still start at upload');
    await page.evaluate(()=>{bodaUnlockWorkflow();showView('exposure');});
    await page.waitForSelector('#view-exposure.active',{state:'visible'});
    await page.reload({waitUntil:'domcontentloaded'});
    await page.waitForSelector('#view-exposure.active',{state:'visible'});
    assert.equal(new URL(page.url()).hash,'#exposure','reload must retain exposure URL');
    assert.equal(await page.evaluate(()=>window.bodaWorkflowViewLocked('exposure')),false);
    // Upgrade from an already-open old version without the new unlock marker.
    await page.evaluate(()=>sessionStorage.removeItem('boda_workflow_unlocked_v1'));
    await page.reload({waitUntil:'domcontentloaded'});
    await page.waitForSelector('#view-exposure.active',{state:'visible'});
    assert.equal(new URL(page.url()).hash,'#exposure');
    // Clearing workflow/navigation records must restore the fresh-user gate.
    await page.evaluate(()=>{
      sessionStorage.removeItem('boda_workflow_unlocked_v1');
      sessionStorage.removeItem('wo_last_view');
      localStorage.removeItem('wo_last_view');
    });
    await page.reload({waitUntil:'domcontentloaded'});
    await page.waitForSelector('#view-upload.active',{state:'visible'});
    assert.equal(new URL(page.url()).hash,'#upload');
    console.log('MS navigation: fresh-user gate, exposure reload, legacy restore and cleared-state gate passed');
    await context.close();
  }finally{
    await browser.close();
    await new Promise(resolve=>server.close(resolve));
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
