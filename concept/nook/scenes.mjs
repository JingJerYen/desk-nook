// What the furniture pictures show: the room by day and by night, every piece with a pet in it, one bed slept in seven ways.
const F = -0.1, photo = '/concept/images/play-capybara.jpg';
/** The game's own home framing, for a given number of pet heights across the screen; `x` slides the camera sideways. */
const home = (wide, x = 0, w = 390, h = 844, below = 350, above = 128) => { const half = Math.tan((17 * Math.PI) / 180), px = Math.min(w / wide, (h - below - above) / 1.1), tall = h / px, d = tall / 2 / half, ty = (0.5 - below / h) * tall; return { pos: [x, ty + Math.sin(0.24) * d, Math.cos(0.24) * d], target: [x, ty, 0], fov: 34 }; };
const NIGHT = { sun: 0.1, hemi: 0.95, env: 0.5, rim: 0.3, sunColor: '#e4e4ff', sky: '#e0d6e2', ground: '#b09a9c' };
/** One bed, seven ways. */
const BED = {
  cat: { at: [0, 0.17, -0.02], turn: [0, 0.3, 0], shape: { lean: 0.26, nod: -0.02, tilt: 0.24, squat: 0.16, eyes: 'closed', armLx: -0.9, armRx: -0.9, wag: 0, watch: 0, reach: 1.1 } },
  dog: { at: [0.02, 0.17, 0.02], shape: { lean: 0.32, nod: -0.16, tilt: -0.16, squat: 0.08, eyes: 'happy', armLx: -1.25, armRx: -1.25, armLy: -0.2, armRy: 0.2, reach: 1.25, ears: 0.1, mouth: 0.9, watch: 0 } },
  koala: { at: [0, 0.16, 0.06], shape: { lean: 0.34, nod: 0.22, tilt: 0.12, eyes: 'closed', armLx: -0.7, armRx: -0.7, armLy: -0.3, armRy: 0.3, reach: 1.35, watch: 0 } },
  capybara: { at: [0, 0.2, 0], shape: { squat: 0.12, eyes: 'closed', watch: 0, nod: 0.05 } },
  guinea: { at: [0, 0.16, 0.02], shape: { squat: 0.3, eyes: 'closed', watch: 0, tuck: 0.6 } },
  bear: { at: [0, 0.22, -0.02], cozy: 'cuddle', t: 3 },
  duck: { at: [0, 0.2, 0.0], shape: { eyes: 'happy', watch: 0, nod: -0.05 } },
};
/** One pet per piece. */
const USE = {
  pudding: [{ piece: 'pudding', turn: [0, 0.3, 0], squash: [1.05, 0.9, 1.05] }, { pet: 'capybara', at: [0, 0.39, -0.02], shape: { eyes: 'happy', nod: 0.02, mouth: 0.3, ears: 0.1, watch: 0.3 } }],
  lamp: [{ piece: 'lamp', at: [0.42, 0, -0.12], on: 1 }, { pet: 'guinea', at: [-0.4, 0, 0.12], turn: [0, 0.42, 0], shape: { nod: -0.14, mouth: 0.4, ears: 0.15, watch: 0 } }],
  box: [{ piece: 'box' }, { pet: 'cat', at: [0, 0.1, -0.07], shape: { tuck: 0.95, armLx: -1.75, armRx: -1.75, armLy: -0.12, armRy: 0.12, reach: 1.3, lean: 0.12, nod: -0.06, tilt: 0.12, ears: 0.05, watch: 0.7 } }],
  swing: [{ piece: 'swing', turn: [0, 0.42, 0], move: [0.2, 0, 0] }, { pet: 'dog', at: [-0.035, 0.34, -0.2], turn: [0.2, 0.42, 0], shape: { armLx: -0.9, armRx: -0.9, armLy: 0.5, armRy: -0.5, reach: 1.2, ears: 0.4, mouth: 1, eyes: 'happy', legLx: -0.5, legRx: -0.5, watch: 0 } }],
  tree: [{ piece: 'tree', at: [0.14, 0, 0] }, { pet: 'koala', at: [-0.3, 0.05, 0.1], turn: [0, 1.15, 0], pose: 'hug', look: null }],
  donut: [{ piece: 'donut' }, { pet: 'bear', look: null, ...BED.bear }],
};
const cam = { pos: [0, 2.0, 5.4], target: [0, 0.55, 0], fov: 21 }, tall = { pos: [0, 2.0, 6.2], target: [0, 0.92, 0], fov: 21.5 }, bedCam = { pos: [0, 2.0, 5.0], target: [0, 0.42, 0], fov: 18 };
const phone = { w: 390, h: 844, ratio: 2 }, card = (k, c = cam) => ({ name: `p-${k}`, w: 340, h: 340, ratio: 2, catcher: 0.22, reach: 1.9, cam: c, items: USE[k] });
const at = (y, fov) => ({ pos: [0, 1.6 + y - 0.5, 5.6], target: [0, y, 0], fov }), tile = (k, cam, more = {}) => ({ name: `tile-${k}`, w: 240, h: 240, cam, reach: 1.9, items: [{ piece: k, ...more }] });
export default [
  { name: 'day', ...phone, cam: home(1.85, 0, 390, 844, 372, 128), reach: 2.3, items: [{ room: 1, photo }, { rug: 1 }, { piece: 'donut', at: [-0.95, F, -0.72] }, { piece: 'tree', at: [0.98, F, -0.86] }, { pet: 'cat' }] },
  { name: 'night', ...phone, cam: home(1.75, -0.62, 390, 844, 372, 128), reach: 2.4, ...NIGHT, items: [{ room: 1, night: 1, photo }, { rug: 1 }, { piece: 'donut', at: [-0.95, F, -0.62] }, { piece: 'lamp', at: [-0.22, F, -1.0], on: 1 }, { pet: 'duck', at: [-0.95, F + 0.2, -0.62], look: null, shape: { eyes: 'closed', watch: 0 } }] },
  { name: 'arrange', ...phone, cam: home(2.72, 0, 390, 844, 484, 60), reach: 2.6, items: [{ room: 1, photo }, { rug: 1 }, { piece: 'donut', at: [-0.95, F, -0.66] }, { piece: 'tree', at: [0.98, F, -0.8] }, { pet: 'cat' }] },
  card('pudding'), card('box'), card('swing', tall), card('tree', tall), card('donut'),
  { name: 'p-lamp', w: 340, h: 340, ratio: 2, reach: 2.2, ...NIGHT, cam: { pos: [-0.02, 1.55, 4.9], target: [-0.02, 0.5, 0], fov: 21 }, items: [{ room: 1, night: 1 }, { piece: 'lamp', at: [0.42, F, -0.12], on: 1 }, { pet: 'guinea', at: [-0.42, F, 0.12], turn: [0, 0.42, 0], shape: { nod: -0.14, mouth: 0.4, ears: 0.15, watch: 0 } }] },
  ...Object.keys(BED).map((pet) => ({ name: `b-${pet}`, w: 280, h: 280, ratio: 2, catcher: 0.2, cam: bedCam, items: [{ piece: 'donut' }, { pet, look: null, ...BED[pet] }] })),
  tile('donut', at(0.22, 14.5)), tile('pudding', at(0.27, 13), { turn: [0, 0.3, 0] }), tile('lamp', at(0.42, 12)), tile('box', at(0.3, 15.5)), tile('swing', at(0.82, 22.5), { turn: [0, 0.42, 0] }), tile('tree', at(0.98, 22)),
];
