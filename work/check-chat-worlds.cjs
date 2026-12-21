const { chromium } = require('@playwright/test');
(async () => {
 const browser = await chromium.launch();
 const page = await browser.newPage({viewport:{width:430,height:1300}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file:///'+process.cwd().replaceAll('\\','/')+'/work/chat-worlds-preview.html');
 await page.waitForTimeout(800);
 const frame=page.frames()[1];
 for(const width of [320,430]) {
  await page.setViewportSize({width,height:1300});
  for(const name of ['Secret Scrapbook','Club Poster','Camera Roll']) {
   await frame.evaluate(name=>document.querySelectorAll('[data-variant]').forEach(el=>el.hidden=el.dataset.variant!==name),name);
   console.log(await frame.evaluate(()=>({name:document.querySelector('[data-variant]:not([hidden])').dataset.variant,width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth,height:document.querySelector('[data-variant]:not([hidden]) .world').getBoundingClientRect().height})));
   if(width===430) await page.screenshot({path:'work/'+name.replaceAll(' ','-')+'.png',fullPage:true});
  }
 }
 await frame.locator('.film input').fill('Looks good');
 await frame.locator('.film .send').click();
 console.log('send',await frame.getByText('Looks good',{exact:true}).count(),'errors',errors);
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
