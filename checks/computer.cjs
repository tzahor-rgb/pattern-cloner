// The app with a mouse and without a share menu: every file has to land in the downloads. Also looks at the size of a tablet.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const S = __dirname + '/out', PORT = 8192, T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }, ok = (n, v, x = '') => console.log(v ? 'ok ' : 'BAD', n, x);
const srv = http.createServer((q, r) => { let f = path.join(S, 'srv', q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); }).listen(PORT);
(async () => {
  const b = await chromium.launch(), url = `http://localhost:${PORT}/pattern-cloner/`;
  for (const [name, width, height, touch] of [['Mac', 1440, 900, false], ['iPad', 1180, 820, true]]) {
    const c = await b.newContext({ viewport: { width, height }, hasTouch: touch }), p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => console.log('ERR', e.message));
    // Both can share, but only the iPad should.
    await p.addInitScript(() => { navigator.canShare = () => true; navigator.share = async d => { window.shared = d.files.length; }; });
    await p.goto(url); await p.waitForSelector('#splash', { state: 'detached' });
    await p.click('[data-open=a]'); await p.click('dialog[open]:not(.home) [data-genre="0"]'); await p.click('dialog[open]:not(.home) .close'); await p.click('#generate'); await p.click('#save');
    await p.click('#export'); await p.waitForSelector('dialog[open] .share:not(:disabled)'); const label = await p.textContent('dialog[open] .share');
    if (touch) { await p.click('dialog[open] .share'); await p.waitForFunction(() => window.shared > 1); ok('iPad shares', /^Share \d+ files$/.test(label), label); await c.close(); continue; }
    const get = async act => { const [d] = await Promise.all([p.waitForEvent('download'), act()]); return { name: d.suggestedFilename(), size: fs.statSync(await d.path()).size }; };
    let f = await get(() => p.click('dialog[open] .share')); ok('all as ZIP', /\.zip$/.test(f.name) && f.size > 500 && /^Save \d+ files as ZIP$/.test(label), `${label}: ${f.name}`); await p.screenshot({ path: S + '/computer.png' });
    f = await get(() => p.click('dialog[open] [data-file="0"]')); ok('one file', /\.mid$/.test(f.name), f.name);
    await p.click('.mp3'); await p.locator('.song [data-by="-1"]').click(); await p.click('dialog[open]:has(.song) .share'); await p.waitForFunction(() => /Save MP3/.test(document.querySelector('dialog[open]:has(.song) .share').textContent), null, { timeout: 40000 });
    f = await get(() => p.click('dialog[open]:has(.song) .share')); ok('MP3', /\.mp3$/.test(f.name) && f.size > 1e5, f.name); await p.click('dialog[open]:has(.song) .close'); await p.click('dialog[open] .close');
    await p.click('#home'); await p.click('.home .list'); f = await get(() => p.click('.library .backup')); ok('backup', /Patterner_27_backup/.test(f.name), f.name);
    await p.goto(url + 'rescue.html'); f = await get(() => p.click('#work button')); ok('rescue', /Patterner_27_rescue/.test(f.name), f.name); await c.close();
  }
  await b.close(); srv.close();
})().catch(e => { console.log('FAIL', e.message.slice(0, 500)); process.exit(1); });
