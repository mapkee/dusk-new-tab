/* npm install --no-save playwright; npx playwright install webkit */
const { chromium, webkit } = require(process.env.DUSK_PLAYWRIGHT || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const base = process.env.DUSK_URL || 'http://127.0.0.1:8765';
const key = 'sumrak.settings.v1';
const running = [];
fs.mkdirSync('dist/qa', {recursive:true});

async function check(browserType, options, name, mobile) {
  const browser = await browserType.launch(options);
  running.push(browser);
  const context = await browser.newContext({viewport: mobile ? {width:390,height:844} : {width:1440,height:960}, deviceScaleFactor:1, isMobile:mobile, hasTouch:mobile, acceptDownloads:true});
  await context.addInitScript(() => { const RealDate=Date; window.Date=class extends RealDate { constructor(...args){ super(...(args.length?args:['2026-12-02T09:41:00'])); } static now(){return new RealDate('2026-12-02T09:41:00').getTime();} }; });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('requestfailed',r=>{if(r.url().includes('favicon')) console.log(r.url(),r.failure());});
  await page.goto(`${base}/dist/mobile/`);
  await page.locator('#clock').waitFor();
  assert.equal(await page.locator('.shortcut-card').count(), 4);
  await page.getByRole('button',{name:'Настройки',exact:true}).click();
  await page.locator('#tab-wallpaper').click();
  await page.selectOption('#gallery-filter','mac');
  assert.equal(await page.locator('.wallpaper-card').count(), 42);
  const files = await page.locator('.wallpaper-card').evaluateAll(cards => cards.map(c => c.querySelector('img').getAttribute('src')));
  for (const src of files) {
    assert.ok(src.startsWith('assets/macos/'));
    assert.ok(await page.evaluate(async src => { const i = new Image(); i.src=src; await i.decode(); return i.naturalWidth>0; },src));
  }
  const full = await page.evaluate(async () => {
    let count=0;
    for (const item of WALLPAPERS.filter(i=>i.collection==='mac')) { const img=new Image(); img.src=wallpaperImage(item); await img.decode(); count++; img.src=''; }
    return count;
  });
  assert.equal(full,42);
  await page.locator('.wallpaper-card[data-id="mac-12-monterey-dark"]').click();
  await page.waitForFunction(k => JSON.parse(localStorage.getItem(k))?.wallpaper==='mac-12-monterey-dark',key);
  await page.locator('#tab-clock').click();
  for (const seconds of [false,true]) {
    await page.locator('[data-setting="seconds"]').setChecked(seconds);
    assert.equal(await page.locator('#clock .clock-separator').count(),seconds?2:1);
    const sizes=[];
    for (const n of [64,96,128,168,200]) {
      await page.locator('[data-setting="clockSize"]').evaluate((el,n)=>{ el.value=n; el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); },n);
      sizes.push(await page.locator('#clock').evaluate(el=>parseFloat(getComputedStyle(el).fontSize)));
    }
    assert.ok(sizes.every((x,i)=>i===0||x>sizes[i-1]),JSON.stringify(sizes));
    const dots=await page.locator('#clock .clock-separator').first().evaluate(el=>{
      const a=getComputedStyle(el,'::before'), b=getComputedStyle(el,'::after');
      return {a:parseFloat(a.width),b:parseFloat(b.width),top:parseFloat(a.top),bottom:parseFloat(b.top)};
    });
    assert.ok(dots.a>0&&dots.a===dots.b&&dots.top<dots.bottom);
  }
  // Every range must preview and persist both ends, including migrated defaults.
  const ranges = await page.locator('[data-setting][type="range"]').evaluateAll(els=>els.map(e=>({key:e.dataset.setting,min:+e.min,max:+e.max})));
  for (const field of ranges) {
    for (const value of [field.min,field.max]) {
      await page.locator(`[data-setting="${field.key}"]`).evaluate((el,value)=>{el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));},value);
      assert.equal(await page.evaluate(({key,setting})=>JSON.parse(localStorage.getItem(key))[setting],{key,setting:field.key}),value);
    }
  }
  await page.evaluate(k=>{localStorage.setItem(k,JSON.stringify({clockSize:143,wallpaper:'mac-12-monterey-dark'}));},key);
  await page.reload();
  await page.getByRole('button',{name:'Настройки',exact:true}).click();
  await page.locator('#tab-clock').click();
  assert.equal(await page.locator('[data-setting="colonSize"]').inputValue(),'7');
  await page.locator('.exact-value').evaluateAll(els=>els.forEach(el=>{if(!el.value) throw Error('Empty exact value')}));
  await page.locator('#close-settings').click();
  await page.screenshot({path:`dist/qa/${name}-start.png`});
  await page.getByRole('button',{name:'Установить Dusk',exact:true}).click();
  assert.ok(await page.locator('#install-guide').isVisible());
  await page.screenshot({path:`dist/qa/${name}-install.png`});
  await page.getByRole('button',{name:'Понятно',exact:true}).click();
  await page.getByRole('button',{name:'Настройки',exact:true}).click();
  await page.locator('#tab-wallpaper').click();
  await page.selectOption('#gallery-filter','mac');
  await page.screenshot({path:`dist/qa/${name}-gallery.png`});
  await page.locator('#close-settings').click();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow');
  {
    console.log(`${name}: checking export and offline cache`);
    const downloadPromise=page.waitForEvent('download');
    await page.getByRole('button',{name:'Настройки',exact:true}).click();
    await page.locator('#export-settings').click();
    const download=await downloadPromise;
    await download.saveAs('dist/qa/export.json');
    const exported=JSON.parse(fs.readFileSync('dist/qa/export.json','utf8'));
    assert.ok(exported.settings || exported.wallpaper || exported.data);
    await page.locator('#settings-file').setInputFiles('dist/qa/export.json');
    await page.locator('#close-settings').click();
    if (!mobile) {
    await page.evaluate(()=>Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('Service worker installation timed out')),20000))]));
    await page.reload();
    await context.setOffline(true);
    await page.reload();
    assert.equal(await page.locator('.shortcut-card').count(),4);
    await page.getByRole('button',{name:'Настройки',exact:true}).click();
    await page.selectOption('#gallery-filter','mac');
    await page.locator('.wallpaper-card[data-id="mac-10-14-day-6k"]').click();
    await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k))?.wallpaper==='mac-10-14-day-6k',key);
    await context.setOffline(false);
    }
  }
  if (!await page.locator('#settings').evaluate(el=>el.open)) await page.getByRole('button',{name:'Настройки',exact:true}).click();
  console.log(`${name}: checking custom shortcut`);
  await page.locator('#tab-links').click();
  await page.locator('#add-link').click();
  await page.locator('#link-title').fill('Test');
  await page.locator('#link-url').fill(`${base}/example`);
  await page.locator('#link-tone').selectOption('color');
  await page.locator('#link-scale').selectOption('85');
  await page.locator('#link-editor button[type="submit"]').click();
  assert.equal(await page.locator('.shortcut-card').count(),5);
  await page.locator('.shortcut-card').last().locator('.site-icon').waitFor();
  assert.equal(await page.locator('.shortcut-card').last().locator('.shortcut-icon').getAttribute('data-tone'),'color');
  assert.equal(await page.locator('.shortcut-card').last().locator('.shortcut-icon').evaluate(el=>el.style.getPropertyValue('--glyph-size')),'85%');
  await page.locator('.link-row').last().locator('[data-action="delete"]').click();
  assert.equal(await page.locator('.shortcut-card').count(),4);
  const second=await context.newPage();
  await second.goto(`${base}/dist/mobile/`);
  await page.locator('#pane-links .appearance-tuning summary').click();
  await page.locator('[data-setting="linkLabels"]').uncheck();
  await second.waitForFunction(()=>Array.from(document.querySelectorAll('.shortcut-label')).every(el=>el.hidden));
  await second.close();
  await page.locator('#close-settings').click();
  for (const width of [320,375,430,768,1024,1440]) {
    await page.setViewportSize({width,height:844});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`overflow at ${width}`);
  }
  assert.deepEqual(errors,[]);
  console.log(`${name}: 42 previews + 42 backgrounds, clock/dots, ${ranges.length} ranges, migration, install, layout OK`);
  await browser.close();
}
(async()=>{
 await check(chromium,{executablePath:process.env.DUSK_BROWSER || 'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe'},'brave',false);
 await check(webkit,{},'webkit-mobile',true);
})().catch(async e=>{console.error(e);await Promise.all(running.map(b=>b.close()));process.exit(1)});
