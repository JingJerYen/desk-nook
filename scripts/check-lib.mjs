// Shared by the headless checks: opens the built app on a pretend AR phone and collects page errors.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { build } from 'esbuild';
const { chromium } = createRequire(import.meta.url)(execSync('npm root -g').toString().trim() + '/playwright');
export async function openPhone(url = 'http://localhost:5200/') {
  const device = (await build({ entryPoints: ['scripts/check-ar-device.js'], bundle: true, format: 'iife', write: false, minify: true })).outputFiles[0].text;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 330, height: 690 }, hasTouch: true }); p.setDefaultTimeout(12000);
  const errors = []; p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); await p.addInitScript(device);
  await p.goto(url); await p.waitForFunction(() => window.nookDebug?.stage.pet); await p.evaluate(() => window.fakePhone.pose(0, 1.25, 0.45, -0.85)); await p.waitForSelector('.quiet:visible');
  /** Drawing in 3D is slow without a graphics card, so checks that do not look at it switch it off. */
  const blind = (on = true) => p.evaluate((on) => { const r = window.nookDebug.view.renderer; window.realRender ??= r.render; r.render = on ? () => { if (r.xr.isPresenting) r.xr.updateCamera(window.nookDebug.view.camera); } : window.realRender; }, on); // in AR drawing also moves the camera, and touches need that
  return { b, p, errors, blind, phase: (want) => p.waitForFunction((w) => window.nookDebug.ar.phase === w, want), ok: (t) => console.log('ok  ', t) };
}
