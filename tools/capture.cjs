/* Capture product views from a fresh profile, before opening modal sheets. */
const {chromium,webkit}=require(process.env.DUSK_PLAYWRIGHT||'playwright');
const base=process.env.DUSK_URL||'http://127.0.0.1:8765';
const assert=require('node:assert/strict');
(async()=>{
 for(const [type,options,name,mobile] of [[chromium,{executablePath:'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe'},'brave',false],[webkit,{},'webkit-mobile',true]]){
  const browser=await type.launch(options);
  try{
   const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:960},isMobile:mobile,hasTouch:mobile});
   await page.addInitScript(()=>{const RealDate=Date;window.Date=class extends RealDate{constructor(...a){super(...(a.length?a:['2026-12-02T09:41:00']))}static now(){return new RealDate('2026-12-02T09:41:00').getTime()}};if(!localStorage.getItem('sumrak.settings.v1'))localStorage.setItem('sumrak.settings.v1',JSON.stringify({wallpaper:'macpaint-original',dim:36,iconStyle:'browser',showQuickAdd:false}));});
   await page.goto(`${base}/dist/mobile/`);
   assert.equal(await page.locator('.shortcut-card').count(),4);
   await page.screenshot({animations:"disabled",path:`dist/qa/${name}-start.png`});
   await page.locator('#open-settings').click();await page.selectOption('#gallery-filter','mac');
   await page.evaluate(()=>document.activeElement?.blur());
   await page.locator('.wallpaper-card img').evaluateAll(async imgs=>{await Promise.all(imgs.map(img=>{img.loading='eager';return img.decode()}))});
   await page.screenshot({animations:"disabled",path:`dist/qa/${name}-gallery.png`});
   if(!mobile){
    await page.evaluate(async()=>{
     await Promise.all(FONT_CATALOG.map(f=>document.fonts.load(`600 64px "${f.family}"`,'10:30 Среда, 2 декабря')));
     const main=document.createElement('main');main.className='font-tour';
     const title=document.createElement('h1');title.textContent='12 шрифтов. Твой характер.';main.append(title);
     const subtitle=document.createElement('p');subtitle.textContent='Шрифты часов, даты, поиска, подписей и интерфейса выбираются отдельно.';main.append(subtitle);
     const grid=document.createElement('div');grid.className='font-tour-grid';
     for(const font of FONT_CATALOG){const card=document.createElement('section');card.style.fontFamily=`"${font.family}"`;const name=document.createElement('small');name.textContent=font.name;const time=document.createElement('strong');time.textContent='10:30';const date=document.createElement('span');date.textContent='Среда, 2 декабря';card.append(name,time,date);grid.append(card)}
     main.append(grid);document.body.replaceChildren(main);
    });
    await page.addStyleTag({content:'body{background:#19171f;color:#eee8f0;margin:0;font:16px system-ui}.font-tour{padding:50px 60px}.font-tour h1{font:600 44px system-ui;margin:0 0 12px}.font-tour p{color:#aba2b7;margin:0 0 32px}.font-tour-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}.font-tour-grid section{padding:22px;border:1px solid #ffffff16;border-radius:20px;background:#ffffff05;display:flex;flex-direction:column;gap:12px}.font-tour-grid small{font:13px system-ui;color:#b29cba}.font-tour-grid strong{font-size:58px;font-weight:600;letter-spacing:-.04em}.font-tour-grid span{font-size:15px;color:#aca2b5}'});
    await page.screenshot({animations:"disabled",path:'store/fonts.png',fullPage:true});
   }
  }finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exit(1)});
