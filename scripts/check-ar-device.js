// Stand-in AR phone for headless checks: one level desk 75 cm up, a floor, and a wall that must be ignored.
import { XRDevice, metaQuest3 } from 'iwer';
const canvas = document.createElement('canvas'), DESK = 0.75; canvas.style.background = '#b79a7c';
const flat = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1], wall = [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1, -2, 1];
const room = {
  environmentCanvas: canvas, trackedPlanes: new Set(), trackedMeshes: new Set(), render() {}, version: '0', wallOnly: false,
  computeHitTestResults(m) { if (this.wallOnly) return [wall]; const o = [m[12], m[13], m[14]], d = [-m[8], -m[9], -m[10]], out = [wall]; for (const y of [DESK, 0]) { const t = (y - o[1]) / d[1]; if (t > 0 && Number.isFinite(t)) out.push(flat(o[0] + d[0] * t, y, o[2] + d[2] * t)); } return out; },
};
const d = new XRDevice({ ...metaQuest3, supportedFeatures: [...metaQuest3.supportedFeatures, 'dom-overlay'] }); d.installRuntime({ forceInstall: true }); d.stereoEnabled = false; d.ipd = 0; d.fovy = 1.05; d.installSEM(function () { return room; });
const mul = ([ax, ay, az, aw], [bx, by, bz, bw]) => [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];
window.fakePhone = { room, pose(x, y, z, pitch, yaw = 0) { const [qx, qy, qz, qw] = mul([0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], [Math.sin(pitch / 2), 0, 0, Math.cos(pitch / 2)]); d.position.set(x, y, z); d.quaternion.set(qx, qy, qz, qw); } };
