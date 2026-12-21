import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cp, mkdir, rm, stat, readdir, readFile, writeFile } from 'node:fs/promises';

const root = path.dirname(fileURLToPath(import.meta.url));
const output = path.resolve(root, 'dist');
// Keep the showcase's milestone choreography CSS identical to the app feed.
const feedSource = await readFile(path.resolve(root, '../src/components/screens/FeedScreen.tsx'), 'utf8');
const milestoneStart = feedSource.indexOf('@keyframes likeMilestoneTorsoReveal');
const milestoneEnd = feedSource.indexOf('@media (prefers-reduced-motion: reduce)', milestoneStart);
if (milestoneStart < 0 || milestoneEnd < 0) throw new Error('Feed milestone styles were not found.');
const milestoneStyles = feedSource.slice(milestoneStart, milestoneEnd)
  .replaceAll('${LIKE_MILESTONE_CELEBRATION_MS}', '8200');
await writeFile(path.join(root, 'assets/feed-milestone.css'), `/* Synced from FeedScreen.tsx by build.mjs. */\n${milestoneStyles}\n`, 'utf8');
const files = ['index.html', 'styles.css', 'app.js', 'stickmen.js', 'stickmen.css', 'product-previews.js', 'product-previews.css', 'assets'];
for (const file of files) await stat(path.join(root, file));
async function rejectLinks(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`Build assets must not contain symlinks: ${target}`);
    if (entry.isDirectory()) await rejectLinks(target);
  }
}
await rejectLinks(path.join(root, 'assets'));
if (path.dirname(output) !== root || path.basename(output) !== 'dist') throw new Error('Unsafe output path');
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const file of files) await cp(path.join(root, file), path.join(output, file), { recursive: true });
console.log('Built dare-website/dist: production HTML, CSS, JavaScript and assets only.');

