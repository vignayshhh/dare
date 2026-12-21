const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const target = path.join(root, 'public', 'preview-gallery');
const groups = ['design-mockups', 'docs/mockups', 'output/visualizations', 'output/weekly-highlights'];
const allowed = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg']);
const entries = [];

function visit(directory, group) {
  if (!fs.existsSync(directory)) return;
  for (const item of fs.readdirSync(directory, { withFileTypes: true })) {
    const source = path.join(directory, item.name);
    if (item.isDirectory()) {
      if (!/^(chat-reference-results|test-results|playwright-report)$/i.test(item.name)) visit(source, group);
      continue;
    }
    if (!item.isFile() || !allowed.has(path.extname(item.name).toLowerCase())) continue;
    const relative = path.relative(root, source).replaceAll('\\', '/');
    const destination = path.join(target, relative);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(source, destination);
    entries.push({
      group: group.replaceAll('/', ' / '),
      title: path.basename(item.name, path.extname(item.name)).replaceAll(/[-_]/g, ' '),
      url: '/preview-gallery/' + relative.split('/').map(encodeURIComponent).join('/'),
    });
  }
}

for (const group of groups) visit(path.join(root, group), group);
entries.sort((a, b) => a.group.localeCompare(b.group) || a.title.localeCompare(b.title));
fs.writeFileSync(path.join(root, 'src', 'app', 'previews', 'manifest.json'), JSON.stringify(entries, null, 2) + '\n');
console.log(`Prepared ${entries.length} visual previews`);
