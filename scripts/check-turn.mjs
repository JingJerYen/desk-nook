// Checks turning the pet around at home with real touches, and that petting still works next to it.
// Usage: node scripts/check-turn.mjs http://localhost:5200/
import assert from 'node:assert/strict';
import { openPhone } from './check-lib.mjs';
const { b, p, errors, ok } = await openPhone(process.argv[2]), cdp = await p.context().newCDPSession(p), game = (f, a) => p.evaluate(f, a), angle = () => game(() => window.nookDebug.stage.table.angle);
await game(() => { window.nookDebug.view.renderer.render = () => {}; }); // drawing is slow without a graphics card, and nothing here looks at the picture
const send = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
/** A finger going through these points; it rests before letting go unless told to flick. */
const swipe = async (points, flick = false) => { await send('touchStart', ...points[0]); for (let i = 1; i < points.length; i++) for (let k = 1; k <= 5; k++) await send('touchMove', ...[0, 1].map((a) => points[i - 1][a] + ((points[i][a] - points[i - 1][a]) * k) / 5)); if (!flick) await p.waitForTimeout(150); await send('touchEnd'); };
assert.ok(await p.isVisible('.turn')); ok('a hint shows how, the first time');
await swipe([[40, 330], [280, 330]]); const back = await angle(); assert.ok(Math.abs(back) > 2.6, `only ${back}`); ok(`one swipe beside the pet shows its back (${((back * 180) / Math.PI).toFixed(0)} degrees)`);
await p.waitForTimeout(1500); assert.ok(Math.abs((await angle()) - back) < 0.05); ok('it stays while you look'); await p.waitForFunction(() => window.nookDebug.stage.table.angle === 0, null, { timeout: 12000 }); ok('then it turns back to you by itself');
await p.locator('#tabs button', { hasText: '手帳' }).click(); await p.locator('#tabs button', { hasText: '小窩' }).click(); assert.ok(!(await p.isVisible('.turn'))); ok('the hint is gone for good');
const pats = () => game(() => window.nookDebug.store.page().counts.cat?.stroke ?? 0), before = await pats(); await swipe([[165, 200], [185, 200], [150, 200], [185, 200], [150, 200], [165, 200]]); assert.ok((await pats()) > before); assert.equal(await angle(), 0); ok('a small rub is only petting');
await swipe([[120, 200], [215, 200]]); assert.ok((await angle()) > 0.7); ok('a long stroke across the pet turns it as well');
await p.touchscreen.tap(165, 200); await p.waitForFunction(() => window.nookDebug.stage.table.angle === 0, null, { timeout: 4000 }); ok('a tap makes it face you at once');
await swipe([[60, 330], [120, 330]], true); const flick = await angle(); await p.waitForTimeout(700); assert.ok((await angle()) > flick); ok('a flick keeps spinning for a moment');
await p.locator('#tabs button', { hasText: '配件' }).click(); await game(() => window.nookDebug.stage.table.reset()); await swipe([[40, 200], [290, 200]]); assert.ok(Math.abs(await angle()) > 2); ok('it works while dressing up too');
await p.locator('#tabs button', { hasText: '小窩' }).click(); await p.click('.quiet:visible'); await p.waitForTimeout(400); assert.equal(await game(() => window.nookDebug.stage.group.rotation.y), 0); await swipe([[40, 420], [290, 420]]); assert.equal(await angle(), 0); ok('the desk is left alone');
assert.deepEqual(errors, []); ok('no page errors'); await b.close();
