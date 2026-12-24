// node render.js                -> out/agent-flow.mp4, or out/agent-flow-voice.mp4 when assets/voice.mp3 exists
// node render.js --stills 1,12  -> out/still-<t>.jpg for quick checks
const http = require('http'), fs = require('fs'), path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const root = __dirname, out = path.join(root, 'out');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const server = http.createServer((req, res) => {
    const f = path.join(root, path.normalize(decodeURIComponent(req.url.split('?')[0])));
    fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(d); });
  }).listen(0, '127.0.0.1');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('pageerror', e => { console.error(e); process.exit(1); });
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
  const { total, fps } = await page.evaluate(() => window.ready);
  const grab = t => page.evaluate(t => { window.draw(t); return document.getElementById('c').toDataURL('image/jpeg', .95).split(',')[1]; }, t);
  const stills = process.argv.indexOf('--stills');
  if (stills > 0) {
    for (const t of process.argv[stills + 1].split(',')) fs.writeFileSync(path.join(out, `still-${t}.jpg`), Buffer.from(await grab(+t), 'base64'));
  } else {
    const { audio } = JSON.parse(fs.readFileSync(path.join(root, 'script.json')));
    const voice = audio && fs.existsSync(path.join(root, audio)) ? path.join(root, audio) : null;
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
      ...(voice ? ['-i', voice, '-af', 'loudnorm=I=-15:TP=-1.5:LRA=11,apad', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-t', String(total)] : []),
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(out, voice ? 'agent-flow-voice.mp4' : 'agent-flow.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
    const frames = Math.round(total * fps);
    for (let i = 0; i < frames; i++) {
      if (!ff.stdin.write(Buffer.from(await grab(i / fps), 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
      if (i % 300 === 0) console.log(`frame ${i}/${frames}`);
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
    console.log('done', total, 'seconds');
  }
  await browser.close(); server.close();
})();
