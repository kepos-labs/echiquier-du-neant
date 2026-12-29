import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import * as E from '../public/echiquier/engine.mjs';
import {loadAcademyRegistry,ACADEMY_STORAGE_KEY} from '../public/echiquier/academy-core.mjs';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const registry=await loadAcademyRegistry();assert.equal(registry.list.length,67);
const squareId=s=>typeof s==='string'&&/^[a-h][1-8]$/.test(s);
const root = path.resolve('public');
const requests = [];
const server = createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    requests.push({ method: req.method, path: u.pathname });
    let p = path.resolve(root, '.' + u.pathname);
    if (!p.startsWith(root + path.sep) && p !== root) { res.writeHead(403); res.end(); return; }
    if ((await fs.stat(p)).isDirectory()) p = path.join(p, 'index.html');
    const mime = {
      '.html': 'text/html; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.mjs': 'text/javascript; charset=utf-8',
      '.js': 'text/javascript; charset=utf-8',
      '.svg': 'image/svg+xml',
      '.webp': 'image/webp',
      '.json': 'application/json',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.txt': 'text/plain; charset=utf-8',
    };
    res.setHeader('content-type', mime[path.extname(p)] || 'application/octet-stream');
    res.end(await fs.readFile(p));
  } catch {
    res.writeHead(404);
    res.end();
  }
});

await new Promise(r => server.listen(0, '127.0.0.1', r));
const origin = 'http://127.0.0.1:' + server.address().port;
const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'relais-tutorial-qa-'));
const candidates = [
  process.env.CHROME_PATH,
  process.platform === 'win32' ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
    : process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    : '/usr/bin/google-chrome',
  process.platform === 'linux' ? '/usr/bin/chromium' : null,
].filter(Boolean);

let chromePath;
for (const p of candidates) {
  try { await fs.access(p); chromePath = p; break; } catch {}
}
if (!chromePath) {
  server.close();
  throw new Error('Chrome/Chromium non trouvÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¾Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¾ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¾ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¾Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â¦ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â©. DÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¾Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¾ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¾ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¾Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â¦ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â©finir CHROME_PATH.');
}

const chrome = spawn(chromePath, [
  '--headless=new',
  '--disable-gpu',
  '--disable-background-networking',
  '--no-first-run',
  '--no-default-browser-check',
  '--remote-debugging-port=0',
  '--user-data-dir=' + profile,
  '--window-size=1280,920',
  'about:blank',
], { windowsHide: true, stdio: 'ignore' });

let socket;
try {
  let port;
  for (let i = 0; i < 80; i++) {
    try {
      port = (await fs.readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0];
      break;
    } catch {
      await wait(100);
    }
  }
  if (!port) throw new Error('CDP not ready');
  const tabs = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  socket = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((ok, fail) => { socket.onopen = ok; socket.onerror = fail; });

  let id = 0;
  const pending = new Map();
  const errors = [];
  socket.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      const [ok, fail] = pending.get(m.id);
      pending.delete(m.id);
      m.error ? fail(new Error(JSON.stringify(m.error))) : ok(m.result);
    } else if (m.method === 'Runtime.exceptionThrown') {
      errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    }
  };
  const cdp = (method, params = {}) => new Promise((ok, fail) => {
    const n = ++id;
    pending.set(n, [ok, fail]);
    socket.send(JSON.stringify({ id: n, method, params }));
  });
  const ev = async expression => {
    const r = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  async function until(expr) {
    for (let i = 0; i < 120; i++) {
      if (await ev(expr)) return;
      await wait(50);
    }
    console.error('Academy timeout state',await ev(`({journey:document.getElementById('academyJourney')?.hidden,progress:document.getElementById('academyProgress')?.textContent,heading:document.getElementById('tutorialHeading')?.textContent,feedback:document.getElementById('tutorialFeedback')?.textContent,hint:document.getElementById('boardHint')?.textContent,selected:[...document.querySelectorAll('.square.selected,.square.target')].map(e=>[e.dataset.square,e.className]),history:document.getElementById('history')?.textContent})`),errors);throw new Error('Timeout: ' + expr);
  }
  const click = elId => ev(`document.getElementById(${JSON.stringify(elId)}).click()`);
  const select = (elId, v) => ev(`(()=>{const e=document.getElementById(${JSON.stringify(elId)});e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('change',{bubbles:true}))})()`);
  let mobileInput=false;
  async function press(selector,{blocked=false}={}){
    let point;
    for(let attempt=0;attempt<15;attempt++){
      await ev(`document.querySelector(${JSON.stringify(selector)})?.scrollIntoView({block:'center',inline:'center',behavior:'instant'})`);
      await wait(75);
      point=await ev(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e||(!${blocked}&&e.disabled)||e.hidden)return null;const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,at=document.elementFromPoint(x,y);return e.contains(at)?{x,y}:null;})()`);
      if(point&&!mobileInput){
        await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',...point});await wait(100);
        if(!await ev(`document.querySelector(${JSON.stringify(selector)}).contains(document.elementFromPoint(${point.x},${point.y}))`))point=null;
      }
      if(point)break;
    }
    assert.ok(point,'visible enabled and unobstructed control '+selector);
    if(mobileInput){await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
    else{await cdp('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',clickCount:1});await cdp('Input.dispatchMouseEvent',{type:'mouseReleased',...point,button:'left',clickCount:1});}
    await wait(40);
  }
  const squares='#board .square';
  const powerSelector=id=>(mobileInput?'#quickbar':'#powers')+' button[data-spell="'+id+'"]';
  const squareSelector=s=>'#board [data-square="'+s+'"]';
  let activeIntent=null;
  const progress=()=>ev("JSON.parse(localStorage.getItem("+JSON.stringify(ACADEMY_STORAGE_KEY)+")||'{\"modules\":{}}').modules");
  const history=()=>ev("document.querySelectorAll('#history li:not(.empty)').length");
  const state=()=>ev(`({history:document.querySelector('#history').textContent,progress:localStorage.getItem(${JSON.stringify(ACADEMY_STORAGE_KEY)}),board:[...document.querySelectorAll('${squares}')].map(b=>[b.dataset.square,b.className,b.getAttribute('aria-disabled'),b.querySelector('.piece')?.dataset.kind,b.querySelector('.piece')?.className]),guide:[...document.querySelectorAll('.tutorial-guide')].map(e=>[e.id,e.dataset.square,e.dataset.spell,e.dataset.mode,e.value,e.textContent])})`);
  async function guide(selector,{probe=true}={}){
    const expected=await ev(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});return !!e&&e.classList.contains('tutorial-guide')&&!e.disabled&&e.getAttribute('aria-disabled')!=='true';})()`);
    assert.equal(expected,true,'next control must be guided and enabled: '+selector);
    const cells=await ev(`(()=>{const expected=document.querySelector(${JSON.stringify(selector)});return [...document.querySelectorAll('${squares}')].filter(b=>b!==expected&&!b.classList.contains('selected')&&(!b.classList.contains('tutorial-blocked')||b.getAttribute('aria-disabled')!=='true'||b.classList.contains('tutorial-guide'))).map(b=>b.dataset.square)})()`);
    assert.deepEqual(cells,[],'every other non-selected square blocked');
    const controls=await ev(`([...document.querySelectorAll('#powers button[data-spell],#quickbar button[data-spell]')].map(b=>({id:b.dataset.spell,guide:b.classList.contains('tutorial-guide'),disabled:b.disabled})))`);
    assert.ok(controls.length>=6,'both arsenal and quickbar exist');
    for(const c of controls)if(activeIntent?.kind==='spell'&&c.id===activeIntent.spellId){assert.equal(c.guide,true,'expected spell guided on card and quickbar');assert.equal(c.disabled,false);}else{assert.equal(c.guide,false);assert.equal(c.disabled,true,'unrequested spell disabled: '+c.id);}
    const tray=await ev(`(()=>{const expected=document.querySelector(${JSON.stringify(selector)});return [...document.querySelectorAll('#graveChoices button,#promoChoices button')].filter(b=>b.getClientRects().length&&b!==expected&&(b.classList.contains('tutorial-guide')||(!b.disabled&&b.getAttribute('aria-pressed')!=='true'))).map(b=>b.textContent)})()`);
    assert.deepEqual(tray,[],'unrequested visible options disabled');
    if(selector.includes('#promoChoices'))assert.equal(await ev("document.querySelectorAll('#promoChoices button.tutorial-guide:not(:disabled)').length"),1,'one promotion choice guided');
    if(!probe)return;
    const before=await state();
    const blocked=await ev(`(()=>{const b=document.querySelector('${squares}.tutorial-blocked[aria-disabled=true]');if(!b)return null;b.click();document.querySelector('#powers button[data-spell]:disabled')?.click();document.querySelector('#graveChoices button:disabled,#promoChoices button:disabled')?.click();return b.dataset.square;})()`);
    assert.ok(blocked,'a blocked alternative exists');assert.deepEqual(await state(),before,'blocked action is a no-op, including selection and guide');
  }
  async function guidedPress(selector,opts){await guide(selector,opts);await press(selector);}
  const square=(s,opts)=>guidedPress(squareSelector(s),opts);
  const power=(s,opts)=>guidedPress(powerSelector(s),opts);
  const uncommitted=()=>ev("!document.querySelector('#tutorialFeedback').textContent&&!document.querySelector('#promotion').open");
  const finalSquare=async s=>{const before=await history();await square(s);if(mobileInput&&await history()===before&&await uncommitted()&&await ev(`document.querySelector(${JSON.stringify(squareSelector(s))}).classList.contains('tutorial-guide')`))await square(s,{probe:false});};
  async function wrongAttempt(step){
    const g=step.createGame(),solution=step.solution;
    const wrong=E.normalMoves(g).find(m=>solution.kind==='spell'||m.from!==solution.from);
    if(!wrong)return;
    const sel=squareSelector(wrong.from);assert.equal(await ev(`document.querySelector(${JSON.stringify(sel)}).getAttribute('aria-disabled')`),'true','wrong legal source blocked');
    const before=await state();await press(sel,{blocked:true});assert.deepEqual(await state(),before,'physical wrong legal source leaves board/history/progress unchanged');
  }
  async function board(g){
    const cells=await ev("[...document.querySelectorAll('#board .square')].map(b=>({sq:b.dataset.square,occupied:b.classList.contains('occupied'),kind:b.querySelector('.piece')?.dataset.kind??null,color:b.querySelector('.piece')?.classList.contains('w')?'w':b.querySelector('.piece')?.classList.contains('b')?'b':null,terrain:[...b.classList].filter(x=>x.startsWith('terrain-')).map(x=>x.slice(8)).sort(),balloon:b.classList.contains('balloon-reserved'),stunned:b.classList.contains('stunned')})).sort((a,b)=>a.sq.localeCompare(b.sq))");
    const expected=E.SQ.map(s=>({sq:s,occupied:!!g.chess.get(s),color:g.chess.get(s)?.color??null,kind:E.logicalPiece(g,s)?.kind??null,terrain:g.terrain[s]?[g.terrain[s].kind]:[],balloon:Object.values(g.offboard).some(x=>x.type==='balloon'&&x.square===s),stunned:Boolean(E.stunnedAt(g,s))})).sort((a,b)=>a.sq.localeCompare(b.sq));
    assert.deepEqual(cells,expected,'visible board matches independent engine state');assert.equal(await history(),g.log.length,'history action count');
  }
  async function solveStep(step,{probe=false}={}){
    const expected=step.createGame();await board(expected);activeIntent=step.solution;
    if(probe)await wrongAttempt(step);
    const i=step.solution;assert.ok(i.kind==='move'?E.playMove(expected,i.from,i.to,i.promotion):E.playSpell(expected,i.spellId,i.from,i.to));assert.equal(step.verify(expected).ok,true);
    await play(i,step);await until("document.querySelector('#tutorialFeedback').dataset.tone==='ok'");await board(expected);assert.equal(await ev("document.querySelectorAll('.tutorial-guide').length"),0,'no guidance after validation');activeIntent=null;
  }

  await cdp('Page.enable');await cdp('Runtime.enable');
  async function enterAcademy(){await cdp('Page.navigate',{url:origin+'/echiquier/'});await until("document.getElementById('journeyAcademy') && document.querySelector('#previewW .frame-identity')");await click('journeyAcademy');await until("document.getElementById('academyFrame').options.length>0");await select('academyTier','all');await ev("(()=>{const e=document.getElementById('academySearch');e.value='';e.dispatchEvent(new Event('input',{bubbles:true}))})()");await until("document.getElementById('academyFrame').options.length===67&&!document.getElementById('openAcademyLesson').disabled");}
  async function choose(lesson){const tier=E.FRAME_TIERS.findIndex(t=>t.keys.includes(lesson.id))+1;await select('academyTier',String(tier));await ev("(()=>{const e=document.getElementById('academySearch');e.value="+JSON.stringify(E.FRAMES[lesson.id].name)+";e.dispatchEvent(new Event('input',{bubbles:true}))})()");await until("[...document.getElementById('academyFrame').options].some(o=>o.value==="+JSON.stringify(lesson.id)+")");await select('academyFrame',lesson.id);await click('openAcademyLesson');await until("!document.getElementById('tutorialBar').hidden && document.querySelectorAll('.square').length===64");}
  const trayButton=idx=>guidedPress('#graveChoices button:nth-of-type('+(idx+1)+')');
  async function play(intent,step){
    if(intent.kind==='move'){await square(intent.from);await finalSquare(intent.to);if(intent.promotion){await until('document.querySelector("#promotion").open');await guidedPress('#promoChoices button[value='+intent.promotion+']');if(mobileInput&&await ev('document.querySelector("#promotion").open'))await guidedPress('#promoChoices button[value='+intent.promotion+']',{probe:false});}return;}
    await power(intent.spellId);const f=intent.from,t=intent.to;if(f==='global'){if(mobileInput&&await uncommitted())await power(intent.spellId,{probe:false});return;}
    if(f.startsWith('mode:')){const mode=f.slice(5),name=mode[0].toUpperCase()+mode.slice(1);const idx=await ev(`Array.from(document.querySelectorAll('#graveChoices button')).findIndex(b=>!b.disabled&&(b.dataset.mode===${JSON.stringify(mode)}||(!b.dataset.mode&&b.textContent.startsWith(${JSON.stringify(name)}))))`);assert.ok(idx>=0,'available mode '+mode);await trayButton(idx);if(t!==f)await finalSquare(t);return;}
    if(f.startsWith('grave:')){const g=step.createGame(),idx=g.grave[g.chess.turn()].findIndex(x=>'grave:'+x.id===f);assert.ok(idx>=0);await trayButton(idx);await finalSquare(t);return;}
    if(f.includes(':')){for(const s of f.split(':').slice(1)){assert.ok(squareId(s),'unknown composite '+f);await square(s);}await finalSquare(t);return;}
    if(f===t)await finalSquare(t);else{await square(f);await finalSquare(t);}
  }
  const isolated=()=>ev("({profile:localStorage.getItem('echiquier-du-neant.profile.v1'),replay:localStorage.getItem('echiquier-du-neant.ai-replay.v1')})");
  await enterAcademy();const isolatedBefore=await isolated();
  await ev(`localStorage.setItem(${JSON.stringify(ACADEMY_STORAGE_KEY)},JSON.stringify({version:1,modules:{}}))`);
  const fixtures=registry.list.flatMap(l=>l.steps.map((s,i)=>({l,s,i})));
  async function targeted(target,label){assert.ok(target,label+' fixture absent');const {l,s,i}=target;
    // Test-only local profile: resume at the chosen exercise without pretending
    // to re-run all earlier exercises through the browser. The target itself is
    // completed exclusively through the ordinary visible board controls.
    await ev("(()=>{const key="+JSON.stringify(ACADEMY_STORAGE_KEY)+",data=JSON.parse(localStorage.getItem(key));data.modules["+JSON.stringify(l.id)+"]="+JSON.stringify(l.steps.slice(0,i).map(z=>z.id))+";localStorage.setItem(key,JSON.stringify(data));})()");
    await enterAcademy();await choose(l);const side=s.learnerSide??'w';assert.equal(await ev("document.querySelector('#powers').closest('[data-camp]').dataset.camp"),side,label+' learner arsenal');
    assert.ok((await ev("document.getElementById('tutorialHeading').textContent")).includes((i+1)+'/'+l.steps.length),label+' independent exercise');
    assert.ok(await ev('document.documentElement.scrollWidth<=innerWidth+1'),label+' no horizontal overflow');await solveStep(s,{probe:true});assert.ok((await progress())[l.id].includes(s.id),label+' result validated');assert.equal(await ev("[...document.querySelectorAll('.square')].every(b=>b.getAttribute('aria-disabled')==='true')"),true,label+' no extra action after even a free bonus');await click('tutorialExit');console.log('PASS browser target '+label+' '+l.id+'/'+s.id);
  }
  const atypical=fixtures.filter(x=>E.FRAME_TIERS[3].keys.includes(x.l.id)&&(!squareId(x.s.solution.from)||!squareId(x.s.solution.to)||x.s.solution.promotion));
  assert.equal(atypical.length,12);
  const reactive=fixtures.filter(x=>E.FRAME_TIERS[3].keys.includes(x.l.id)&&x.s.learnerSide==='b');
  assert.deepEqual(reactive.map(x=>x.s.id),['dagath-passive','xaku-passive','wukong-passive','caliban-passive']);
  for(const target of [...atypical,...reactive]){
    const mobile=true;mobileInput=mobile;
    await cdp('Emulation.setDeviceMetricsOverride',{width:mobile?390:1280,height:mobile?844:920,deviceScaleFactor:1,mobile});
    await cdp('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:1});
    await targeted(target,target.s.id+(mobile?' mobile':' desktop'));
  }
  // Complete every P4 lesson from scratch, without prescribing earlier completions.
  mobileInput=false;
  await cdp('Emulation.setDeviceMetricsOverride',{width:1280,height:920,deviceScaleFactor:1,mobile:false});
  await cdp('Emulation.setTouchEmulationEnabled',{enabled:false,maxTouchPoints:1});
  await ev(`localStorage.setItem(${JSON.stringify(ACADEMY_STORAGE_KEY)},JSON.stringify({version:1,modules:{}}))`);
  let total=0;
  for(const frame of E.FRAME_TIERS[3].keys){
    const lesson=registry.get(frame);await enterAcademy();await choose(lesson);
    for(const [index,step] of lesson.steps.entries()){
      const label=frame+'/'+step.id;
      try{
        await until(`document.querySelector('#tutorialHeading').textContent.includes('${index+1}/${lesson.steps.length}')`);
        assert.equal(await ev("document.querySelector('#powers').closest('[data-camp]').dataset.camp"),step.learnerSide??'w',label+' learner');
        await solveStep(step,{probe:index===0});
        assert.ok((await progress())[frame].includes(step.id),label+' persisted');
        assert.equal(await ev("[...document.querySelectorAll('.square')].every(b=>b.getAttribute('aria-disabled')==='true')"),true,label+' locked after success');
        total++;
        if(index+1<lesson.steps.length)await click('tutorialNext');
      }catch(error){throw new Error(label+' '+error.message,{cause:error});}
    }
    assert.deepEqual((await progress())[frame],lesson.steps.map(step=>step.id));
    await click('tutorialExit');console.log('PASS full P4 lesson desktop '+frame+' ('+lesson.steps.length+'/'+lesson.steps.length+')');
  }
  assert.equal(total,105);assert.equal(Object.keys(await progress()).length,21);
  await cdp('Emulation.clearDeviceMetricsOverride');
  assert.deepEqual(await isolated(),isolatedBefore);assert.deepEqual(errors,[],'no JavaScript exceptions');assert.ok(requests.every(r=>r.method==='GET'&&(r.path.startsWith('/echiquier/')||r.path==='/favicon.svg')),'only local static GET requests');
  console.log('PASS 105/105 P4 desktop curriculum + 16/16 mobile atypical and reactive controls (121 plays), guided controls and blocked no-ops');
} finally {try{socket?.close();}catch{}try{chrome.kill();}catch{}await new Promise(r=>server.close(r));await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});}
