const{chromium,webkit}=require(process.env.DUSK_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');
const base=process.env.DUSK_URL||'http://127.0.0.1:8765';
const running=[];
async function run(type,options,name){
 const browser=await type.launch(options);running.push(browser);
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await page.addInitScript(()=>{const RealDate=Date;window.Date=class extends RealDate{constructor(...a){super(...(a.length?a:['2026-12-02T10:30:45']))}static now(){return new RealDate('2026-12-02T10:30:45').getTime()}}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(`${base}/dist/mobile/`);
 assert.deepEqual(await page.locator('.shortcut-card').evaluateAll(els=>els.map(e=>e.getAttribute('aria-label'))),['YouTube','GitHub','SoundCloud','ChatGPT']);
 const fonts=await page.evaluate(()=>FONT_CATALOG);
 assert.equal(fonts.length,12);
 let scenarios=0;
 for(const font of fonts){
  await page.evaluate(async font=>{update({clockFont:font.id,dateFont:font.id,labelFont:font.id,searchFont:font.id,uiFont:font.id,clockFormat:'24'});await document.fonts.load(`600 200px "${font.family}"`,'Съешь ещё этих мягких французских булок 10:30');await document.fonts.ready;},font);
  assert.ok(await page.evaluate(font=>Array.from(document.fonts).some(f=>f.family.replaceAll('"','')===font.family&&f.status==='loaded'),font),font.name+' did not load');
  for(const width of [320,390,430]){
   await page.setViewportSize({width,height:844});
   for(const seconds of [false,true]){
    const sizes=[];
    for(const clockSize of [64,96,128,168,200]){
     const metrics=await page.evaluate(({seconds,clockSize})=>{update({seconds,clockSize});return {size:parseFloat(getComputedStyle(clock).fontSize),width:clock.getBoundingClientRect().width,available:dashboard.clientWidth}}, {seconds,clockSize});
     sizes.push(metrics.size);
     assert.ok(metrics.width<=metrics.available+1,`${name} ${font.name}, ${width}, ${clockSize}, seconds ${seconds}: ${metrics.width}>${metrics.available}`);
     scenarios++;
    }
    assert.ok(sizes.every((x,i)=>i===0||x>sizes[i-1]),`${font.name}: clock slider stopped scaling`);
    if(font.id==='inter'&&width===320&&!seconds) console.log(`${name}: Inter / 320 px / 10:30 — sizes ${sizes.map(x=>Math.round(x)).join(', ')} px`);
   }
  }
 }
 // Every starter link accepts its own photo, independently of its built-in brand.
 await page.evaluate(()=>commit(normalize(defaults)));
 await page.locator('#open-settings').click();await page.locator('#tab-links').click();
 for(const id of ['youtube','github','soundcloud','chatgpt']){
  await page.locator(`.link-row[data-id="${id}"] [data-action="edit"]`).click();
  await page.locator('#custom-icon-file').setInputFiles('extension/assets/icon-48.png');
  await page.waitForFunction(()=>!document.querySelector('#link-editor button[type="submit"]').disabled);
  await page.locator('#link-editor button[type="submit"]').click();
 }
 assert.ok(await page.evaluate(()=>settings.links.every(link=>link.image.startsWith('data:image/png;base64,'))));
 await page.evaluate(()=>{const ids=['youtube','twitch','yandex','soundcloud','vk','mail'];const links=ids.map(id=>{const b=brands.find(b=>b.id===id);return {id:b.id,label:b.label,url:b.url,icon:'auto'}});update({links,columns:6,mobileColumns:'3'});});
 assert.equal(await page.locator('.shortcut-card').count(),4);
 assert.equal(await page.locator('[data-setting="mobileColumns"]').inputValue(),'2');
 assert.deepEqual(errors,[]);
 console.log(`${name}: 12 local fonts × 3 widths × 2 clock formats × 5 slider positions = ${scenarios} checks; photos for all four starter sites; old-default migration OK`);
 await browser.close();
}
(async()=>{await run(chromium,{executablePath:'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe'},'fonts-chromium');await run(webkit,{},'fonts-webkit')})().catch(async e=>{console.error(e);await Promise.all(running.map(b=>b.close()));process.exit(1)});
