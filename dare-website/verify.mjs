import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFile, stat, readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';

const root = path.dirname(fileURLToPath(import.meta.url));
const files = ['index.html', 'styles.css', 'app.js', 'stickmen.js', 'stickmen.css', 'product-previews.js', 'product-previews.css', 'assets/event-preview.js', 'assets/event-preview.css'];
const errors = [];
const warnings = new Set();
let checkedReferences = 0;
const html = await readFile(path.join(root, 'index.html'), 'utf8');
const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]);
for (const id of new Set(ids)) if (ids.filter(value => value === id).length > 1) errors.push(`Duplicate HTML id: ${id}`);
if (!/<html\b[^>]*\blang=/i.test(html)) errors.push('Document language is missing.');
if (!/<meta\b[^>]*name=["']viewport["']/i.test(html)) errors.push('Viewport metadata is missing.');
if (!/<title>[^<]+<\/title>/i.test(html)) errors.push('Page title is missing.');

async function checkReference(reference, from) {
  if (!reference || /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(reference) || reference.includes('${')) return;
  if (reference.startsWith('#')) {
    if (from === 'index.html' && reference.length > 1 && !ids.includes(reference.slice(1))) errors.push(`${from}: missing anchor ${reference}`);
    return;
  }
  let local;
  try { local = decodeURIComponent(reference.split(/[?#]/)[0]); } catch { errors.push(`${from}: invalid URI ${reference}`); return; }
  const target = local.startsWith('/') ? path.resolve(root, `.${local}`) : path.resolve(root, path.dirname(from), local);
  const relative = path.relative(root, target);
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) { errors.push(`${from}: reference escapes website: ${reference}`); return; }
  const normalized = relative.split(path.sep).join('/');
  if (!files.includes(normalized) && !normalized.startsWith('assets/')) { errors.push(`${from}: non-production reference ${reference}`); return; }
  try { if (!(await stat(target)).isFile()) errors.push(`${from}: expected file ${reference}`); }
  catch { errors.push(`${from}: missing ${reference}`); }
  checkedReferences += 1;
}

for (const file of files) {
  let content;
  try { content = await readFile(path.join(root, file), 'utf8'); } catch { errors.push(`Required file missing: ${file}`); continue; }
  if (!content.trim()) errors.push(`Empty file: ${file}`);
  if (file.endsWith('.js')) {
    const syntax = spawnSync(process.execPath, ['--check', path.join(root, file)], { encoding: 'utf8' });
    if (syntax.error?.code === 'EPERM' || syntax.error?.code === 'EACCES') warnings.add('Sandbox blocks child-process syntax checks. Run node --check on app.js, stickmen.js and product-previews.js separately.');
    else if (syntax.status !== 0) errors.push(`${file}: JavaScript syntax check failed\n${syntax.stderr || syntax.error?.message || ''}`);
    for (const match of content.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)["'](\.[^"']+)["']/g)) await checkReference(match[1], file);
  }
  if (file.endsWith('.html')) for (const match of content.matchAll(/\b(?:src|href|poster)=["']([^"']+)["']/g)) await checkReference(match[1], file);
  if (file.endsWith('.css')) for (const match of content.matchAll(/url\(\s*["']?([^\s)"']+)["']?\s*\)/g)) await checkReference(match[1], file);
  // Asset URLs emitted into HTML resolve against the page, not the JS module.
  if (file.endsWith('.js')) for (const match of content.matchAll(/["'`](\.?\/?assets\/[^"'`]+)["'`]/g)) await checkReference(match[1], 'index.html');
}

try {
  const outputEntries = await readdir(path.join(root, 'dist'));
  for (const entry of outputEntries) if (![...files, 'assets'].includes(entry)) errors.push(`Unexpected production build entry: dist/${entry}`);
} catch (error) { if (error.code !== 'ENOENT') throw error; }

for (const warning of warnings) console.warn(warning);
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
else console.log(`Static integrity passed: ${files.length} production files, ${checkedReferences} local references, ${ids.length} unique HTML IDs${warnings.size ? '' : ', JavaScript syntax'}. Browser interaction/layout QA is separate.`);

