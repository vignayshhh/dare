const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { chromium } = require('@playwright/test');
require.extensions['.css'] = () => {};
for (const ext of ['.tsx', '.ts']) require.extensions[ext] = (module, file) => {
  module._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText, file);
};
const { StickmanBody } = require('../../../src/components/circles/StickmanBody.tsx');
const { STICKMAN_ACTIVITY_SCENES: scenes } = require('../../../src/components/circles/stickmanActivityScenes.ts');
const root = path.resolve(__dirname, '../../..');
const css = ['stickman.css', 'stickman-activities.css'].map(file => fs.readFileSync(path.join(root, 'src/components/circles', file), 'utf8')).join('\n');
// Include the screen's late-loaded global styles to catch cascade regressions.
const screen = fs.readFileSync(path.join(root, 'src/components/screens/ChatListScreen.tsx'), 'utf8');
const inlineCss = [...screen.matchAll(/<style jsx global>\{`([\s\S]*?)`\}<\/style>/g)].map(m => m[1]).join('\n');
const figures = Object.entries(scenes).map(([id, scene]) => `<article><div class="sizes">${[false, true].map(compact => renderToStaticMarkup(React.createElement(StickmanBody, { activityProps: true, label: 'You', statusId: id, color: '#eee', compact, animate: true }))).join('')}</div><strong>${id}</strong></article>`).join('');
const legacy = renderToStaticMarkup(React.createElement(StickmanBody, { label: 'You', statusId: 'available', color: '#eee', animate: false }));
if (!legacy.includes('chat-presence-arm-left') || legacy.includes('<svg')) throw new Error('Legacy pose changed');
const paused = renderToStaticMarkup(React.createElement(StickmanBody, { activityProps: true, label: 'You', statusId: 'gaming', color: '#eee', animate: false }));
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Activity implementation preview</title><style>*{box-sizing:border-box}body{margin:0;background:#090c0b;color:white;font:14px system-ui;padding:30px}h1{font-size:24px}p{color:#9aa69f}.grid{display:grid;grid-template-columns:repeat(5,1fr);gap:24px}.sizes{height:140px;display:flex;align-items:center;justify-content:center;gap:10px}article{text-align:center;padding:16px 0;border-bottom:1px solid #ffffff15}.relative{position:relative}.flex{display:flex}.flex-col{flex-direction:column}.items-center{align-items:center}.justify-center{justify-content:center}.overflow-hidden{overflow:hidden}.rounded-full{border-radius:999px}.border-2{border:2px solid}.font-black{font-weight:900}.absolute{position:absolute}.origin-left{transform-origin:left}.origin-right{transform-origin:right}[class~="left-1/2"]{left:50%}[class~="top-0"]{top:0}[class~="-translate-x-1/2"]{transform:translateX(-50%)}[class~="mt-[-1px]"]{margin-top:-1px}[class~="bg-white/80"]{background:rgba(255,255,255,.8)}[class~="bg-white/75"]{background:rgba(255,255,255,.75)}[class~="bg-[#101611]"]{background:#101611}${css}${inlineCss}</style><h1>Activity animations / implemented components</h1><p>Original size + compact picker size. White props, connected hands, retained avatar.</p><main class="grid">${figures}<article>${paused}<strong>Animation off</strong></article></main></html>`;
fs.writeFileSync(path.join(__dirname, 'implementation.html'), html);
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1150, height: 800 } });
    await page.setContent(html);
    await page.screenshot({ path: path.join(__dirname, 'implementation.png'), fullPage: true });
    const active = await page.locator('.activity-stickman[data-animated="true"]').evaluateAll(nodes => nodes.length === 26 && nodes.every(n => getComputedStyle(n).animationName !== 'none'));
    const synchronized = await page.locator('.activity-stickman[data-animated="true"]').evaluateAll(nodes => nodes.every(n => {
      const motion = n.getAnimations().find(a => a.effect?.target === n);
      if (!motion) return false;
      motion.pause(); motion.currentTime = 0;
      const head = n.querySelector('.chat-stickman-head');
      const first = head.getBoundingClientRect();
      motion.currentTime = Number(motion.effect.getTiming().duration) / 2;
      const next = head.getBoundingClientRect();
      return Math.abs(first.x-next.x)+Math.abs(first.y-next.y)+Math.abs(first.width-next.width) > .05;
    }));
    if (!synchronized) throw new Error('Head does not follow whole-figure animation');
    // Inspect each phase with all limb and parent animations on the same clock.
    for (const phase of [0, .25, .5, .75]) {
      await page.locator('main').evaluate((n, phase) => {
        for (const a of n.getAnimations({ subtree: true })) { a.pause(); a.currentTime = Number(a.effect.getTiming().duration) * phase; }
      }, phase);
      await page.screenshot({ path: path.join(__dirname, 'phase-' + phase + '.png'), fullPage: true });
    }
    const activityChecks = await page.locator('main').evaluate(n => {
      const gyms = [...n.querySelectorAll('[data-status="gym"]')];
      let minimumClearance = Infinity;
      for (const gym of gyms) {
        for (let frame = 0; frame <= 16; frame++) {
          for (const a of gym.getAnimations({ subtree: true })) { a.pause(); a.currentTime = Number(a.effect.getTiming().duration) * frame / 16; }
          const legTop = Math.min(...[...gym.querySelectorAll('.chat-presence-leg')].map(e => e.getBoundingClientRect().top));
          for (const prop of gym.querySelectorAll('.activity-hand-prop')) minimumClearance = Math.min(minimumClearance, legTop - prop.getBoundingClientRect().bottom);
        }
      }
      const musicClear = [...n.querySelectorAll('[data-status="music"]')].every(figure => {
        const head = figure.querySelector('.chat-stickman-head').getBoundingClientRect();
        const note = figure.querySelector('.activity-head-cue').getBoundingClientRect();
        const phones = figure.querySelector('.activity-headphones').getBoundingClientRect();
        return note.left > head.right && phones.width > head.width * 1.2;
      });
      return { minimumClearance, musicClear };
    });
    if (activityChecks.minimumClearance <= 0 || !activityChecks.musicClear) throw new Error(JSON.stringify(activityChecks));
    console.log('Gym clearance / headphone spacing:', activityChecks);
    const pausedCount = await page.locator('[data-animated="false"]').evaluate(n => n.getAnimations({ subtree: true }).length);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const reducedCount = await page.locator('main').evaluate(n => n.getAnimations({ subtree: true }).length);
    const white = await page.locator('.activity-hand-prop').evaluateAll(nodes => nodes.length > 0 && nodes.every(n => getComputedStyle(n).color === 'rgba(255, 255, 255, 0.85)')); 
    if (!active || pausedCount || reducedCount || !white) throw new Error(JSON.stringify({ active, pausedCount, reducedCount, white }));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addStyleTag({ content: '.grid{grid-template-columns:repeat(2,1fr);gap:8px}body{padding:12px}.sizes{gap:0}' });
    await page.screenshot({ path: path.join(__dirname, 'mobile.png'), fullPage: true });
    console.log('PASS: 13 original figures, normal + compact; head movement synchronized; animation on/off; reduced motion; white hand props.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
