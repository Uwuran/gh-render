// Wrapper kita untuk uji paralel thuann-vn/claude-3d-animated-shorts.
// Sama seperti render lokal (render-wrap.cjs) tapi hanya rentang frame chunk ini.
// File asli upstream tidak diubah. Usage:
//   node render-chunk.cjs <engineDir> <startFrame> <frames> <fps> <out.mp4>
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const [, , ENGINE_ARG, START = '0', FRAMES = '30', FPS = '60', OUT = 'chunk.mp4'] = process.argv;
const ENGINE = path.resolve(ENGINE_ARG);
const puppeteer = require(path.join(ENGINE, 'node_modules/puppeteer-core'));
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.gltf':'model/gltf+json','.glb':'model/gltf-binary','.bin':'application/octet-stream','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.ttf':'font/ttf','.otf':'font/otf'};
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ENGINE, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ENGINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
  const port = srv.address().port;
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage();
  page.on('pageerror', e => console.log('PAGE ERROR', e.message));
  const tLoad = Date.now();
  // Query sama persis uji lokal: chase Wild West, dur=6, look/style default wrapper lokal.
  await page.goto(`http://127.0.0.1:${port}/pilot-scene.html?w=1080&h=1920`);
  await page.waitForFunction('window.ready', { timeout: 180000 });
  console.log(`ready in ${((Date.now() - tLoad) / 1000).toFixed(1)}s`);
  const start = +START, n = +FRAMES, fps = +FPS, t0 = Date.now();
  fs.mkdirSync(path.dirname(path.resolve(OUT)), { recursive: true });
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', path.resolve(OUT)]);
  const done = new Promise(r => ff.on('close', r));
  for (let f = start; f < start + n; f++) {
    const d = await page.evaluate(t => window.frame(t), f / fps);
    if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await done;
  console.log(`${n} frames (start ${start}) in ${((Date.now() - t0) / 1000).toFixed(1)}s -> ${OUT}`);
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
