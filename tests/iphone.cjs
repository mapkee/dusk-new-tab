const {chromium,webkit}=require(process.env.DUSK_PLAYWRIGHT||'playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const path=require('node:path');
const origin=process.env.DUSK_URL||'http://127.0.0.1:8765';
const key='sumrak.settings.v1';
const live=[];
async function run(type,options,name){
 const fixture=path.resolve(`dist/qa/upgrade-${name}`);
 fs.mkdirSync(fixture,{recursive:true});
 fs.cpSync('dist/qa/old-source/dist/mobile',fixture,{recursive:true});
 const browser=await type.launch(options); live.push(browser);
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await context.addInitScript(()=>{window.createImageBitmap=undefined});
 const page=await context.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(`${origin}/dist/qa/upgrade-${name}/`);
 await page.evaluate(()=>navigator.serviceWorker.ready);
 await page.reload();
 await page.evaluate(k=>localStorage.setItem(k,JSON.stringify({clockSize:143,wallpaper:'mac-12-monterey-dark',links:[{id:'one',label:'Мой сайт',url:'https://example.com',icon:'initial'}]})),key);
 await page.reload();
 assert.equal(await page.locator('.shortcut-card').count(),1);
 // Keep the 1.4 tab open while the server receives the new build.
 fs.cpSync('dist/mobile',fixture,{recursive:true});
 fs.utimesSync(path.join(fixture,'sw.js'),new Date(),new Date(Date.now()+3000));
 await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()});
 await page.waitForFunction(()=>document.querySelector('.app-info')?.textContent.includes('1.9.0'),{},{timeout:30000}).catch(async e=>{console.log(await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();return {active:r.active?.state,waiting:r.waiting?.state,installing:r.installing?.state,caches:await caches.keys()}}));throw e});
 assert.equal(await page.locator('.shortcut-card').count(),1);
 assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).clockSize,key),143);
 await page.locator('#open-settings').click();await page.locator('#tab-links').click();await page.locator('#add-link').click();
 await page.locator('#link-title').fill('Новый сайт');
 await page.locator('#link-url').fill(`${origin}/example`);
 await page.locator('#custom-icon-file').setInputFiles('extension/assets/icon-48.png');
 await page.waitForFunction(()=>!document.querySelector('#link-editor button[type="submit"]').disabled);
 await page.locator('#use-icon-ink').check();
 await page.locator('#icon-ink').evaluate(el=>{el.value='#ff5577';el.dispatchEvent(new Event('input',{bubbles:true}))});
 await page.locator('#link-radius').selectOption('50');
 await page.locator('#link-opacity').selectOption('65');
 await page.locator('#link-editor button[type="submit"]').click();
 const link=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).links.at(-1),key);
 assert.ok(link.image.startsWith('data:image/png'));assert.equal(link.radius,50);assert.equal(link.opacity,65);
 assert.equal(link.ink,'#ff5577');
 assert.equal(await page.locator('#dusk-ink-ff5577 feFlood').getAttribute('flood-color'),'#ff5577');
 await page.locator('#tab-clock').click();
 for(const [setting,value] of [['clockSize',180],['colonSize',12],['dateSize',18]]){
  await page.locator(`[data-setting="${setting}"]`).evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));},value);
 }
 assert.ok(await page.locator('#clock-preview .clock-separator').count());
 await page.screenshot({path:`dist/qa/${name}-clock.png`});
 for(const tab of ['wallpaper','clock','links','search','layout']){
  await page.locator(`#tab-${tab}`).click();
  for (const summary of await page.locator(`#pane-${tab} .appearance-tuning:not([open]) summary`).all()) await summary.click();
  const inputs=page.locator(`#pane-${tab} [data-setting]`);
  for(let i=0;i<await inputs.count();i++){
   await inputs.nth(i).scrollIntoViewIfNeeded();
   assert.ok(await inputs.nth(i).isVisible(),`${tab}: unreachable setting`);
  }
 }
 await page.locator('[data-setting="mobileColumns"]').selectOption('4');
 await page.locator('[data-setting="mobileColumns"]').selectOption('2');
 await page.locator('[data-setting="mobileColumns"]').selectOption('3');
 await page.locator('#tab-links').click();
 for(const [preset,style] of [['color','color'],['minimal','bare'],['smoke','glass']]){
  await page.locator(`[data-appearance="${preset}"]`).click();
  assert.equal(await page.locator('#dashboard').getAttribute('data-icon-style'),style);
 }
 await page.locator('#tab-wallpaper').click();
 await page.locator('#download-wallpapers').click();
 await page.waitForFunction(()=>document.querySelector('#offline-pack-status').textContent.includes('Вся коллекция'),{},{timeout:120000});
 // WebKit's Windows offline emulation also blocks new blob URLs. Validate
 // cached bytes there; exercise disconnected network requests in Chromium.
 await context.setOffline(type!==webkit);
 const cachedWallpapers=await page.evaluate(async cacheOnly=>{
  let count=0;
  for(const item of WALLPAPERS){
   if(!item.image)continue;
   const url=new URL(wallpaperImage(item),location.href).href;
   const saved=await caches.match(url);
   if(!saved)throw Error(`Missing offline file: ${item.id}`);
   const blobURL=cacheOnly?URL.createObjectURL(await saved.blob()):null;
   const image=new Image();image.src=blobURL||url;
   try{await image.decode();}catch(e){throw Error(`${item.id}: ${e.message}`);}
   image.src='';if(blobURL)URL.revokeObjectURL(blobURL);count++;
  }
  return count;
 },type===webkit);
 assert.equal(cachedWallpapers,77,'Every photo and vector must decode offline');
 await context.setOffline(false);
 await page.locator('#close-settings').click();
 for(const width of [320,375,390,430]){
  await page.setViewportSize({width,height:844});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:`dist/qa/${name}-${width}.png`});
 }
 assert.deepEqual(errors,[]);
 console.log(`${name}: open 1.4 tab upgraded to 1.9, settings preserved, every setting reachable, PNG upload without createImageBitmap, complete HQ photo pack OK`);
 await browser.close();
}
(async()=>{await run(chromium,{executablePath:'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe'},'iphone-chromium');await run(webkit,{},'iphone-webkit')})().catch(async e=>{console.error(e);await Promise.all(live.map(b=>b.close()));process.exit(1)});
