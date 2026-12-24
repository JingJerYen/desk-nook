// Checks the AR photo: a pretend camera picture (red sky, blue desk) must come out upright with the pet on top.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { openPhone } from './check-lib.mjs';
const { b, p, errors, phase, ok } = await openPhone(process.argv[2]);
await p.click('.cta'); await phase('ready'); await p.addStyleTag({ content: '#ui{z-index:2147483647!important}' }); await p.mouse.click(165, 330); await phase('placed'); await p.waitForTimeout(500);
await p.evaluate(() => {
  const { ar, view, stage } = window.nookDebug, c = document.createElement('canvas'); c.width = 360; c.height = 752; const x = c.getContext('2d'); x.fillStyle = '#c02020'; x.fillRect(0, 0, 360, 376); x.fillStyle = '#2040c0'; x.fillRect(0, 376, 360, 376);
  const Tex = stage.effects.mats.heart.map.constructor, t = new Tex(c); view.renderer.xr.getCameraTexture = () => t; Object.defineProperty(ar, 'hasCamera', { get: () => true });
  let f = null; Object.defineProperty(ar, 'onFrame', { get: () => f, set: (g) => { f = g && ((frame, space) => { const v = frame.getViewerPose(space).views[0]; Object.defineProperty(Object.getPrototypeOf(v), 'camera', { configurable: true, get: () => ({ width: 360, height: 752 }) }); g(frame, space); }); } });
});
await p.click('.key.big'); await p.waitForSelector('#snap img');
const r = await p.evaluate(async () => { const i = document.querySelector('#snap img'); await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const at = (u, v) => [...x.getImageData(Math.floor(u * c.width), Math.floor(v * c.height), 1, 1).data.slice(0, 3)]; let orange = 0; for (let v = 0.3; v < 0.7; v += 0.02) for (let u = 0.2; u < 0.8; u += 0.02) { const [a, g, d] = at(u, v); if (a > 180 && g > 90 && g < 210 && d < 140) orange++; } return { w: c.width, h: c.height, top: at(0.04, 0.04), bottom: at(0.04, 0.96), orange, url: c.toDataURL('image/jpeg') }; });
if (process.argv[3]) writeFileSync(`${process.argv[3]}/ar-photo.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
assert.deepEqual([r.w, r.h], [360, 752]); assert.ok(r.top[0] > 170 && r.top[2] < 60, `top ${r.top}`); assert.ok(r.bottom[2] > 170 && r.bottom[0] < 60, `bottom ${r.bottom}`); ok('camera picture is upright and true to colour'); assert.ok(r.orange > 25, `orange ${r.orange}`); ok('the cat is in the picture');
await p.click('.choices button:visible'); await p.waitForTimeout(300); assert.equal(await p.evaluate(() => window.nookDebug.ar.phase), 'placed'); assert.deepEqual(errors, []); ok('play goes on afterwards, no page errors'); await b.close();
