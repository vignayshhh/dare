const fs = require('fs');
const { chromium } = require('@playwright/test');
(async () => {
  const browser = await chromium.launch({headless:true});
  const page = await browser.newPage({viewport:{width:736,height:1000},deviceScaleFactor:1});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.setContent(fs.readFileSync('output/visualizations/dare-my-day.html','utf8'),{waitUntil:'domcontentloaded'});
  await page.screenshot({path:'output/visualizations/day-chats-qa.png',fullPage:true});
  await page.getByRole('button',{name:'Your day',exact:true}).click();
  await page.getByRole('button',{name:'Great',exact:true}).click();
  await page.locator('#dd-note').fill('Finally finished the presentation.');
  await page.getByRole('button',{name:'Just sharing',exact:true}).click();
  await page.screenshot({path:'output/visualizations/day-compose-qa.png',fullPage:true});
  await page.getByRole('button',{name:'Share my day',exact:true}).click();
  if(!await page.getByText('Your day is shared with your Circle.').isVisible())throw Error('Share failed');
  await page.getByRole('button',{name:'Friend’s day',exact:true}).click();
  await page.screenshot({path:'output/visualizations/day-friend-qa.png',fullPage:true});
  await page.getByRole('button',{name:'Reply privately',exact:true}).click();
  await page.getByRole('button',{name:'Send private reply',exact:true}).click();
  if(!await page.getByText('Reply sent',{exact:true}).isVisible())throw Error('Reply failed');
  await page.setViewportSize({width:320,height:1000});
  for(const screen of ['Chats','Your day','Friend’s day','Private reply']){
    await page.getByRole('button',{name:screen,exact:true}).first().click();
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth);
    if(overflow)throw Error('Overflow at 320px: '+screen);
  }
  await page.screenshot({path:'output/visualizations/day-narrow-qa.png',fullPage:true});
  console.log(JSON.stringify({flows:'share, mood, note, audience controls, private reply passed',mobile:'4 screens fit 320px',errors}));
  await browser.close();
  if(errors.length)process.exit(1);
})();
