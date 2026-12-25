// Boots the app and connects the pieces: which screen is up, what a button does, and the frame loop.
import * as THREE from 'three';
import './styles.css';
import './journal.css';
import { caption } from './core/caption';
import { keepPhoto, type Shot } from './core/photos';
import { Quality } from './core/quality';
import { stickerOf, type Way } from './core/stickers';
import { Store, wish } from './core/store';
import { isTrial, trialBox } from './core/trial';
import { Debug } from './debug';
import type { Species } from './pets/species';
import { T } from './tuning';
import { h, icon } from './ui/dom';
import { friendsView } from './ui/friends';
import { Hud, type Tool } from './ui/hud';
import { STICKER, starSticker } from './ui/day';
import { journalView } from './ui/journal';
import { nookView } from './ui/nook';
import { ArDesk } from './world/ar';
import { Input } from './world/input';
import { snapAr, snapCanvas } from './world/photo';
import { furniture } from './world/furniture';
import { Home } from './world/home';
import { deskSet } from './world/props';
import { Stage } from './world/stage';
import { View } from './world/view';
import { clock } from './ui/focus';
import { Sound } from './audio/sound';
import { Music } from './audio/music';
import { FURNITURE, isFurniture, type GoodId } from './core/furniture';
import { PIECE, type PieceId } from './core/pieces';
import { Household, type Showing } from './household';
import { craftView } from './ui/craft';
import { feltingView } from './ui/felting';
import { openNaming } from './ui/naming';
import { snapCard } from './ui/snap';
import { stickerSrc } from './ui/stickers';
import { woolSlip } from './ui/wool';
import { Felting } from './tricks/felting';
import { FLAT } from './pets/fit';
import { makePiece } from './pets/wearables';
import { Director } from './tricks/director';

type Tab = 'nook' | 'craft' | 'journal' | 'friends';
const ui = document.querySelector<HTMLElement>('#ui')!, box = isTrial ? trialBox() : (() => { try { return localStorage; } catch { return null; } })();
const store = new Store(box), view = new View(document.querySelector('#view')!), stage = new Stage(), ar = new ArDesk(view, stage), quality = new Quality(), sound = new Sound(store.sound), music = new Music(sound, store.music);
const canShare = self === top; // a page embedded in another site may neither share nor download, so do not offer it
const home = new Home(view, store.room); let desk: THREE.Group | null = null; view.scene.add(stage.group, home.group); home.refresh(false); home.onLand = () => { sound.play('land'); stage.pet?.brain.bounce(); }; stage.table.onTurn = () => { if (!store.turned) store.turned = true; };
let arReady = false, tab: Tab = 'nook', out = false, tool: Tool = 'none', size = 1; let soon: (() => void) | null = null; // what to do once the pet stands on the desk

const hud = new Hud({ home: goHome, feed, ball: () => pick('ball'), photo: snap, brush: () => pick('brush'), call, size: nextSize, move: () => { pick('none'); stage.reset(); ar.search(); }, trick: () => { pick('none'); director.begin(); }, furnish: () => { pick('none'); director.furnish(); }, stopTrick: () => (store.focus && store.active === 'koala' ? endFocus() : director.stop()) });
const director = new Director(view, stage, sound, hud, store, () => quality.layers); director.onHome = goHome;
const nook = nookView(store, { ar: () => void playInAr(), desk: () => playOnDesk(), debug: () => debug.toggle(), quitFocus: endFocus, mute: () => { sound.set(!store.sound); store.sound = !store.sound; }, music: () => { store.music = !store.music; music.set(store.music); }, rename }), journal = journalView(store, ui, { play: () => play(), earn, share: canShare, say }), friends = friendsView(store, (s) => { store.choose(s); void loadPet(); show('nook'); }, rename);
const craft = craftView(store, { make, look, placed: () => navigator.vibrate?.(15) }), work = feltingView({ quit: () => endWork(), keep: () => endWork(), wear: () => { if (making && !isFurniture(making) && !store.basket.wears(making)) store.basket.toggle(making); endWork(); } }), slip = woolSlip(() => sound.play('pop')); let making: GoodId | null = null;
const household = new Household(store, view, stage, director, home, { hint: (t) => nook.hint(t), photo: (id) => { show('journal'); void journal.photo(id); }, pick: (spot) => craft.pick(store.room.at(spot)) }), showing = (): Showing => ({ side: tab !== 'craft' ? 'nook' : craft.arranging ? 'floor' : 'wear', drawer: tab === 'craft' ? craft.height : 0 });
const pet = h('div', { cls: 'touch' });
const tabs = h('nav', { id: 'tabs', 'aria-label': '主選單' }, ...([['nook', 'home', '小窩'], ['craft', 'craft', '手作'], ['journal', 'journal', '手帳'], ['friends', 'friends', '夥伴']] as const).map(([id, i, text]) => h('button', { type: 'button', 'data-tab': id, onclick: () => show(id) }, icon(i), text, h('i', { cls: 'tab-mark' }))));
ui.append(pet, nook.el, craft.el, journal.el, friends.el, tabs, work.el, hud.el, hud.say, slip.el);
const debug = new Debug(view, stage, ar, quality, ui);
const hooks = { tap: (x: number, y: number, d: number | null) => !out && !making && household.tap(x, y, d, showing()), stroke: (s: number) => store.stroke(s), brush: (d: number) => store.brush(d), tapWhilePlacing: () => out && ar.phase !== 'off' && ar.phase !== 'placed' && (ar.place() || true), brushAt: (x: number, y: number, on: boolean) => hud.brushAt(x, y, on), trickDown: (x: number, y: number) => !household.elsewhere(x, y) && director.down(x, y), trickMove: (x: number, y: number) => director.move(x, y), trickUp: (x: number, y: number) => director.up(x, y), toss: (a: number, p: number, tap: boolean) => director.toss(a, p, tap), purr: (on: boolean) => sound.purr(on && (store.active === 'cat' || store.active === 'guinea'), store.active), extraTouch: (x: number, y: number) => director.trick instanceof Felting && director.down(x, y) };
const inputs = [new Input(pet, view, stage, hooks), new Input(hud.touch, view, stage, hooks)];

function show(t: Tab): void {
  if (tab === 'craft' && t !== 'craft') craft.pick(null); if (t === 'craft' && !out) household.fetch(); if (tab === 'journal' && t !== 'journal') journal.close(); const again = tab === t; tab = t; nook.el.hidden = out || t !== 'nook'; craft.el.hidden = out || !!making || t !== 'craft'; pet.hidden = out || (t !== 'nook' && t !== 'craft'); journal.el.hidden = out || t !== 'journal'; friends.el.hidden = out || t !== 'friends'; tabs.hidden = out || !!making; hud.el.hidden = !out; hush(); ui.dataset.tab = out ? 'out' : t;
  for (const b of tabs.children) { if (b.getAttribute('data-tab') === t) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }
  if (t === 'nook') nook.refresh(arReady); if (t === 'craft') craft.refresh(); if (t === 'journal') { if (again) journal.turn('day'); else journal.refresh(); } if (t === 'friends') friends.refresh();
}
/** How much wool to draw: among furniture the pet is smaller and can do with less. */
function dress(): void { stage.pet?.setLayers(!out && !making && store.room.any && (tab !== 'craft' || craft.arranging) ? Math.min(quality.layers, T.ROOM_PET_LAYERS) : quality.layers); home.layers(quality.layers); }
/** The room around the rug comes and goes, and with it the shadows and the light. */
function atHome(on: boolean): void { home.show(on); stage.room = on; if (on) view.lightStage(stage.group, store.room.any ? 2.3 : 1.5); dress(); }
/** Music belongs to home, and never to focus time. */
function hush(): void { music.scene(out || (store.focus && store.active === 'koala') ? null : store.active); }
/** Everyday clothes, plus whatever is being tried on. */
function look(id: PieceId | null): void { stage.pet?.clothes.wear({ ...store.basket.outfit(store.active), ...(id ? { [PIECE[id].slot]: id } : {}) }); }
function make(id: GoodId): void {
  if (store.focus) { say(`${store.nameOf('koala')}正在陪你專心，等時間到再做`); return; } if (!stage.pet || !store.basket.canMake(id)) return; look(null); director.stop(); stage.table.reset(); making = id; atHome(false); work.open(id); view.frame('mat'); view.lightStage(stage.group, 1.6); show('craft');
  director.craft(id, { hint: work.hint, tick: (f) => { const t = director.trick; work.tick(f, t instanceof Felting ? t.bench.stars : 3); }, done: (s) => { const opened = store.basket.finish(id, s) ?? []; setTimeout(() => { if (making === id) work.done(id, s, opened, isFurniture(id) ? !!store.room.where(id) : store.basket.wears(id)); }, 1300); } });
}
function endWork(): void { const id = making; making = null; director.stop(); work.el.hidden = true; atHome(true); settleIn(); show('craft'); if (id && store.basket.stars(id)) craft.pick(id); }
async function loadPet(): Promise<void> { try { director.stop(); await stage.setPet(store.active); look(null); dress(); if (!out && !making) { settleIn(); if (tab === 'nook') household.asleep(); } } catch (e) { fail('寵物的檔案沒有載下來，請檢查網路後重新整理。', e); } }
/** At home, a koala on focus duty goes straight back to its pencil pot. */
function settleIn(): void { const on = store.active === 'koala' && !!store.focus && stage.pet?.species === 'koala'; household.fetch(); household.jump(); view.frame('nook'); stage.table.reset(); if (on) director.resumeFocus(); else stage.pet?.place(0, 0, 0); }
function endFocus(): void {
  const r = store.endFocus(); if (!r) return; hush(); if (r.full) { sound.play('finish'); navigator.vibrate?.([60, 80, 60]); say(`${r.minutes} 分鐘到了，${store.nameOf('koala')}伸了個懶腰`); director.focusDone(); } else { say(r.minutes ? `專心了 ${r.minutes} 分鐘，記進手帳了` : '沒關係，下次再一起'); director.stop(); }
  hush(); setTimeout(() => { if (!out && !director.active) settleIn(); }, r.full ? 1900 : 0); if (!out) nook.refresh(arReady);
}
function fail(text: string, e: unknown): void { console.error(e); ui.append(h('div', { id: 'stop', role: 'alert' }, h('h1', {}, '小窩打不開'), h('p', {}, text))); }

function leave(mode: 'desk' | 'ar'): void { household.fetch(); out = true; atHome(false); stage.setMode(mode); pick('none'); hud.show(store.active, store.nameOf(store.active), mode === 'ar', FURNITURE.some((id) => store.basket.stars(id))); hud.sizeLabel(['小', '中', '大'][size]); document.body.classList.toggle('desk', mode === 'desk'); show(tab); }
function play(then: (() => void) | null = null): void { if (arReady) void playInAr(then); else playOnDesk(then); }
function arrived(): void { stage.call(); const f = soon; soon = null; f?.(); }
/** From the sticker page straight to where the missing one can be earned. */
function earn(who: Species, way: Way): void {
  if (who !== store.active) store.choose(who); const ready = loadPet(); if (way !== 'pet' && !(store.focus && who === 'koala')) { play(way === 'trick' ? () => void ready.then(() => { if (out) director.begin(); }) : null); return; }
  show('nook'); if (way === 'pet') say(`來回輕輕摸${store.nameOf(who)}，不要停`);
}
function playOnDesk(then: (() => void) | null = null): void { soon = then; if (!desk) { desk = deskSet(); view.scene.add(desk); } desk.visible = true; leave('desk'); hud.phase('placed'); view.frame('desk'); view.lightStage(stage.group, 2.6); arrived(); }
async function playInAr(then: (() => void) | null = null): Promise<void> {
  soon = then; ar.scale = T.SIZES_M[size]; leave('ar'); hud.phase('searching');
  try { await ar.start(ui); } catch (e) { console.warn(e); ar.stop(); goHome(); say((e as Error).name === 'NotAllowedError' ? '沒有相機權限，先在這裡玩。要改的話，到瀏覽器的網站設定打開相機。' : '這支手機現在開不了 AR，先不開相機玩。'); playOnDesk(then); }
}
ar.onPhase = (p) => { if (p === 'off') { goHome(); return; } hud.phase(p); if (p === 'placed') { stage.pet?.anim.land(); navigator.vibrate?.(20); arrived(); } };
function goHome(): void { director.stop(); if (ar.phase !== 'off') { ar.stop(); return; } out = false; soon = null; pick('none'); making = null; stage.setMode('nook'); if (desk) desk.visible = false; document.body.classList.remove('desk'); view.resize(); atHome(true); settleIn(); show('nook'); }
function say(text: string): void { hud.toast(text); }
/** Hearing its new name, the pet at home answers. */
function rename(s: Species): void { openNaming(ui, store, s, (who) => { say(`以後就叫「${store.nameOf(who)}」了`); if (who !== store.active || tab !== 'nook') return; stage.pet?.anim.poke(); if (!store.focus) sound.voice(who); }); }

function pick(t: Tool): void {
  tool = t === tool ? 'none' : t; if (tool === 'ball' && store.pet.pep < T.TIRED_BELOW) { tool = 'none'; say(`${store.nameOf(store.active)}玩累了，讓牠睡一下`); }
  stage.takeBall(tool === 'ball'); for (const i of inputs) i.brushing = tool === 'brush'; hud.useTool(tool); if (tool === 'brush' && store.basket.today(store.active).brush) hud.setHint('來回梳一梳，會掉一顆毛球');
}
function feed(): void { if (store.pet.full > 96) { say(`${store.nameOf(store.active)}已經飽飽的了`); return; } if (tool !== 'none') pick('none'); stage.feed(); }
function call(): void { if (stage.call()) return; const m = stage.pet?.brain.mood; say(`${store.nameOf(store.active)}${m === 'eat' || m === 'toBowl' ? '正在吃東西，等牠一下' : '忙著追球，等牠一下'}`); }
function nextSize(): void { size = (size + 1) % T.SIZES_M.length; ar.resize(T.SIZES_M[size]); hud.sizeLabel(['小', '中', '大'][size]); }

function snap(): void {
  if (stage.mode !== 'ar') { const about = moment(); void snapCanvas(view, '#E9DFCB').then((b) => showPhoto(b, about)); return; }
  const manual = () => { say('按鈕會藏起來幾秒，請用手機的截圖鍵拍'); setTimeout(() => hud.hideFor(5000), 2600); }; if (!ar.hasCamera) { manual(); return; }
  ar.onFrame = (frame, space) => { const about = moment(), p = snapAr(view, frame, space); if (p) void p.then((b) => showPhoto(b, about)); else manual(); };
}
/** What the photo shows, and where in it the pet is. */
function moment(): Pick<Shot, 'day' | 'pet' | 'say' | 'focus'> {
  const p = stage.pet!, b = p.brain, at = view.toScreen(stage.group.localToWorld(new THREE.Vector3(p.pose.x, p.pose.y + p.height * 0.55, p.pose.z))), part = (v: number) => Math.min(1, Math.max(0, v));
  return { day: store.today, pet: p.species, say: caption(store.nameOf(p.species), p.species, { doing: director.trick?.say?.(), mood: b.mood, cozy: b.cozy, outfit: store.basket.outfit(p.species) }), focus: at ? [part(at.x / innerWidth), part(at.y / innerHeight)] : [0.5, 0.55] };
}
function showPhoto(blob: Blob | null, about: Pick<Shot, 'day' | 'pet' | 'say' | 'focus'>): void { if (!blob) { say('這張沒拍好，再試一次'); return; } navigator.vibrate?.(15); sound.play('shutter'); snapCard(ui, blob, { alt: about.say, name: `desk-nook-${about.day}`, share: canShare, kept: keepPhoto(blob, about) }); }

stage.onEvent = (e) => { if (e === 'ate') store.feed(); if (e === 'melted') { store.melted(); navigator.vibrate?.(25); } if (e === 'dozed') store.feat('dozed'); if (e === 'fetched') { store.fetch(); if (store.pet.pep < T.TIRED_BELOW && tool === 'ball') { pick('none'); say(`${store.nameOf(store.active)}玩累了，讓牠睡一下`); } } };
const news = (text: string, mark: HTMLElement) => hud.tell(text, mark, () => sound.play('sticker'));
store.onSticker = (t) => { const s = STICKER[t]; news('今天的貼紙，貼進手帳了', h('span', { cls: 'sticker', style: `--c:${s.col};--r:${s.tilt}deg` }, icon(s.icon, 24, 2.2))); };
store.onPrize = (id) => news(`收集到「${stickerOf(id).name}」`, h('img', { cls: 'won', src: stickerSrc(id), alt: '' }));
store.onChange = () => { if (!out && tab === 'nook') nook.refresh(arReady); if (!out && tab === 'friends') friends.refresh(); if (!out && !making && tab === 'craft') craft.refresh(); };
store.basket.onWool = (s, n) => slip.add(s, n); store.basket.onWear = (s) => { if (s === store.active) { look(null); sound.play('pop'); stage.pet?.anim.poke(); } };
store.room.onChange = () => { home.refresh(); if (!out && !making) atHome(true); };
quality.onChange = () => { dress(); (stage.trick as { setLayers?: () => void } | null)?.setLayers?.(); };
store.onStar = (p) => news('招牌貼紙，貼進手帳了', starSticker(p));
stage.onSound = (n, every, high) => (n === 'voice' ? sound.voice(store.active, high) : sound.play(n, every)); ui.addEventListener('click', (e) => { if ((e.target as Element).closest('button')) sound.play('tap'); });
setInterval(() => store.tick(), 60_000); let hiddenAt = 0; // coming back early wakes the koala for a moment. A locked screen looks the same as another app, so this is a gentle count and never a penalty
document.addEventListener('visibilitychange', () => { store.tick(); if (document.hidden) { hiddenAt = Date.now(); return; } const f = store.focus; if (!f) return; if (Date.now() >= f.end) endFocus(); else if (Date.now() - hiddenAt > 3000) { store.peeked(); director.peek(); } });
setInterval(() => { const f = store.focus; if (!f) return; if (Date.now() >= f.end) endFocus(); else if (out && director.trick) hud.setHint(`${clock(f.end - Date.now())}　噓，小聲一點`); else if (tab === 'nook') nook.tick(); }, 1000);
view.renderer.domElement.addEventListener('webglcontextlost', () => fail('手機的繪圖資源被收回了，重新整理就會回來。', 'context lost'));

/** After dark the wall is dark too, so words on it turn light. */
function night(): void { const on = home.dark && !out && !making && (tab === 'nook' || tab === 'craft'); if (on !== 'night' in ui.dataset) { if (on) ui.dataset.night = ''; else delete ui.dataset.night; } }
let last = 0, left = 0; const eye = new THREE.Vector3(), hand = new THREE.Vector3(), head = new THREE.Vector3(), side = new THREE.Vector3(), ray = new THREE.Ray();
view.renderer.setAnimationLoop((time: number, frame?: XRFrame) => {
  const raw = (time - last) / 1000, dt = Math.min(T.MAX_FRAME, Math.max(0, raw)); last = time; if (!out && tab !== 'nook' && tab !== 'craft') return; if (!out && store.focus && store.active === 'koala' && raw < 1 / T.FOCUS_FPS) { last = time - raw * 1000; return; }
  if (out || !store.focus) quality.frame(raw); ar.update(frame, dt); for (left += dt; left >= T.STEP; left -= T.STEP) stage.step(T.STEP);
  if (stage.mode === 'desk' && stage.pet) view.track(stage.pet.pose.x, stage.pet.pose.z, dt);
  eye.setFromMatrixPosition(view.eye.matrixWorld); view.ray(innerWidth / 2, innerHeight * 0.67, ray); ray.at(stage.mode === 'ar' ? T.BALL_HAND_M * (stage.group.scale.x / 0.18) : 3.4, hand);
  stage.animate(dt, left / T.STEP, eye, hand); if (!out && !making) { household.step(dt, showing()); home.animate(dt, stage.group.rotation.y); if (tab === 'craft' && craft.arranging) craft.floor.aim((spot, across) => view.toScreen(Home.spot(spot, head).add(side.set(across, 0, 0)))); } night(); const p = stage.pet, calm = p && !p.brain.busy && p.brain.mood !== 'sleep' && p.brain.mood !== 'cuddle' && tool === 'none' && !director.active && !hud.playing;
  if (out && p) { head.set(p.pose.x, p.height + 0.02 + p.pose.y, p.pose.z).applyMatrix4(stage.group.matrixWorld); hud.wish(calm ? wish(store).text : null, view.toScreen(head)); }
  view.renderer.render(view.scene, view.camera); debug.update(dt);
});

goHome(); void loadPet(); void ArDesk.supported().then((v) => { arReady = v; if (!out && tab === 'nook') nook.refresh(v); });
Object.assign(window, { nookDebug: { store, stage, view, ar, sound, music, director, hud, home, household, piece: (id: GoodId) => (isFurniture(id) ? furniture(id) : makePiece(id, FLAT)) } }); // for the headless checks and for poking around in the console
