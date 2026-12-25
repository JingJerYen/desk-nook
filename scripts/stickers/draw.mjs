// Draws the sticker poses with the game's real pets and saves them in concept/out/stickers/, ready for cut.py.
// Usage: npm run bake, then: node scripts/stickers/draw.mjs [name...] && python3 scripts/stickers/cut.py
// Needs Playwright on the machine; the results are committed, so ordinary builds never run this.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)(execSync('npm root -g').toString().trim() + '/playwright');
const only = process.argv.slice(2), { default: jobs } = await import(process.env.JOBS ?? './poses.mjs'), out = process.env.OUT ?? 'concept/out/stickers'; // JOBS may name another list of pictures to try out
const server = await createServer({ server: { port: +(process.env.PORT ?? 5210), strictPort: true }, logLevel: 'error' }); await server.listen();
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 400, height: 400 } }); p.on('pageerror', (e) => console.log('page error:', e.message));
await p.goto(`http://localhost:${process.env.PORT ?? 5210}/scripts/stickers/page.html`); await p.waitForFunction(() => window.ready, null, { timeout: 30000 }); mkdirSync(out, { recursive: true });
for (const j of jobs.filter((j) => !only.length || only.includes(j.name))) {
  const info = await p.evaluate((j) => window.shoot(j), j), d = await p.evaluate(() => { const v = window.view; v.renderer.render(v.scene, v.camera); return v.renderer.domElement.toDataURL('image/png'); });
  writeFileSync(`${out}/${j.name}.png`, Buffer.from(d.split(',')[1], 'base64')); console.log(j.name, info.tris, 'triangles', info.calls, 'calls');
}
await b.close(); await server.close();
