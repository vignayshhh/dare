import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const directory = path.dirname(fileURLToPath(import.meta.url));
const fragment = fs.readFileSync(path.join(directory, 'dare-mobile-story-rail.html'), 'utf8');
const assets = 'C:/Users/Admin/.codex/plugins/cache/openai-bundled/visualize/1.0.55/skills/visualize/assets';
const stylesheet = fs.readFileSync(path.join(assets, 'visualize.css'), 'utf8');
const kit = fs.readFileSync(path.join(assets, 'visualize.html'), 'utf8').replace(/<script\s+src="[^"]+"\s*><\/script>/g, '');
const content = kit.replace('<!--__INLINE_VISUALIZATION_FRAGMENT__-->', fragment);
const previewPath = path.join(directory, 'dare-mobile-story-rail.preview.html');
fs.writeFileSync(previewPath, '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+stylesheet+'\nbody{margin:0;padding:0;background:#191919;color:#eee}</style></head><body>'+content+'</body></html>');

const browser = await chromium.launch({headless:true});
const page = await browser.newPage({viewport:{width:430,height:440},deviceScaleFactor:2,reducedMotion:'reduce'});
const errors=[];
page.on('pageerror',error=>errors.push(String(error)));
await page.goto(pathToFileURL(previewPath).href);
await page.waitForSelector('.viz-carousel-next');
const findings=[];
for(const width of [320,360,390,430]) {
  await page.setViewportSize({width,height:440});
  await page.locator('.rail-product').evaluateAll((elements,width)=>elements.forEach(element=>element.style.setProperty('--rail-width',width+'px')),width);
  const finding=await page.locator('.rail-refined').evaluate(element=>{
    const track=element.querySelector('.rail-track');
    const first=element.querySelector('.rail-head').getBoundingClientRect();
    const person=element.querySelector('.rail-person').getBoundingClientRect();
    const arms=element.querySelector('.rail-arm').getBoundingClientRect();
    return {width:element.getBoundingClientRect().width,headWidth:first.width,headHeight:first.height,slotWidth:person.width,scrollable:track.scrollWidth>track.clientWidth,pageOverflows:document.documentElement.scrollWidth>window.innerWidth,armsPresent:arms.width>0};
  });
  if(finding.headWidth!==80||finding.headHeight!==80||finding.slotWidth!==88||finding.pageOverflows||!finding.scrollable)throw new Error(JSON.stringify(finding));
  findings.push(finding);
}
await page.setViewportSize({width:430,height:440});
await page.locator('.rail-product').evaluateAll(elements=>elements.forEach(element=>element.style.setProperty('--rail-width','390px')));
await page.screenshot({path:path.join(directory,'story-rail-refined.png')});
await page.locator('.rail-refined button[data-name="Maya"]').click();
if(await page.locator('.rail-refined button[data-name="Maya"]').getAttribute('data-seen')!=='true')throw new Error('Seen-state interaction failed');
await page.getByRole('button',{name:'Next variant',exact:true}).click();
if(await page.locator('[data-variant="Current rail"]').isHidden())throw new Error('Variant navigation failed');
await page.screenshot({path:path.join(directory,'story-rail-current.png')});
if(errors.length)throw new Error(errors.join('\n'));
console.log(JSON.stringify({findings,variantNavigation:'passed',seenState:'passed',consoleErrors:errors,fragmentBytes:Buffer.byteLength(fragment)},null,2));
await browser.close();
