// Checks naming a pet: the card, its limits, and that the new name reaches every screen.
// Usage: node scripts/check-name.mjs http://localhost:5200/
import assert from 'node:assert/strict';
import { openPhone } from './check-lib.mjs';
const { b, p, errors, ok } = await openPhone(process.argv[2]), text = (s) => p.innerText(s), tab = (t) => p.click(`#tabs button:has-text("${t}")`), card = '#naming', field = '#naming input';
await p.evaluate(() => { window.nookDebug.view.renderer.render = () => {}; }); // nothing here looks at the 3D picture
await p.click('.who .rename'); assert.equal(await p.inputValue(field), '橘子'); assert.equal(await p.evaluate(() => getSelection().toString()), '橘子'); ok('the pencil opens the card with the old name selected');
await p.setViewportSize({ width: 330, height: 380 }); const low = await p.locator(`${card} button[type=submit]`).boundingBox(); assert.ok(low.y + low.height <= 380 && (await p.locator(field).boundingBox()).y >= 0); await p.setViewportSize({ width: 330, height: 690 }); ok('field and buttons fit above the keyboard');
await p.fill(field, '這個名字實在太長了'); assert.match(await text('#name-note'), /太長了/); assert.ok(await p.isDisabled(`${card} button[type=submit]`)); await p.press(field, 'Enter'); assert.ok(await p.isVisible(card)); ok('a name that is too long is explained and not saved');
await p.fill(field, '麻糬'); await p.press(field, 'Enter'); await p.waitForSelector(card, { state: 'detached' }); assert.equal((await text('.who h1')).trim(), '麻糬'); assert.match(await text('body'), /以後就叫「麻糬」了/); ok('Enter saves it, and home shows it');
await p.click('.who .rename'); await p.fill(field, '別的'); await p.keyboard.press('Escape'); await p.waitForSelector(card, { state: 'detached' }); assert.equal((await text('.who h1')).trim(), '麻糬'); ok('going back changes nothing');
await tab('配件'); assert.equal(await text('.craft h1'), '幫麻糬打扮'); await tab('手帳'); assert.match(await text('.journal'), /麻糬在等你/); await tab('夥伴'); assert.match(await text('.friends'), /麻糬/); ok('dress screen, journal and friends use it');
await p.locator('.friends .rename').nth(1).click(); await p.fill(field, '<b>Mo</b>'); await p.click(`${card} button[type=submit]`); await p.waitForSelector(card, { state: 'detached' }); assert.match(await p.locator('.friends .mate').nth(1).innerText(), /<b>Mo<\/b>/); assert.equal((await p.evaluate(() => window.nookDebug.store.active)), 'cat'); ok('any pet can be named from the friends page, and markup stays plain text');
await p.reload(); await p.waitForFunction(() => window.nookDebug?.stage.pet); assert.equal((await text('.who h1')).trim(), '麻糬'); await p.click('.quiet:visible'); assert.match(await text('.hud .pill'), /帶麻糬回家/); ok('it survives a reload and comes along to the desk'); await p.click('.hud .pill');
await p.click('.who .rename'); await p.fill(field, ''); assert.match(await text('#name-note'), /橘子/); await p.click(`${card} button[type=submit]`); await p.waitForSelector(card, { state: 'detached' }); assert.equal((await text('.who h1')).trim(), '橘子'); ok('leaving it empty brings the first name back');
assert.deepEqual(errors, []); ok('no page errors'); await b.close();
