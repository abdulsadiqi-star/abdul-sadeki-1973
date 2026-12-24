// node render.js                -> out/agent-flow.mp4, or out/agent-flow-voice.mp4 when assets/voice.mp3 exists
// node render.js --stills 1,12  -> out/still-<t>.jpg for quick checks
const http = require('http'), fs = require('fs'), path = require('path');
const { spawn, execFileSync } = require('child_process');
const { chromium } = require('playwright');
const root = __dirname, out = path.join(root, 'out');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };

// voice at -15 LUFS with the soft music bed (out/music.wav) ducked under it
function audioArgs(voice, total) {
  if (!voice) return [];
  const music = path.join(out, 'music.wav'), v = '[1:a]loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000,apad';
  const graph = fs.existsSync(music)
    ? `${v},aformat=channel_layouts=stereo,asplit=2[v][key];[2:a]aresample=48000,volume=-12dB[m];[m][key]sidechaincompress=threshold=0.04:ratio=3:attack=40:release=600[bed];[v][bed]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.89[a]`
    : `${v}[a]`;
  return ['-i', voice, ...(fs.existsSync(music) ? ['-i', music] : []), '-filter_complex', graph, '-map', '[a]',
    '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-t', String(total)];
}

function envelope(file, fps) {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 's16le', '-ac', '1', '-ar', '8000', '-'], { maxBuffer: 1 << 28 });
  const n = 8000 / fps, out = [];
  for (let i = 0; (i + 1) * n * 2 <= raw.length; i++) {
    let sum = 0; for (let k = Math.floor(i * n); k < Math.floor((i + 1) * n); k++) sum += raw.readInt16LE(k * 2) ** 2;
    out.push(Math.sqrt(sum / n) / 32768);
  }
  const top = [...out].sort((a, b) => a - b)[Math.floor(out.length * .95)] || 1;
  return out.map(v => Math.round(Math.min(1, v / top) * 100) / 100);
}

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
  // loudness of the voice per video frame drives the cartoon's mouth
  const cfg = JSON.parse(fs.readFileSync(path.join(root, 'script.json')));
  if (cfg.audio && fs.existsSync(path.join(root, cfg.audio))) await page.evaluate(e => window.setEnvelope(e), envelope(path.join(root, cfg.audio), fps));
  const stills = process.argv.indexOf('--stills');
  if (stills > 0) {
    for (const t of process.argv[stills + 1].split(',')) fs.writeFileSync(path.join(out, `still-${t}.jpg`), Buffer.from(await grab(+t), 'base64'));
  } else {
    const { audio } = JSON.parse(fs.readFileSync(path.join(root, 'script.json')));
    const voice = audio && fs.existsSync(path.join(root, audio)) ? path.join(root, audio) : null;
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
      ...audioArgs(voice, total),
      '-map', '0:v', '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(out, voice ? 'agent-flow-voice.mp4' : 'agent-flow.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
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
