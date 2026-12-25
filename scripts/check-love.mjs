// Checks petting until the pet rolls over and sleeps, calling it, and where wool comes from. Real touches throughout.
// Usage: node scripts/check-love.mjs http://localhost:5200/
import assert from 'node:assert/strict';
import { openPhone } from './check-lib.mjs';
const { b, p, errors, ok } = await openPhone(process.argv[2]), cdp = await p.context().newCDPSession(p), game = (f, a) => p.evaluate(f, a), mood = () => game(() => window.nookDebug.stage.pet.brain.mood), is = (m, timeout = 12000) => p.waitForFunction((w) => window.nookDebug.stage.pet.brain.mood === w, m, { timeout });
await game(() => { window.nookDebug.view.renderer.render = () => {}; window.said = []; window.nookDebug.stage.onSound = (n) => window.said.push(n); }); // nothing here looks at the picture
const send = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
/** Rubs in small circles until the mood is right, then lets go close to where it began. */
const rub = async (x, y, until, most) => { await send('touchStart', x, y); const end = Date.now() + most * 1000; let i = 0; while (Date.now() < end) { i++; await send('touchMove', x + Math.sin(i / 3) * 18, y + Math.cos(i / 3) * 14 - 14); await p.waitForTimeout(30); if (i % 8 === 0 && (await mood()) === until) break; } await send('touchMove', x + 2, y); await send('touchEnd'); return mood(); };
assert.equal(await rub(165, 230, 'cuddle', 14), 'cuddle'); ok('petting for a while makes the cat roll over');
await p.waitForTimeout(500); const up = await game(() => { const m = window.nookDebug.stage.pet.mouth, v = m.position.clone(); m.updateWorldMatrix(true, false); return v.set(0, 1, 0).transformDirection(m.matrixWorld).y; }); assert.ok(up < 0.6, `its head still points up: ${up}`); assert.equal(await game(() => window.nookDebug.stage.table.angle), 0); ok('it lies on its side, facing you');
assert.equal(await rub(165, 260, 'sleep', 25), 'sleep'); await p.waitForTimeout(400); assert.equal(await mood(), 'sleep'); ok('more petting puts it to sleep, and letting go does not wake it');
await p.touchscreen.tap(165, 260); await is('idle'); ok('a tap gets it up'); assert.equal(await game(() => window.nookDebug.store.page().counts.cat.melted), true); await p.click('#tabs button:has-text("手帳")'); assert.match(await p.innerText('.diary'), /翻肚子/); ok('the diary remembers');
await p.click('#tabs button:has-text("配件")'); await p.locator('.wools button').nth(1).click(); assert.match(await p.innerText('.card'), /天空藍毛球[\s\S]*饅頭給的.*梳毛 1\s顆，接高球最多 3\s顆/); const last = await p.locator('.wools button').last().boundingBox(); assert.ok(last.x + last.width <= 330); ok('a tap on a ball of wool tells where it comes from');
await p.click('#tabs button:has-text("小窩")'); await p.click('.quiet:visible'); await is('idle'); await game(() => { window.said.length = 0; }); const call = p.locator('.key', { hasText: '叫牠' }); await call.click(); assert.ok((await game(() => window.said)).includes('voice')); ok('it answers a call at once');
for (let i = 0; i < 6; i++) { await call.click(); await p.waitForTimeout(150); } await is('happy', 5000); ok('calling again and again still ends in a greeting');
await is('idle'); await p.click('.key:has-text("餵食")'); await is('eat'); await call.click(); assert.match(await p.innerText('body'), /橘子正在吃東西，等牠一下/); assert.equal(await mood(), 'eat'); ok('while it eats, it says so'); await is('idle');
await p.click('.key:has-text("梳毛")'); assert.match(await p.innerText('.hint:visible'), /會掉一顆毛球/); ok('the brush mentions the wool');
assert.deepEqual(errors, []); ok('no page errors'); await b.close();
