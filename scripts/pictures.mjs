// Photographs each felt piece and each piece of furniture on its own, as a die-cut sticker for the drawer.
// Usage: npm run build && npx vite preview --port 5200, then: node scripts/pictures.mjs http://localhost:5200/
// Needs Playwright on the machine; the results are committed, so ordinary builds never run this.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)(execSync('npm root -g').toString().trim() + '/playwright');
const url = process.argv[2] ?? 'http://localhost:5200/', ALL = { scarf: 0.25, bow: 0.1, egg: 0.75, beanie: 0.12, bell: 0.35, daisy: 0.5, glasses: 0.12, bandana: 0.2, beret: 0.3, frog: 0.1, wings: 0.05, strawberry: 0.12, box: 0.42, pudding: 0.4, lamp: 0.14, donut: 0.6, tree: 0.12, swing: 0.2 }, FLOOR = ['box', 'pudding', 'lamp', 'donut', 'tree', 'swing'], names = process.argv[3]?.split(',') ?? Object.keys(ALL); // looking down by this much
mkdirSync('public/pieces', { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 320, height: 320 } }); p.on('pageerror', (e) => console.log('page error:', e.message));
await p.goto(url); await p.waitForFunction(() => window.nookDebug?.stage.pet);
for (const name of names) {
  const data = await p.evaluate(async ([name, down, big]) => {
    const { stage, view, piece } = window.nookDebug, r = view.renderer; r.setAnimationLoop(null); view.mood(0, null); stage.pet.root.visible = false; stage.effects.group.visible = false; view.scene.children.filter((c) => c.isGroup && c !== stage.group).forEach((c) => { c.visible = false; }); stage.group.children.filter((c) => c.material?.isShadowMaterial).forEach((c) => { c.visible = false; });
    const w = piece(name), g = w.group; w.loosen(0); if (name === 'wings') g.rotation.y = Math.PI; if (name === 'swing') g.rotation.y = 0.5; if (name === 'box') g.rotation.y = 0.35; stage.group.add(g); g.updateMatrixWorld(true);
    // look at it square on, measure what is really drawn, then come close enough to fill the picture
    const S = 480, c = view.camera, V = c.position.constructor; r.setPixelRatio(1); r.setSize(S, S, false); c.fov = 12; c.aspect = 1; const cv = (n) => { const o = document.createElement('canvas'); o.width = o.height = n; return o; };
    const shoot = (at, tall) => { const d = tall / 2 / Math.tan((6 * Math.PI) / 180); c.position.set(at.x, at.y + Math.sin(down) * d, at.z + Math.cos(down) * d); c.lookAt(at); c.updateProjectionMatrix(); c.updateMatrixWorld(); r.render(view.scene, c); const o = cv(S), x = o.getContext('2d'); x.drawImage(r.domElement, 0, 0); return o; };
    const box = (o) => { const a = o.getContext('2d').getImageData(0, 0, S, S).data; let x0 = S, x1 = 0, y0 = S, y1 = 0; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (a[(y * S + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x0, x1, y0, y1 }; };
    const at = new V(0, 0, 0), wide = big ? 4.4 : 2, first = box(shoot(at, wide)), k = wide / S, up = new V(0, 1, 0).applyQuaternion(c.quaternion), right = new V(1, 0, 0).applyQuaternion(c.quaternion); at.addScaledVector(right, ((first.x0 + first.x1) / 2 - S / 2) * k).addScaledVector(up, (S / 2 - (first.y0 + first.y1) / 2) * k); const shot = shoot(at, Math.max(first.x1 - first.x0, first.y1 - first.y0) * k * 1.06);
    const N = 192, m = 10, img = cv(N), x = img.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(shot, m, m, N - 2 * m, N - 2 * m); const sil = cv(N), y = sil.getContext('2d'); y.drawImage(img, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#fff'; y.fillRect(0, 0, N, N);
    const out = cv(N), z = out.getContext('2d'); for (let a = 0; a < 32; a++) z.drawImage(sil, Math.cos((a * Math.PI) / 16) * 5, Math.sin((a * Math.PI) / 16) * 5); z.drawImage(img, 0, 0); g.removeFromParent(); return out.toDataURL('image/webp', 0.88);
  }, [name, ALL[name], FLOOR.includes(name)]);
  writeFileSync(`public/pieces/${name}.webp`, Buffer.from(data.split(',')[1], 'base64')); console.log(name);
}
await b.close();
