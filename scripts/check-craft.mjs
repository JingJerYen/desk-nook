// Checks earning wool, trying on, felting with real touches, wearing, and (second part) the theme song and its switch.
// Usage: node scripts/check-craft.mjs http://localhost:5200/ felt|music
import assert from 'node:assert/strict';
import { openPhone } from './check-lib.mjs';
const { b, p, errors, ok } = await openPhone(process.argv[2]), part = process.argv[3] ?? 'felt', game = (f, a) => p.evaluate(f, a), tab = (t) => p.locator('#tabs button', { hasText: t }).click();
const wearing = () => game(() => ['head', 'face', 'neck', 'back'].filter((s) => window.nookDebug.stage.pet.clothes.has(s)).join()), ready = () => p.waitForFunction(() => window.nookDebug?.stage.pet && window.nookDebug.stage.pet.species === window.nookDebug.store.active);
/** Drawing is slow without a graphics card, and nothing here looks at the picture. */
const blind = () => game(() => { window.nookDebug.view.renderer.render = () => {}; });
await blind();
if (part === 'felt') {
  await game(() => { const { store } = window.nookDebug; store.brush(1e3); store.brush(1e3); for (let i = 0; i < 5; i++) store.trick(1); }); assert.equal(await game(() => window.nookDebug.store.basket.wool('cat')), 4); ok('a day of brushing and tricks gives four balls, and no more');
  await p.waitForSelector('.slip.on'); assert.match(await p.innerText('.slip'), /蘋果紅毛球 \+1/); ok('a slip says what was earned');
  await tab('配件'); await p.locator('.piece').nth(3).click(); assert.match(await p.innerText('.card'), /再做 2 件/); assert.equal(await wearing(), ''); ok('a closed pattern says what opens it');
  await p.locator('.piece').nth(1).click(); assert.match(await p.innerText('.card'), /還差 3 顆蜜桃粉.*花生/); assert.equal(await p.locator('.card .act').count(), 0); assert.equal(await wearing(), 'head'); ok('without wool you may try it on, and it says who has the wool');
  await p.locator('.piece').first().click(); assert.equal(await wearing(), 'neck'); await tab('小窩'); assert.equal(await wearing(), ''); ok('trying on ends when you leave');
  await tab('配件'); await p.locator('.piece').first().click(); await p.click('.card .act'); await p.waitForSelector('.felting:visible'); await p.click('.felting .pill'); assert.equal(await game(() => window.nookDebug.store.basket.wool('cat')), 4); ok('giving up halfway costs no wool');
  await p.click('.card .act'); await p.waitForSelector('.felting:visible');
  // the game is stepped by hand between touches, so the speed of this machine does not matter
  const look = (seconds) => game((n) => { const t = window.nookDebug.director.trick, k = t.bench; for (let i = 0; i < n * 60 && !k.ended; i++) t.step(1 / 60); return { ended: k.ended, neat: k.neat, hits: k.pawHits, coming: k.paw.state === 'reach', spots: k.tufts.map((f) => ({ ...t.c.screen(t.where(f, t.v)), paw: k.paw.state === 'rest' && k.paw.tuft === f })) }; }, seconds);
  let s, struck = false, taps = 0; for (; taps < 120; taps++) { s = await look(0.2); if (s.ended) break; if (s.coming && !struck) continue; const paw = s.spots.find((f) => f.paw); if (paw && !struck) { struck = true; await p.touchscreen.tap(paw.x, paw.y); const after = await look(0); assert.equal(after.hits, 1); assert.ok(after.neat < s.neat); ok('stabbing the paw costs neatness'); continue; } const f = s.spots.find((q) => !q.paw); if (f) await p.touchscreen.tap(f.x, f.y); }
  assert.ok(s.ended, 'felting never ended'); assert.ok(struck, 'the paw never came'); ok(`felted in ${taps} touches`); await p.waitForSelector('.result:visible'); assert.match(await p.innerText('.result'), /小圍巾做好了/); assert.equal(await game(() => window.nookDebug.store.basket.wool('cat')), 1); ok('the result shows, and the wool is paid');
  await p.click('.result button'); assert.equal(await wearing(), 'neck'); await p.reload(); await ready(); await blind(); assert.equal(await wearing(), 'neck'); ok('it is still wearing the scarf the next time you open the game');
  await tab('夥伴'); await p.locator('.friends button, section:visible button', { hasText: '饅頭' }).first().click(); await ready(); assert.equal(await wearing(), ''); ok('each pet has its own outfit');
} else {
  const playing = (want) => p.waitForFunction((w) => !!window.nookDebug.music.now === w, want), loud = () => game(async () => { const { c, out } = window.nookDebug.sound.line, a = c.createAnalyser(); a.fftSize = 32768; out.connect(a); await new Promise((r) => setTimeout(r, 900)); const d = new Float32Array(a.fftSize); a.getFloatTimeDomainData(d); out.disconnect(a); return Math.sqrt(d.reduce((s, x) => s + x * x, 0) / d.length); });
  await p.mouse.click(165, 60); await playing(true); await p.waitForTimeout(1500); const on = await loud(); assert.ok(on > 0.004, `too quiet: ${on}`); ok(`the theme starts after the first touch (${(20 * Math.log10(on)).toFixed(0)} dB)`);
  await tab('手帳'); await playing(true); await tab('配件'); await playing(true); await tab('小窩'); ok('it plays on through every home screen');
  const song = (id) => p.waitForFunction((w) => window.nookDebug.music.now === w, id), choose = async (name) => { await tab('夥伴'); await p.locator('section:visible button', { hasText: name }).first().click(); await ready(); }, since = () => game(() => window.nookDebug.music.playing.since);
  await song('stroll'); await choose('饅頭'); await song('tumble'); const at = await since(); await choose('花生'); await p.waitForTimeout(400); assert.equal(await since(), at); ok('the dog brings another song, and the guinea pig keeps it going without a break');
  await game(() => { const { music } = window.nookDebug; for (const s of ['cat', 'dog', 'koala', 'cat', 'koala']) music.scene(s); }); await song('cozy'); await choose('尤加'); await song('cozy'); ok('flicking through the pets ends on the right song'); await choose('橘子'); await song('stroll');
  assert.ok(await game(() => { const { music, sound } = window.nookDebug; const left = music.left.get('stroll'); return left > 1 && sound.line.c.currentTime - music.playing.since >= left; })); assert.ok((await loud()) > 0.004); ok('a song picks up where it left off');
  await p.click('.mute:not(.left)'); await playing(true); assert.ok((await loud()) > 0.004); await p.click('.mute.left'); await playing(false); await p.waitForFunction(() => window.nookDebug.sound.line.c.state === 'suspended'); ok('effects and music switch off separately; with both off the loudspeaker sleeps');
  await p.click('.mute:not(.left)'); await p.waitForTimeout(300); await playing(false); await p.reload(); await ready(); await blind(); await p.mouse.click(165, 60); await p.waitForTimeout(800); await playing(false); ok('the choice is remembered'); await p.click('.mute.left'); await playing(true); ok('and it comes back when asked');
  await game(() => window.nookDebug.store.choose('koala')); await game(() => { const { store } = window.nookDebug; store.startFocus(25); }); await tab('手帳'); await playing(false); ok('no music while the koala keeps you company'); await game(() => window.nookDebug.store.endFocus()); await tab('小窩'); await playing(true);
  await p.click('.cta'); await playing(false); ok('it makes way when a pet goes onto the desk');
}
assert.deepEqual(errors, []); ok('no page errors'); await b.close();
