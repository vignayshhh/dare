/* Mount the real portrait and highlight card components to exercise image-load
   framing. This is a local visual check: no auth, network reads, or writes. */
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const ts = require("typescript");
const { chromium } = require("playwright");

const root = process.cwd();
const output = path.join(root, "output/weekly-highlights");
const definitions = new Map();
const aliases = {
  react: require.resolve("react").replace(/index\.js$/, "cjs/react.production.js"),
  "react/jsx-runtime": require.resolve("react/jsx-runtime").replace(/jsx-runtime\.js$/, "cjs/react-jsx-runtime.production.js"),
  "react-dom": require.resolve("react-dom").replace(/index\.js$/, "cjs/react-dom.production.js"),
  "react-dom/client": require.resolve("react-dom/client").replace(/client\.js$/, "cjs/react-dom-client.production.js"),
  scheduler: require.resolve("scheduler").replace(/index\.js$/, "cjs/scheduler.production.js"),
};

function resolveSource(request, parent) {
  if (request.includes("useUserAvatar")) return "mock-avatar-hook";
  if (request === "./Avatar") return "mock-avatar-placeholder";
  if (request === "lucide-react") return "mock-icons";
  if (request === "portraits") return path.join(root, "src/components/ui/WeekHighlightPortraits.tsx");
  if (aliases[request]) return aliases[request];
  const base = request.startsWith("@/") ? path.join(root, "src", request.slice(2))
    : request.startsWith(".") ? path.resolve(path.dirname(parent), request)
      : require.resolve(request);
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, `${base}.js`, path.join(base, "index.ts")]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  throw new Error(`Cannot resolve ${request} from ${parent}`);
}

function addModule(id, supplied) {
  if (definitions.has(id)) return id;
  definitions.set(id, "");
  let source = supplied ?? fs.readFileSync(id, "utf8");
  if (/\.tsx?$/.test(id) || supplied) source = ts.transpileModule(source, {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  source = source.replace(/require\(["']([^"']+)["']\)/g, (_, request) => {
    const dependency = resolveSource(request, id);
    if (!definitions.has(dependency)) addModule(dependency);
    return `require(${JSON.stringify(dependency)})`;
  });
  definitions.set(id, source);
  return id;
}

definitions.set("mock-avatar-hook", "exports.useUserAvatar=()=>({avatar:''});");
definitions.set("mock-avatar-placeholder", "exports.isPlaceholderAvatarUrl=u=>!u||/default-avatar\\.(png|svg)/.test(u);");
addModule("mock-icons", `const React=require("react");
  const Icon=({size=16,...props})=>React.createElement('svg',{width:size,height:size,viewBox:'0 0 24 24',...props},React.createElement('path',{d:'M5 18 18 5M6 5h12v12',fill:'none',stroke:'currentColor',strokeWidth:2}));
  exports.Sparkles=exports.TrendingUp=exports.Handshake=exports.MessageCircle=exports.Pencil=exports.ArrowUpRight=Icon;`);

const screenSource = fs.readFileSync("src/components/screens/FriendCircleScreen.tsx", "utf8");
const cardCode = `import React from 'react';
  import { Sparkles, TrendingUp, Handshake, MessageCircle, Pencil, ArrowUpRight } from 'lucide-react';
  import { WeekHighlightPortraits, highlightPeople } from 'portraits';
  ${screenSource.slice(screenSource.indexOf("const WEEK_HIGHLIGHT_META:"), screenSource.indexOf("function WeekHighlightsGrid("))}
  export { WeekHighlightCard };`;
addModule("card.tsx", cardCode);
addModule(aliases["react-dom/client"]);

function asset(file) {
  const bytes = fs.readFileSync(path.join(root, "public", file));
  const mime = file.endsWith(".webp") ? "image/webp" : "image/jpeg";
  return `data:${mime};base64,${bytes.toString("base64")}`;
}
const photos = {
  tallA: asset("images/highlights/priya-rooftop.webp"),
  tallB: asset("images/highlights/arjun-rooftop.webp"),
  squareA: asset("images/highlights/priya.jpg"),
  squareB: asset("images/highlights/arjun.jpg"),
  wide: asset("images/circle/rooftop-plans.webp"),
  // An authored geometry fixture checks that an extreme source ratio keeps
  // both its top and bottom landmarks; it is not edited portrait artwork.
  tallGuide: `data:image/svg+xml;base64,${Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="600" viewBox="0 0 200 600"><rect width="200" height="600" fill="#273c48"/><rect x="4" y="4" width="192" height="592" fill="none" stroke="#f4d36d" stroke-width="8"/><circle cx="150" cy="55" r="30" fill="#e8c28f"/><path d="M150 87v290m0-235-90 90m90-90 35 100m-35 135-65 165m65-165 35 165" fill="none" stroke="#e8c28f" stroke-width="18" stroke-linecap="round"/><text x="14" y="28" fill="white" font-size="18">TOP</text><text x="14" y="580" fill="white" font-size="18">FEET</text></svg>').toString("base64")}`,
};
const baseline = {
  id: "qa", circleId: "qa", sourceId: "qa", kind: "prediction", statement: "Will Arjun finally confess?",
  actor: { name: "Priya", avatar: photos.tallA }, target: { name: "Arjun", avatar: photos.tallB },
  action: "predicts about", targetType: "person", sourceSection: "upcoming", addedAt: "2026-11-02T12:00:00Z",
};
const scenarios = [
  { title: "Tall portraits", layout: "staggered", highlight: baseline },
  { title: "Square close-ups / turned head", layout: "staggered", highlight: { ...baseline, actor: { name: "Priya", avatar: photos.squareA }, target: { name: "Arjun", avatar: photos.squareB } } },
  { title: "Landscape + portrait", layout: "mixed", highlight: { ...baseline, actor: { name: "Priya", avatar: photos.wide } } },
  { title: "Two landscape photos", layout: "stacked", highlight: { ...baseline, actor: { name: "Priya", avatar: photos.wide }, target: { name: "Arjun", avatar: photos.wide } } },
  { title: "Solo portrait", layout: "solo", highlight: { ...baseline, targetType: "group", target: { name: "the Circle" } } },
  { title: "Solo landscape", layout: "solo", highlight: { ...baseline, actor: { name: "Priya", avatar: photos.wide }, targetType: "group", target: { name: "the Circle" } } },
  { title: "Photo + missing portrait", layout: "staggered", highlight: { ...baseline, target: { name: "Arjun" } } },
  { title: "Broken photo + missing portrait", layout: "staggered", highlight: { ...baseline, actor: { name: "Priya", avatar: "https://weekly-qa.invalid/missing.jpg" }, target: { name: "Arjun" } } },
  { title: "Extreme tall source + square", layout: "staggered", highlight: { ...baseline, actor: { name: "Tall source", avatar: photos.tallGuide }, target: { name: "Arjun", avatar: photos.squareB } } },
  { title: "Square + extreme tall source", layout: "staggered", highlight: { ...baseline, actor: { name: "Priya", avatar: photos.squareA }, target: { name: "Tall source", avatar: photos.tallGuide } } },
  { title: "Portrait + landscape", layout: "mixed", highlight: { ...baseline, target: { name: "Arjun", avatar: photos.wide } } },
];
const moduleScript = `(() => {const process={env:{NODE_ENV:'production'}}; const cache={};const modules={${[...definitions].map(([id, source]) => `${JSON.stringify(id)}:function(require,module,exports){\n${source}\n}`).join(",")}};
 function require(id){if(cache[id])return cache[id].exports;const module={exports:{}};cache[id]=module;modules[id](require,module,module.exports);return module.exports;}
 const React=require(${JSON.stringify(aliases.react)});const {createRoot}=require(${JSON.stringify(aliases["react-dom/client"])});
 const {WeekHighlightCard}=require('card.tsx');const scenarios=${JSON.stringify(scenarios)};
 const tree=React.createElement('div',{className:'qa-grid'},scenarios.map((scenario,index)=>React.createElement('section',{className:'qa-scenario',key:index},React.createElement('h2',null,scenario.title),React.createElement(WeekHighlightCard,{highlight:{...scenario.highlight,id:'qa-'+index},onOpen:()=>{},className:'qa-card'}))));
 createRoot(document.getElementById('root')).render(tree);})();`;

(async () => {
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1040, height: 1850 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("https://weekly-qa.invalid/**", route => route.abort());
  try {
    const css = fs.readFileSync("src/components/screens/circle-home-cinematic.css", "utf8");
    await page.setContent(`<style>*{box-sizing:border-box}body{margin:0;padding:24px;background:#090b0c;color:#fff;font-family:Arial}button{font:inherit}h2{margin:0 0 12px;font-size:14px;color:#aeb5b9}.qa-grid{display:grid;grid-template-columns:repeat(3,300px);gap:28px 24px}.qa-card{width:300px}.qa-scenario{min-width:0}${css}@media(max-width:600px){body{padding:20px}.qa-grid{grid-template-columns:minmax(0,1fr)}.qa-card{width:min(100%,300px)}}</style><div id="root"></div>`);
    await page.addScriptTag({ content: moduleScript });
    await page.locator(".qa-card").first().waitFor();
    await page.waitForFunction(() => Array.from(document.querySelectorAll(".qa-card img")).every(img => img.complete));
    await page.waitForTimeout(150);
    const readings = [];
    for (const width of [360, 390, 430]) {
      await page.setViewportSize({ width, height: 844 });
      const metrics = await page.evaluate(() => ({
        width: innerWidth,
        overflow: document.documentElement.scrollWidth > innerWidth,
        cards: Array.from(document.querySelectorAll(".qa-card")).map(card => ({
          height: card.getBoundingClientRect().height,
          layout: card.querySelector(".week-portraits")?.getAttribute("data-layout") || card.querySelector(".week-portraits")?.className,
          imageCount: card.querySelectorAll("img").length,
          photos: Array.from(card.querySelectorAll(".week-portrait-photo")).map(img => {
            const rect = img.getBoundingClientRect();
            const cardRect = card.getBoundingClientRect();
            const style = getComputedStyle(img);
            const scale = style.objectFit === "contain"
              ? Math.min(rect.width / img.naturalWidth, rect.height / img.naturalHeight)
              : Math.max(rect.width / img.naturalWidth, rect.height / img.naturalHeight);
            return {
              loaded: img.complete && img.naturalWidth > 0,
              fit: style.objectFit,
              frameWithinCard: rect.left >= cardRect.left - 1 && rect.right <= cardRect.right + 1 && rect.top >= cardRect.top - 1 && rect.bottom <= cardRect.bottom + 1,
              sourceRatio: img.naturalWidth / img.naturalHeight,
              // Rectangle coverage excludes the intentional soft perimeter mask.
              visibleSourceFraction: Math.min(1, rect.width / (scale * img.naturalWidth)) * Math.min(1, rect.height / (scale * img.naturalHeight)),
            };
          }),
          text: card.querySelector(".circle-week-highlight-statement")?.textContent,
        })),
      }));
      assert.equal(metrics.overflow, false, `page overflow at ${width}`);
      for (const [index, card] of metrics.cards.entries()) {
        assert.equal(card.height, 380, "card height changed");
        assert.equal(card.layout, scenarios[index].layout, `${scenarios[index].title}: aspect-ratio layout did not adapt`);
        assert.equal(card.text, baseline.statement, "declaration changed");
        for (const photo of card.photos) {
          assert.equal(photo.loaded, true, "foreground photo did not load");
          assert.equal(photo.fit, "contain", "foreground photo is cropped to fill");
          assert.equal(photo.frameWithinCard, true, "foreground photo frame extends outside card");
          assert.ok(photo.visibleSourceFraction >= 0.98, "foreground crop removes source content");
        }
      }
      readings.push(metrics);
    }
    await page.setViewportSize({ width: 1040, height: 1850 });
    await page.screenshot({ path: path.join(output, "adaptive-portraits.png"), fullPage: true });
    assert.deepEqual(errors, [], "browser errors");
    fs.writeFileSync(path.join(output, "adaptive-portrait-metrics.json"), JSON.stringify(readings, null, 2));
    console.log(JSON.stringify({ scenarios: scenarios.length, widths: readings.map(value => value.width), browserErrors: errors, screenshot: "output/weekly-highlights/adaptive-portraits.png", layouts: readings[0].cards.map(card => card.layout) }));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
