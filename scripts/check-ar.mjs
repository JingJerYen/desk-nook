// Walks the AR flow end to end on a pretend phone: find the desk, place, play, resize, move, go home.
// Usage: npm run build && npx vite preview --port 5200, then: node scripts/check-ar.mjs [url] [screenshot folder]
import assert from 'node:assert/strict';
import { openPhone } from './check-lib.mjs';
const shots = process.argv[3], { b, p, errors, phase, ok } = await openPhone(process.argv[2]);
const EYE = 1.6; // IWER puts the 'local' origin at this height, as a phone puts it where the camera opened
const state = () => p.evaluate(() => { const { ar, stage, store } = window.nookDebug, g = stage.group; return { phase: ar.phase, shown: g.visible, at: g.position.toArray(), scale: g.scale.x, anchor: !!ar.anchor, ring: ar.ring.visible, mood: stage.pet.brain.mood, ball: stage.ball.state, mode: stage.mode, done: store.page().done }; });
const play = (s) => p.evaluate((s) => { for (let i = 0; i < s * 60; i++) window.nookDebug.stage.step(1 / 60); }, s), snap = async (n) => { if (shots) { await p.waitForTimeout(500); await p.screenshot({ path: `${shots}/${n}.png` }); } };

ok('home offers AR and a camera-free option');
await p.evaluate(() => { window.fakePhone.room.wallOnly = true; }); await p.click('.cta'); await phase('searching'); await p.addStyleTag({ content: '#ui{z-index:2147483647!important}' }); await p.waitForTimeout(700); let s = await state(); assert.equal(s.phase, 'searching'); assert.equal(s.ring, false); ok('a wall is not accepted as a desk');
await p.evaluate(() => { window.fakePhone.room.wallOnly = false; }); await phase('ready'); s = await state(); assert.equal(s.shown, false); assert.equal(s.ring, true); ok('ring appears on the desk'); await snap('ar-1-ready');
await p.mouse.click(165, 330); await phase('placed'); await p.waitForFunction(() => window.nookDebug.ar.anchor); s = await state(); assert.ok(Math.abs(s.at[1] + EYE - 0.75) < 0.005, `height ${s.at[1]}`); assert.equal(s.scale, 0.18); const spot = s.at; ok('one tap places the pet at desk height, anchored');
await play(6); await snap('ar-2-placed'); await p.click('.key:nth-of-type(1)'); await play(8); assert.equal((await state()).done.feed, 'cat'); ok('feeding works in AR');
await p.click('.key:nth-of-type(2)'); await p.waitForTimeout(300); await p.mouse.move(165, 480); await p.mouse.down(); for (let i = 1; i <= 5; i++) await p.mouse.move(165, 480 - i * 40); await p.mouse.up(); assert.equal((await state()).ball, 'flying'); await play(12); s = await state(); assert.equal(s.done.play, 'cat'); assert.equal(s.ball, 'hand'); ok('flick, fetch, and the ball is back in hand');
await p.evaluate(() => window.fakePhone.pose(0.5, 1.2, 0.1, -0.75, 0.9)); await p.waitForTimeout(600); s = await state(); assert.ok(Math.hypot(...s.at.map((v, i) => v - spot[i])) < 0.002); ok('walking around the desk leaves the pet where it was'); await snap('ar-3-side');
await p.click('[aria-label=調整大小]'); assert.equal((await state()).scale, 0.28); ok('size button');
await p.click('.key.big'); await p.waitForTimeout(500); assert.ok(await p.isVisible('.toast.on')); ok('photo without camera access explains the screenshot route');
await p.click('[aria-label=換個位置放]'); await p.waitForFunction(() => window.nookDebug.ar.phase !== 'placed'); assert.equal((await state()).shown, false); ok('can pick another spot');
await p.click('.pill:visible'); await phase('off'); s = await state(); assert.equal(s.mode, 'nook'); assert.equal(s.scale, 1); assert.ok(await p.isVisible('.cta')); ok('goes home cleanly');
assert.deepEqual(errors, []); ok('no page errors'); await b.close();
