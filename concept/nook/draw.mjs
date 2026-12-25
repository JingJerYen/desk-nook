// Draws the design pictures of the nook with the game's real code and saves them in concept/out/nook/.
// Usage: npm run bake, then: node concept/nook/draw.mjs scenes.mjs [name...]   (or stickers.mjs, then python3 concept/nook/cut.py)
// Needs Playwright on the machine. Ordinary builds never run this.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)(execSync('npm root -g').toString().trim() + '/playwright');
const [file = 'scenes.mjs', ...only] = process.argv.slice(2), { default: jobs } = await import(`./${file}`), out = 'concept/out/nook';
const server = await createServer({ server: { port: 5210, strictPort: true }, logLevel: 'error' }); await server.listen();
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 400, height: 400 } }); p.on('pageerror', (e) => console.log('page error:', e.message));
await p.goto('http://localhost:5210/concept/nook/page.html'); await p.waitForFunction(() => window.ready, null, { timeout: 30000 }); mkdirSync(out, { recursive: true });
for (const j of jobs.filter((j) => !only.length || only.includes(j.name))) {
  const info = await p.evaluate((j) => window.shoot(j), j), d = await p.evaluate(() => { const v = window.view; v.renderer.render(v.scene, v.camera); return v.renderer.domElement.toDataURL('image/png'); });
  writeFileSync(`${out}/${j.name}.png`, Buffer.from(d.split(',')[1], 'base64')); console.log(j.name, info.tris, 'triangles', info.calls, 'calls');
}
await b.close(); await server.close();
