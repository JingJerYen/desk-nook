// Boots the app and connects the pieces: which screen is up, what a button does, and the frame loop.
import * as THREE from 'three';
import './styles.css';
import { keepPhoto, sharePhoto } from './core/photos';
import { Quality } from './core/quality';
import { Store, wish } from './core/store';
import { Debug } from './debug';
import { INFO } from './pets/species';
import { T } from './tuning';
import { h, icon } from './ui/dom';
import { friendsView } from './ui/friends';
import { Hud, type Tool } from './ui/hud';
import { journalView, STICKER } from './ui/journal';
import { nookView } from './ui/nook';
import { ArDesk } from './world/ar';
import { Input } from './world/input';
import { snapAr, snapCanvas } from './world/photo';
import { deskSet, nookSet } from './world/props';
import { Stage } from './world/stage';
import { View } from './world/view';

type Tab = 'nook' | 'journal' | 'friends';
const ui = document.querySelector<HTMLElement>('#ui')!, box = (() => { try { return localStorage; } catch { return null; } })();
const store = new Store(box), view = new View(document.querySelector('#view')!), stage = new Stage(), ar = new ArDesk(view, stage), quality = new Quality();
const canShare = self === top; // a page embedded in another site may neither share nor download, so do not offer it
const rug = nookSet(); let desk: THREE.Group | null = null; view.scene.add(stage.group, rug);
let arReady = false, tab: Tab = 'nook', out = false, tool: Tool = 'none', size = 1;

const hud = new Hud({ home: goHome, feed, ball: () => pick('ball'), photo: snap, brush: () => pick('brush'), call: () => stage.call(), size: nextSize, move: () => { pick('none'); stage.reset(); ar.search(); } });
const nook = nookView(store, { ar: () => void playInAr(), desk: playOnDesk, debug: () => debug.toggle() }), journal = journalView(store, () => (arReady ? void playInAr() : playOnDesk())), friends = friendsView(store, (s) => { store.choose(s); void loadPet(); show('nook'); });
const pet = h('div', { cls: 'touch' });
const tabs = h('nav', { id: 'tabs', 'aria-label': '主選單' }, ...([['nook', 'home', '小窩'], ['journal', 'journal', '手帳'], ['friends', 'friends', '夥伴']] as const).map(([id, i, text]) => h('button', { type: 'button', 'data-tab': id, onclick: () => show(id) }, icon(i), text, h('i', { cls: 'tab-mark' }))));
ui.append(pet, nook.el, journal.el, friends.el, tabs, hud.el);
const debug = new Debug(view, stage, ar, quality, ui);
const hooks = { stroke: (s: number) => store.stroke(s), brush: (d: number) => store.brush(d), tapWhilePlacing: () => out && ar.phase !== 'off' && ar.phase !== 'placed' && (ar.place() || true), brushAt: (x: number, y: number, on: boolean) => hud.brushAt(x, y, on) };
const inputs = [new Input(pet, view, stage, hooks), new Input(hud.touch, view, stage, hooks)];

function show(t: Tab): void {
  tab = t; nook.el.hidden = pet.hidden = out || t !== 'nook'; journal.el.hidden = out || t !== 'journal'; friends.el.hidden = out || t !== 'friends'; tabs.hidden = out; hud.el.hidden = !out; ui.dataset.tab = out ? 'out' : t;
  for (const b of tabs.children) { if (b.getAttribute('data-tab') === t) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }
  if (t === 'nook') nook.refresh(arReady); if (t === 'journal') journal.refresh(store.today); if (t === 'friends') friends.refresh();
}
async function loadPet(): Promise<void> { try { await stage.setPet(store.active); stage.pet?.setLayers(quality.layers); } catch (e) { fail('寵物的檔案沒有載下來，請檢查網路後重新整理。', e); } }
function fail(text: string, e: unknown): void { console.error(e); ui.append(h('div', { id: 'stop', role: 'alert' }, h('h1', {}, '小窩打不開'), h('p', {}, text))); }

function leave(mode: 'desk' | 'ar'): void { out = true; stage.setMode(mode); rug.visible = false; pick('none'); hud.show(store.active, mode === 'ar'); hud.sizeLabel(['小', '中', '大'][size]); document.body.classList.toggle('desk', mode === 'desk'); show(tab); }
function playOnDesk(): void { if (!desk) { desk = deskSet(); view.scene.add(desk); } desk.visible = true; leave('desk'); hud.phase('placed'); view.frame('desk'); view.lightStage(stage.group, 2.6); stage.call(); }
async function playInAr(): Promise<void> {
  ar.scale = T.SIZES_M[size]; leave('ar'); hud.phase('searching');
  try { await ar.start(ui); } catch (e) { console.warn(e); ar.stop(); goHome(); say((e as Error).name === 'NotAllowedError' ? '沒有相機權限，先在這裡玩。要改的話，到瀏覽器的網站設定打開相機。' : '這支手機現在開不了 AR，先不開相機玩。'); playOnDesk(); }
}
ar.onPhase = (p) => { if (p === 'off') { goHome(); return; } hud.phase(p); if (p === 'placed') { stage.pet?.anim.land(); navigator.vibrate?.(20); stage.call(); } };
function goHome(): void { if (ar.phase !== 'off') { ar.stop(); return; } out = false; pick('none'); stage.setMode('nook'); rug.visible = true; if (desk) desk.visible = false; document.body.classList.remove('desk'); view.resize(); view.frame('nook'); view.lightStage(stage.group, 1.3); show('nook'); }
function say(text: string): void { hud.toast(text); }

function pick(t: Tool): void {
  tool = t === tool ? 'none' : t; if (tool === 'ball' && store.pet.pep < T.TIRED_BELOW) { tool = 'none'; say(`${INFO[store.active].name}玩累了，讓牠睡一下`); }
  stage.takeBall(tool === 'ball'); for (const i of inputs) i.brushing = tool === 'brush'; hud.useTool(tool);
}
function feed(): void { if (store.pet.full > 96) { say(`${INFO[store.active].name}已經飽飽的了`); return; } if (tool !== 'none') pick('none'); stage.feed(); }
function nextSize(): void { size = (size + 1) % T.SIZES_M.length; ar.resize(T.SIZES_M[size]); hud.sizeLabel(['小', '中', '大'][size]); }

function snap(): void {
  if (stage.mode !== 'ar') { void snapCanvas(view, '#E9DFCB').then(showPhoto); return; }
  const manual = () => { say('按鈕會藏起來幾秒，請用手機的截圖鍵拍'); setTimeout(() => hud.hideFor(5000), 2600); }; if (!ar.hasCamera) { manual(); return; }
  ar.onFrame = (frame, space) => { const p = snapAr(view, frame, space); if (p) void p.then(showPhoto); else manual(); };
}
function showPhoto(blob: Blob | null): void {
  if (!blob) { say('這張沒拍好，再試一次'); return; } void keepPhoto(store.today, blob); navigator.vibrate?.(15); const url = URL.createObjectURL(blob), close = () => { card.remove(); URL.revokeObjectURL(url); };
  const card = h('div', { id: 'snap', role: 'dialog', 'aria-label': '剛拍的照片' }, h('div', { cls: 'polaroid' }, h('img', { src: url, alt: `${INFO[store.active].name}在桌上` }), '貼進今天的手帳了'), h('div', { cls: 'choices' }, h('button', { type: 'button', onclick: close }, '繼續玩'), canShare && h('button', { type: 'button', onclick: () => void sharePhoto(blob, `desk-nook-${store.today}`) }, '分享'))); ui.append(card);
}

stage.onEvent = (e) => { if (e === 'ate') store.feed(); if (e === 'fetched') { store.fetch(); if (store.pet.pep < T.TIRED_BELOW && tool === 'ball') { pick('none'); say(`${INFO[store.active].name}玩累了，讓牠睡一下`); } } };
store.onSticker = (t) => { const s = STICKER[t]; hud.toast('新貼紙，貼進手帳了', h('span', { cls: 'sticker', style: `--c:${s.col};--r:${s.tilt}deg` }, icon(s.icon, 24, 2.2))); };
store.onChange = () => { if (!out && tab === 'nook') nook.refresh(arReady); };
quality.onChange = (n) => stage.pet?.setLayers(n);
setInterval(() => store.tick(), 60_000); addEventListener('visibilitychange', () => store.tick());
view.renderer.domElement.addEventListener('webglcontextlost', () => fail('手機的繪圖資源被收回了，重新整理就會回來。', 'context lost'));

let last = 0, left = 0; const eye = new THREE.Vector3(), hand = new THREE.Vector3(), head = new THREE.Vector3(), ray = new THREE.Ray();
view.renderer.setAnimationLoop((time: number, frame?: XRFrame) => {
  const raw = (time - last) / 1000, dt = Math.min(T.MAX_FRAME, Math.max(0, raw)); last = time; if (!out && tab !== 'nook') return;
  quality.frame(raw); ar.update(frame, dt); for (left += dt; left >= T.STEP; left -= T.STEP) stage.step(T.STEP);
  if (stage.mode === 'desk' && stage.pet) view.track(stage.pet.pose.x, stage.pet.pose.z, dt);
  eye.setFromMatrixPosition(view.eye.matrixWorld); view.ray(innerWidth / 2, innerHeight * 0.67, ray); ray.at(stage.mode === 'ar' ? T.BALL_HAND_M * (stage.group.scale.x / 0.18) : 3.4, hand);
  stage.animate(dt, left / T.STEP, eye, hand); const p = stage.pet, calm = p && !p.brain.busy && p.brain.mood !== 'sleep' && tool === 'none';
  if (out && p) { head.set(p.pose.x, p.height + 0.02 + p.pose.y, p.pose.z).applyMatrix4(stage.group.matrixWorld); hud.wish(calm ? wish(store).text : null, view.toScreen(head)); }
  view.renderer.render(view.scene, view.camera); debug.update(dt);
});

goHome(); void loadPet(); void ArDesk.supported().then((v) => { arReady = v; if (!out && tab === 'nook') nook.refresh(v); });
Object.assign(window, { nookDebug: { store, stage, view, ar } }); // for the headless checks and for poking around in the console
