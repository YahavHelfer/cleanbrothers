const {createRequire}=require("node:module");
const {resolve}=require("node:path");
const load=createRequire(resolve("package.json"));
const {chromium,webkit}=load("@playwright/test");
const fs=require('node:fs');
const assert=require("node:assert/strict");
const content=fs.readFileSync(resolve(__dirname,'index.html'),'utf8');
const origin="https://local.invalid/";
(async()=>{
for(const browserType of [chromium]){
 let browser;
 try {
   browser=await browserType.launch({headless:true,executablePath:await require('/tmp/qa/node_modules/@sparticuz/chromium').executablePath(),args:require('/tmp/qa/node_modules/@sparticuz/chromium').args,timeout:20000});
   const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:false,serviceWorkers:'block'});
   const requests=[];
   await context.route('**/*',route=>{
     if(route.request().url()===origin)return route.fulfill({status:200,body:content,contentType:'text/html'});
     requests.push('blocked');return route.abort();
   });
   for (const scenario of ['same','phone edit','same clip','consent revoked','GA4 9s']){
     const page=await context.newPage();
     page.setDefaultTimeout(7000);
     const failures=[];page.on('pageerror',e=>failures.push(e.message));
     await page.goto(origin);
     await page.selectOption('#mode','brief');
     await page.waitForSelector("details[open] form");
     await page.check('#loss'); if(scenario==='GA4 9s') await page.check('#delay');
     if(scenario==='same clip') await page.setInputFiles("input[name=clip]",{name:"sample.mp4",mimeType:"video/mp4",buffer:Buffer.from("synthetic")});
     await page.click('#run');
     await page.waitForFunction(()=>document.getElementById('results').textContent.includes('reply lost'));
     if(scenario==='phone edit')await page.fill('input[name=phone]','0500000001');
     if(scenario==='consent revoked')await page.selectOption('#choice','rejected');
     await page.click('form button[type=submit]');
     await page.waitForSelector('#brief [role=status]');
     if(scenario==="GA4 9s"){
 const before=await page.locator('#results').innerText();assert.ok(before.includes("GA4 0"),before);
 await new Promise(r=>setTimeout(r,8800));
 await page.click('#ready');await page.click('#ready');
 await page.waitForFunction(()=>document.getElementById('results').textContent.includes('GA4 1'));
}
const result=await page.locator('#results').innerText();
     const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth);
     assert.equal(overflow,false);
     assert.deepEqual(failures,[]);
     const expected=scenario==='consent revoked'?0:1;
     assert.ok(result.startsWith('POST 2 | CRM '+(scenario==='phone edit'?2:1)+' | GA4 '+expected+' | Ads '+expected+' | Meta '+expected),result);
     assert.ok(result.includes('network blocked 0'));
     assert.deepEqual(requests,[]);
     console.log(browserType.name(),scenario,"PASS",result.split('\n')[0]);
     await page.close();
   }
 }catch(error){ console.log(browserType.name(),'unavailable or failed:',String(error).slice(0,1100));process.exitCode=1; }
 finally{await browser?.close()}
}
})()
