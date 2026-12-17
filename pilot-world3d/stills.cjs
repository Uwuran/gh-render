// Stills QC scene pilot: node stills.cjs <engineDir> <sceneFile> <t1,t2,...> <outDir>
const http=require('http'),fs=require('fs'),path=require('path');
const ENGINE=path.resolve(process.argv[2]),SCENE=process.argv[3],TIMES=process.argv[4].split(',').map(Number),OUT=process.argv[5];
const puppeteer=require(path.join(ENGINE,'node_modules/puppeteer-core'));
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.gltf':'model/gltf+json','.glb':'model/gltf-binary','.bin':'application/octet-stream','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.ttf':'font/ttf','.otf':'font/otf'};
(async()=>{
 const srv=http.createServer((q,r)=>{const f=path.join(ENGINE,decodeURIComponent(q.url.split('?')[0]));
  if(!f.startsWith(ENGINE)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}
  r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(0);
 const port=srv.address().port;
 const browser=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage();
 page.on('pageerror',e=>console.log('PAGE ERROR',e.message));
 await page.goto(`http://127.0.0.1:${port}/${SCENE}?w=${process.env.SW||1080}&h=${process.env.SH||1920}`);
 await page.waitForFunction('window.ready',{timeout:180000});
 fs.mkdirSync(OUT,{recursive:true});
 for(const t of TIMES){const t0=Date.now();const d=await page.evaluate(tt=>window.frame(tt),t);
   fs.writeFileSync(path.join(OUT,`still-${t}.jpg`),Buffer.from(d.split(',')[1],'base64'));
   console.log(t,'s hero',JSON.stringify(await page.evaluate(()=>window.__heroState)),'frame in',((Date.now()-t0)/1000).toFixed(2),'s');}
 await browser.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1);});
