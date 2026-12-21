import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFile, realpath, stat } from 'node:fs/promises';

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 4173);
const host = process.env.DARE_PREVIEW_HOST || '127.0.0.1';
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be an integer from 1 to 65535.');
const pages = new Set(['index.html', 'styles.css', 'app.js', 'stickmen.js', 'stickmen.css', 'product-previews.js', 'product-previews.css']);
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.mp4': 'video/mp4', '.webm': 'video/webm', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const inside = (base, target) => { const relative = path.relative(base, target); return relative !== '' && !relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative); };
const realRoot = await realpath(root);

const server = http.createServer(async (request, response) => {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Cache-Control', 'no-cache');
  const fail = (status, message) => { response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' }); response.end(request.method === 'HEAD' ? undefined : message); };
  if (!['GET', 'HEAD'].includes(request.method)) { response.setHeader('Allow', 'GET, HEAD'); return fail(405, 'Method not allowed'); }
  try {
    const route = decodeURIComponent((request.url || '/').split('?')[0]);
    if (route.includes('\0') || route.includes('\\') || route.split('/').includes('..')) return fail(403, 'Forbidden');
    const relative = route === '/' ? 'index.html' : route.replace(/^\/+/, '');
    if (!pages.has(relative) && !relative.startsWith('assets/')) return fail(404, 'Not found');
    const requestedPath = path.resolve(root, relative);
    if (!inside(root, requestedPath)) return fail(403, 'Forbidden');
    const actualPath = await realpath(requestedPath);
    if (!inside(realRoot, actualPath)) return fail(403, 'Forbidden');
    const info = await stat(actualPath);
    if (!info.isFile()) return fail(404, 'Not found');
    response.writeHead(200, { 'Content-Type': mime[path.extname(actualPath).toLowerCase()] || 'application/octet-stream', 'Content-Length': info.size });
    response.end(request.method === 'HEAD' ? undefined : await readFile(actualPath));
  } catch (error) {
    if (error instanceof URIError) return fail(400, 'Malformed path');
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return fail(404, 'Not found');
    if (!response.headersSent) fail(500, 'Could not read file');
    else response.destroy();
  }
});
server.on('error', error => { console.error(`DARE preview: ${error.message}`); process.exitCode = 1; });
server.listen(port, host, () => console.log(`DARE website: http://${host}:${port}`));

