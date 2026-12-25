// Photographs each pet from the running game and saves die-cut sticker portraits for the UI.
// Usage: npm run build && npx vite preview --port 5200, then: node scripts/portraits.mjs http://localhost:5200/
// Needs Playwright on the machine; the results are committed, so ordinary builds never run this.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)(execSync('npm root -g').toString().trim() + '/playwright');
const url = process.argv[2] ?? 'http://localhost:5200/', names = process.argv[3]?.split(',') ?? ['cat', 'dog', 'koala', 'capybara', 'guinea', 'bear', 'duck']; mkdirSync('public/portraits', { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 320, height: 320 } });
await p.goto(url); await p.waitForFunction(() => window.nookDebug?.stage.pet);
for (const name of names) {
  const data = await p.evaluate(async (name) => {
    const { stage, view } = window.nookDebug, r = view.renderer; await stage.setPet(name); const pet = stage.pet; r.setAnimationLoop(null); pet.setLayers(16); pet.place(0, 0, 0.32);
    view.scene.children.filter((c) => c.isGroup && c !== stage.group).forEach((c) => { c.visible = false; }); stage.effects.group.visible = false; stage.group.children.filter((c) => c.material?.isShadowMaterial).forEach((c) => { c.visible = false; });
    const eye = view.camera.position.clone().set(0, 0.5, 6); for (let i = 0; i < 30; i++) stage.animate(0.05, 1, eye, eye); pet.anim.squash = 0;
    const S = 560, H = { guinea: 0.74, duck: 0.98 }[name] ?? 1.12, mid = name === 'duck' ? 0.27 : H * 0.47; // the duck is wider than it is tall
    r.setPixelRatio(1); r.setSize(S, S, false); const c = view.camera; c.fov = 14; c.aspect = 1; const d = (H * 1.12) / 2 / Math.tan((7 * Math.PI) / 180); c.position.set(0, mid + d * 0.1, d); c.lookAt(0, mid, 0); c.updateProjectionMatrix(); c.updateMatrixWorld(); r.render(view.scene, c);
    const cv = () => { const o = document.createElement('canvas'); o.width = o.height = 280; return o; }, img = cv(), x = img.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(r.domElement, 14, 14, 252, 252);
    const sil = cv(), y = sil.getContext('2d'); y.drawImage(img, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#fff'; y.fillRect(0, 0, 280, 280);
    const out = cv(), z = out.getContext('2d'); for (let a = 0; a < 40; a++) for (const q of [4, 9]) z.drawImage(sil, Math.cos((a * Math.PI) / 20) * q, Math.sin((a * Math.PI) / 20) * q); z.drawImage(img, 0, 0); return out.toDataURL('image/webp', 0.9);
  }, name);
  writeFileSync(`public/portraits/${name}.webp`, Buffer.from(data.split(',')[1], 'base64')); console.log(name); await p.reload(); await p.waitForFunction(() => window.nookDebug?.stage.pet);
}
await b.close();
