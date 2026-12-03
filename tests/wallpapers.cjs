const{chromium,webkit}=require(process.env.DUSK_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');
const base=process.env.DUSK_URL||'http://127.0.0.1:8765';
const running=[];
async function run(type,options,name){
 const browser=await type.launch(options);running.push(browser);
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(`${base}/dist/mobile/`);
 assert.ok(!await page.locator('.quick-add').isVisible());
 await page.locator('#open-settings').click();
 assert.equal(await page.locator('#current-wallpaper-name').textContent(),'Графит');
 assert.equal(await page.locator('.wallpaper-card').count(),78);
 assert.equal(await page.locator('.gallery-section-heading').count(),4);
 await page.locator('#wallpaper-grid img').evaluateAll(async imgs=>{for(const img of imgs){if(img.hidden||!img.getAttribute('src'))continue;img.loading='eager';await img.decode()}});
 await page.selectOption('#gallery-filter','classic');assert.equal(await page.locator('.wallpaper-card').count(),20);
 await page.selectOption('#gallery-filter','retro');assert.equal(await page.locator('.wallpaper-card').count(),5);
 await page.locator('.wallpaper-card[data-id="macpaint-original"]').click();
 await page.waitForFunction(()=>settings.wallpaper==='macpaint-original');
 assert.ok(await page.locator('#current-wallpaper-quality').textContent().then(s=>s.includes('1586 × 992')));
 await page.selectOption('#gallery-filter','mac');
 await page.locator('#locate-wallpaper').click();
 assert.equal(await page.locator('.wallpaper-card').count(),1);
 assert.equal(await page.locator('.wallpaper-card').getAttribute('data-id'),'macpaint-original');
 await page.locator('#wallpaper-search').fill('');await page.selectOption('#gallery-filter','mac');
 await page.locator('.wallpaper-card[data-id="mac-10-10-6k"]').click();
 await page.waitForFunction(()=>settings.wallpaper==='mac-10-10-6k');
 assert.ok(await page.evaluate(()=>root.style.getPropertyValue('--wall-image').includes('-phone.webp')));
 const pixels=await page.evaluate(async()=>{const image=new Image();image.src=wallpaperImage(wallpaperById.get(settings.wallpaper));await image.decode();return [image.naturalWidth,image.naturalHeight]});assert.ok(pixels[1]>=3000);
 await page.selectOption('#gallery-filter','local');
 for(let i=0;i<5;i++){const previous=await page.evaluate(()=>settings.wallpaper);await page.locator('#random-wallpaper').click();await page.waitForFunction(previous=>settings.wallpaper!==previous,previous)}
 await page.locator('#tab-layout').click();await page.locator('#pane-layout > .appearance-tuning').first().locator('summary').click();
 await page.locator('[data-setting="tabTitle"]').fill('Моя стартовая');await page.locator('[data-setting="tabTitle"]').press('Tab');assert.equal(await page.title(),'Моя стартовая');
 await page.locator('[data-setting="tabTime"]').check();assert.ok((await page.title()).endsWith(' · Моя стартовая'));
 for(const icon of ['sun','moon','none']){await page.selectOption('[data-setting="tabIcon"]',icon);assert.ok((await page.locator('link[rel="icon"]').getAttribute('href')).startsWith('data:image/svg+xml'))}
 await page.locator('#tab-icon-file').setInputFiles('extension/assets/icon-48.png');
 await page.waitForFunction(()=>settings.tabIcon==='custom');
 assert.ok((await page.locator('link[rel="icon"]').getAttribute('href')).startsWith('data:image/png;base64,'));
 await page.reload();assert.ok((await page.title()).endsWith(' · Моя стартовая'));assert.ok((await page.locator('link[rel="icon"]').getAttribute('href')).startsWith('data:image/png;base64,'));
 await page.evaluate(()=>{const old={...settings,showQuickAdd:true};delete old.quickAddDefaultVersion;localStorage.setItem(storageKey,JSON.stringify(old))});await page.reload();assert.ok(!await page.locator('.quick-add').isVisible());
 await page.locator('#open-settings').click();await page.locator('#tab-links').click();await page.locator('#pane-links .appearance-tuning summary').click();await page.locator('[data-setting="showQuickAdd"]').check();await page.locator('#close-settings').click();assert.ok(await page.locator('.quick-add').isVisible());await page.reload();assert.ok(await page.locator('.quick-add').isVisible());
 assert.deepEqual(errors,[]);
 console.log(`${name}: 78 thumbnails, sections, exact MacPaint, 3200px phone image, random choices, hidden-default migration, tab title/time/custom favicon persistence OK`);
 await browser.close();
}
(async()=>{await run(chromium,{executablePath:'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe'},'wallpapers-chromium');await run(webkit,{},'wallpapers-webkit')})().catch(async e=>{console.error(e);await Promise.all(running.map(b=>b.close()));process.exit(1)});
