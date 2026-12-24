import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'fs';
const jobs = (await import(process.argv[2])).default, only = process.argv.slice(3);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); p.on('console', (m) => m.type() === 'error' && console.log('ERR', m.text().slice(0, 400))); p.on('pageerror', (e) => console.log('PAGEERR', e.message));
await p.setContent('<body style="margin:0"></body>'); await p.addScriptTag({ content: readFileSync('bundle.js', 'utf8'), type: 'module' }); await p.waitForFunction('window.ready');
for (const j of jobs) { if (only.length && !only.some((o) => j.out.includes(o))) continue; const t = Date.now();
  await p.evaluate(`window.shoot(${j.src})`);
  const d = await p.evaluate(() => document.querySelector('canvas').toDataURL('image/png')); writeFileSync(j.out, Buffer.from(d.split(',')[1], 'base64')); console.log(j.out, Date.now() - t, 'ms'); }
await b.close();
