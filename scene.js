// 3D-макет дома и двора. Собран по фотографиям, расположение условное.
import * as THREE from './vendor/three.module.min.js';

const stage = document.getElementById('stage'), canvas = document.getElementById('c3d'), pinsEl = document.getElementById('pins');
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const col = h => new THREE.Color(h);
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(28, 1, 1, 200);
const hemi = new THREE.HemisphereLight('#fff', '#888', 1);
const sun = new THREE.DirectionalLight('#fff', 2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 17, bottom: -17, near: 1, far: 80 });
sun.shadow.bias = -.0005; sun.shadow.normalBias = .04;
scene.add(hemi, sun);

// ---------- помощники ----------
const bank = {};
const mat = (c, o = {}) => bank[c + JSON.stringify(o)] ??= new THREE.MeshStandardMaterial({ color: c, roughness: .9, ...o });
const put = (m, x, y, z, p = scene) => { m.position.set(x, y, z); p.add(m); return m; };
const mesh = (g, m, cast = true) => { const b = new THREE.Mesh(g, m); b.castShadow = cast; b.receiveShadow = true; return b; };
const box = (w, h, d, m, cast) => mesh(new THREE.BoxGeometry(w, h, d), typeof m === 'string' ? mat(m) : m, cast);
const lit = [];
const light = (c, e, power = 1, o = {}) => { const m = new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: 0, roughness: .35, ...o }); lit.push([m, power]); return m; };
function tex(w, h, draw, rx, ry) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rx) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); }
  return t;
}
const R = rng(21);
const paving = (rx, ry) => new THREE.MeshStandardMaterial({ roughness: .95, map: tex(128, 128, (g, w) => {
  g.fillStyle = '#a59a92'; g.fillRect(0, 0, w, w);
  for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { g.fillStyle = ['#c3b5ab', '#b8aba3', '#cbbdb1', '#b3a39c'][R() * 4 | 0]; g.fillRect(x * 32 + (y % 2) * 16 + 1, y * 16 + 1, 30, 14); }
}, rx, ry) });
const stoneMap = tex(256, 128, (g, w, h) => {
  g.fillStyle = '#b9966a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 210; i++) { const x = R() * w, y = R() * h, s = 9 + R() * 12; g.fillStyle = ['#dcb987', '#cfa269', '#e6cba0', '#c08f5d', '#d9c3a4'][R() * 5 | 0]; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * 1.05 + R() * .4; g.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s * .7); } g.closePath(); g.fill(); g.strokeStyle = 'rgba(110,80,48,.5)'; g.stroke(); }
}, 5, 1);
const stone = new THREE.MeshStandardMaterial({ map: stoneMap, roughness: .95 });
const glowTex = tex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,220,150,1)'); r.addColorStop(.3, 'rgba(255,190,100,.4)'); r.addColorStop(1, 'rgba(255,180,80,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const glows = [];
const glow = (s, x, y, z, k = 1, tint = '#ffffff') => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: tint, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); p.scale.setScalar(s); put(p, x, y, z); glows.push([p, k]); return p; };
const pool = (x, z, s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: glowTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); m.rotation.x = -Math.PI / 2; put(m, x, .06, z); glows.push([{ material: m.material }, .55]); };
function slab(w, d, r, h, m) {
  const s = new THREE.Shape(), a = w / 2, b = d / 2;
  s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 10 }); g.rotateX(-Math.PI / 2);
  return mesh(g, m);
}

// ---------- участок ----------
put(slab(29, 21, 2.2, 1, mat('#8c7a66')), 0, -1.12, 0);
put(slab(29, 21, 2.2, .12, mat('#86a957')), 0, -.12, 0);
const flat = (w, d, m, x, z, y = .02) => { const p = mesh(new THREE.PlaneGeometry(w, d), m, false); p.rotation.x = -Math.PI / 2; return put(p, x, y, z); };
flat(2, 11.2, paving(2, 9), 1.6, 4.9);
flat(18, 1.7, paving(14, 1.5), -.6, .1, .025);
flat(6.4, 9.6, paving(5, 7), 10.4, 5.2, .03);
for (let i = 0; i < 9; i++) { const x = -12 + R() * 11, z = 3 + R() * 6; const s = mesh(new THREE.CircleGeometry(.8 + R(), 18), mat('#93b562'), false); s.rotation.x = -Math.PI / 2; put(s, x, .012, z); }

// каменная ограда
const wall = (w, d, x, z) => { put(box(w, 1.5, d, stone), x, .75, z); put(box(w + .12, .1, d + .12, '#8d5b43'), x, 1.54, z); };
wall(24.6, .3, 0, -9.9); wall(.3, 15.6, -13.9, -.2); wall(.3, 9, 13.9, -3.6);

// ---------- дом: светлые стены, треугольный фронтон, коричневая крыша ----------
const cream = '#ecd7a6', roof = '#6d4334', white = '#f5f3ec', dark = '#2f2723';
function gable(w, h, rise, d, x, z, wallC) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(0, h + rise); s.lineTo(-w / 2, h); s.closePath();
  put(mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), mat(wallC)), 0, 0, -d / 2, g);
  const len = Math.hypot(w / 2, rise) + .55, a = Math.atan2(rise, w / 2);
  [-1, 1].forEach(k => {
    const r = box(len, .16, d + 1, roof); r.rotation.z = -k * a; put(r, k * (w / 4 + .16), h + rise / 2 - .02, 0, g);
    const e = box(len, .2, .12, white); e.rotation.z = -k * a; put(e, k * (w / 4 + .16), h + rise / 2 - .02, d / 2 + .52, g);
  });
  return g;
}
const house = gable(8.6, 3.1, 3.3, 7.4, -1, -4.7, cream);
const warm = light('#4b5a60', '#ffc061', 1.5);
const win = (w, h, x, y, z, p, m = warm) => { put(box(w + .22, h + .22, .1, white, false), x, y, z, p); put(box(w, h, .12, m, false), x, y, z + .03, p); put(box(.07, h, .16, white, false), x, y, z + .03, p); };
win(1.1, 1.1, 0, 4.7, 3.72, house);
win(1.7, 1.4, -2.5, 1.75, 3.72, house);
// нижний козырёк и вход
const eave = box(9.6, .14, 1.9, roof); eave.rotation.x = .3; put(eave, 0, 2.95, 4.35, house);
put(box(1.9, 2.35, .14, white, false), 2.5, 1.2, 3.74, house);
put(box(.8, 2.15, .16, dark, false), 2.05, 1.12, 3.78, house); put(box(.8, 2.15, .16, warm, false), 2.95, 1.12, 3.78, house);
put(box(2.6, .16, 1.2, '#c3b5ab'), 2.5, .08, 4.4, house);
put(box(.8, 1.7, .8, '#a5553f'), -2.3, 6, -1.3, house); put(box(1, .14, 1, white), -2.3, 6.9, -1.3, house);
win(1.5, 1.3, 0, 1.75, 0, (() => { const g = new THREE.Group(); g.position.set(-4.3, 0, -1); g.rotation.y = -Math.PI / 2; house.add(g); return g; })());

// ---------- спа: деревянный блок с синими стеклоблоками ----------
const plank = new THREE.MeshStandardMaterial({ roughness: .8, map: tex(128, 128, (g, w) => { for (let i = 0; i < 8; i++) { g.fillStyle = ['#b98352', '#c28d5b', '#ad7848', '#c89664'][i % 4]; g.fillRect(0, i * 16, w, 15); g.fillStyle = '#80552f'; g.fillRect(0, i * 16 + 15, w, 1); } }, 1, 1) });
const spa = new THREE.Group(); spa.position.set(-9.3, 0, -4.9); scene.add(spa);
put(box(6, 2.9, 6.4, plank), 0, 1.45, 0, spa); put(box(6.7, .22, 7.1, roof), 0, 3.02, 0, spa);
const blocks = light('#4fb4d8', '#29b9f0', 1.25, { map: tex(48, 192, (g, w, h) => { g.fillStyle = '#e8f6fb'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 2; x++) { g.fillStyle = (x + y) % 2 ? '#74c5de' : '#a2dbea'; g.fillRect(x * 24 + 2, y * 24 + 2, 20, 20); } }) });
[-2.1, -.7, .7, 2.1].forEach(x => { put(box(.86, 2.3, .1, white, false), x, 1.42, 3.21, spa); put(box(.66, 2.1, .14, blocks, false), x, 1.42, 3.22, spa); });
// труба парилки
put(mesh(new THREE.CylinderGeometry(.2, .2, 1.5, 12), mat('#59605f')), -1.7, 3.7, -1, spa); put(mesh(new THREE.ConeGeometry(.36, .3, 12), mat('#59605f')), -1.7, 4.55, -1, spa);

// ---------- застеклённая терраса ----------
const ter = new THREE.Group(); ter.position.set(7.4, 0, -4.9); scene.add(ter);
put(box(7, .2, 6.6, '#7a3f2a'), 0, .1, 0, ter); put(box(7, 2.9, .2, stone), 0, 1.5, -3.2, ter); put(box(.2, 2.9, 6.4, stone), 3.4, 1.5, 0, ter);
const lid = put(box(7.8, .2, 7.3, '#e4ece8'), 0, 3.08, 0, ter); lid.rotation.x = .035;
for (let i = -7; i <= 7; i++) { const s = put(box(.1, .06, 7.3, '#b9cbc4', false), i * .52, 3.21, 0, ter); s.rotation.x = .035; }
for (let i = 0; i <= 5; i++) put(box(.14, 2.8, .14, dark), -3.4 + i * 1.36, 1.5, 3.2, ter);
put(box(7, .12, .12, dark), 0, 1.05, 3.2, ter); put(box(7, .12, .12, dark), 0, 2.86, 3.2, ter);
const glass = new THREE.MeshStandardMaterial({ color: '#cfe6ea', transparent: true, opacity: .2, roughness: .08, metalness: .2, depthWrite: false });
const pane = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 2.7), glass); put(pane, 0, 1.5, 3.18, ter);
put(box(3.4, .12, 1.3, '#f3ead8'), -.3, .98, .5, ter); [-1.5, 1.5].forEach(x => put(box(.14, .8, .9, '#5a2f1f'), x - .3, .55, .5, ter));
[-1.5, -.5, .5, 1.5].forEach(x => [-1, 1].forEach(k => { put(box(.6, .1, .55, '#5a2f1f'), x - .3, .62, .5 + k * 1.1, ter); put(box(.6, .75, .1, '#5a2f1f'), x - .3, 1, .5 + k * 1.38, ter); }));
const bulb = light('#e9d2a8', '#ffb54d', 2.6);
[-1.2, .6].forEach(x => { put(box(.03, .8, .03, dark, false), x, 2.55, .5, ter); put(mesh(new THREE.ConeGeometry(.36, .34, 14, 1, true), new THREE.MeshStandardMaterial({ color: '#7a5231', side: 2 }), false), x, 2.1, .5, ter); put(mesh(new THREE.SphereGeometry(.13, 10, 8), bulb, false), x, 1.98, .5, ter); });
const fire = light('#5a2d20', '#ff7a2a', 2.8);
put(box(1.6, 2, .7, stone), 2.2, 1.2, -2.6, ter); put(box(.9, .6, .1, fire, false), 2.2, 1.2, -2.22, ter);
const inside = new THREE.PointLight('#ffb45c', 0, 11, 1.4); put(inside, -.2, 2.1, 1.2, ter);

// ---------- навес ----------
const nav = new THREE.Group(); nav.position.set(10.4, 0, 5.2); scene.add(nav);
[-2.8, 2.8].forEach(x => [-3.9, 0, 3.9].forEach(z => put(box(.14, 2.6, .14, dark), x, 1.3, z, nav)));
const arcG = new THREE.CylinderGeometry(3.7, 3.7, 8.6, 22, 1, true, -.88, 1.76); arcG.rotateX(-Math.PI / 2);
const arc = new THREE.MeshStandardMaterial({ color: '#d99a52', side: 2, transparent: true, opacity: .72, roughness: .4 });
put(mesh(arcG, arc), 0, .24, 0, nav);
[-4.2, -2.1, 0, 2.1, 4.2].forEach(z => put(mesh(new THREE.TorusGeometry(3.68, .05, 6, 22, 1.76), mat(dark)), 0, .24, z, nav).rotation.z = Math.PI / 2 - .88);

// ---------- сад ----------
const leafy = ['#7f9e3d', '#a3ad3f', '#c9a93a', '#6d9440'];
function tree(x, z, s, c = 0) {
  put(mesh(new THREE.CylinderGeometry(.13 * s, .22 * s, 2.6 * s, 7), mat('#75604a')), x, 1.3 * s, z);
  [[0, 3.6, 0, 1.45], [-.95, 3, .3, 1], [.95, 3.1, -.2, 1.1], [.2, 2.9, .95, .9], [-.2, 4.5, -.3, .95]].forEach(([a, y, b, r], i) => { const m = mesh(new THREE.IcosahedronGeometry(r * s, 1), mat(leafy[(c + i) % 4], { flatShading: true })); m.rotation.set(R() * 3, R() * 3, 0); put(m, x + a * s, y * s, z + b * s); });
}
tree(-12.2, 6.2, .85, 0); tree(-5.6, 8, .72, 2); tree(-9.2, 8.6, .6, 1); tree(5.4, 5.6, .55, 1); tree(-13, -9, 1, 3); tree(5.6, 9, .7, 3);
const bush = (x, z, r, c = '#4f7a3c') => { const m = mesh(new THREE.IcosahedronGeometry(r, 1), mat(c, { flatShading: true })); m.scale.y = .8; put(m, x, r * .6, z); };
[[-4.6, .1, .7], [-3.4, -.1, .55], [-5.9, 1.6, .6], [3.6, 6.2, .55], [4, 7.4, .7], [-.4, 8.9, .5], [-1.2, 9.2, .6], [-13, 1, .8], [-12.9, 2.6, .6], [6.4, .6, .5], [6.1, 7.2, .6]].forEach(([x, z, r], i) => bush(x, z, r, ['#4f7a3c', '#5f8b43', '#7a4a3c'][i % 7 === 6 ? 2 : i % 2]));
[[-2.6, .3], [.1, 1.4], [3.4, 1.3]].forEach(([x, z]) => { put(mesh(new THREE.ConeGeometry(.55, 2.1, 8), mat('#3f6b3a', { flatShading: true })), x, 1.1, z); });
// аисты у стены
[[-8.2, 1.2, .4], [-7.2, 1.9, -.5]].forEach(([x, z, r]) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r; scene.add(g); const w = mat('#fbfbf6'); put(box(.04, .7, .04, '#c4532f', false), 0, .35, 0, g); const b = mesh(new THREE.SphereGeometry(.24, 10, 8), w); b.scale.set(1.5, .85, .8); put(b, 0, .82, 0, g); const n = box(.07, .55, .07, w, false); n.rotation.z = -.3; put(n, .33, 1.15, 0, g); put(mesh(new THREE.SphereGeometry(.09, 8, 6), w, false), .42, 1.42, 0, g); const k = mesh(new THREE.ConeGeometry(.03, .3, 5), mat('#c4532f'), false); k.rotation.z = -1.7; put(k, .62, 1.4, 0, g); });

// фонари вдоль дорожки
const lampM = light('#fff3d6', '#ffcf7d', 3);
[[.2, 3.2], [3, 4.8], [.2, 6.6], [3, 8.4], [-7.6, 6], [-3.6, 4.2]].forEach(([x, z]) => {
  put(mesh(new THREE.CylinderGeometry(.05, .08, 2, 7), mat('#22282a')), x, 1, z); put(box(.3, .36, .3, lampM, false), x, 2.16, z); const c = mesh(new THREE.ConeGeometry(.3, .22, 4), mat('#22282a')); c.rotation.y = Math.PI / 4; put(c, x, 2.45, z);
  glow(2.4, x, 2.2, z); pool(x, z, 5);
});
glow(5.2, 1.5, 1.5, -.5, .45); glow(4.4, 7.2, 1.9, -1.2, .6); glow(6, -9.3, 1.4, -1.2, .5, '#3fbcff'); glow(2.4, -1, 4.7, -.7, .5);

// пар из трубы
const steam = Array.from({ length: 7 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false })); scene.add(s); s.userData.t = i / 7; return s; });

// ---------- метки ----------
const PINS = [
  { t: 'Парилка и бассейн', p: 'bassein', at: [-9.3, 3.5, -2.6], c: [-8.6, 1.4, -3], az: .16 },
  { t: 'Дом', p: 'dom', at: [-1, 6.9, -2], c: [-.6, 2.4, -2], az: .05 },
  { t: 'Терраса', p: 'stol', at: [7.4, 3.5, -2.4], c: [6.6, 1.4, -2.6], az: -.3 },
  { t: 'Сад', p: 'sad', at: [-6.4, 1.3, 5], c: [-6.4, 1.2, 3.4], az: -.3 },
  { t: 'Навес', p: 'naves', at: [10.4, 4.1, 5.4], c: [9.4, 1.4, 4.4], az: .3 }
];
const shot = document.getElementById('shot'), back = document.getElementById('back');
const HOME = { c: new THREE.Vector3(0, 1.3, -.4), az: -.2, z: 1 };
let sel = -1, W = 1, H = 1, D = 60, day = 1, dayTo = 1, drag = null, running = false, visible = false, last = 0, time = 0, slow = 0, seen = 0, q = 1;
let az = -.95, azTo = HOME.az, zoom = 1.12, zoomTo = 1;
const target = HOME.c.clone(), targetTo = HOME.c.clone();
PINS.forEach((o, i) => {
  o.b = document.createElement('button'); o.b.type = 'button'; o.b.textContent = o.t; pinsEl.append(o.b); o.v = new THREE.Vector3();
  o.b.onclick = () => pick(i);
});
function pick(i) {
  sel = sel === i ? -1 : i;
  const o = PINS[sel];
  targetTo.copy(o ? new THREE.Vector3(...o.c) : HOME.c); zoomTo = o ? (W < 600 ? .5 : .52) : 1; azTo = o ? o.az : HOME.az;
  PINS.forEach((x, k) => { x.b.classList.toggle('sel', k === sel); x.b.setAttribute('aria-pressed', k === sel); });
  back.hidden = shot.hidden = !o;
  if (o) { shot.dataset.p = o.p; shot.querySelector('img').src = `img/${o.p}.webp`; shot.querySelector('span').textContent = o.t; }
  once();
}
back.onclick = () => pick(sel);
stage.querySelectorAll('[data-day]').forEach(b => b.onclick = () => {
  dayTo = +b.dataset.day; stage.classList.toggle('eve', !dayTo);
  stage.querySelectorAll('[data-day]').forEach(x => x.setAttribute('aria-pressed', x === b)); once();
});

// ---------- свет и камера ----------
const A = { hs: col('#a9b9ec'), hg: col('#77708f'), h: 1.75, sc: col('#ffb089'), s: 1.05 }, B = { hs: col('#e6f1fb'), hg: col('#b7ad8c'), h: 1.75, sc: col('#fff0d2'), s: 2.9 };
function mix(k) {
  hemi.color.lerpColors(A.hs, B.hs, k); hemi.groundColor.lerpColors(A.hg, B.hg, k); hemi.intensity = A.h + (B.h - A.h) * k;
  sun.color.lerpColors(A.sc, B.sc, k); sun.intensity = A.s + (B.s - A.s) * k; sun.position.set(-20 + 4 * k, 11 + 15 * k, 20);
  const n = 1 - k;
  lit.forEach(([m, p]) => m.emissiveIntensity = p * n); glows.forEach(([g, p]) => g.material.opacity = p * n); inside.intensity = 26 * n;
  renderer.shadowMap.needsUpdate = true;
}
function resize() {
  W = stage.clientWidth; H = stage.clientHeight; if (!W || !H) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * q); renderer.setSize(W, H, false);
  camera.aspect = W / H; camera.updateProjectionMatrix();
  const t = Math.tan(THREE.MathUtils.degToRad(14));
  D = Math.max(36.5 / (2 * t * camera.aspect), 20 / (2 * t));
  PINS.forEach(o => { o.w = o.b.offsetWidth; o.h = o.b.offsetHeight; });
  once();
}
function step(dt) {
  const f = calm.matches ? 1 : 1 - Math.exp(-dt * 3); time += calm.matches ? 0 : dt;
  if (day !== dayTo) { day += (dayTo - day) * f; if (Math.abs(day - dayTo) < .004) day = dayTo; mix(day); }
  target.lerp(targetTo, f); zoom += (zoomTo - zoom) * f; az += (azTo - az) * f;
  const a = az + (sel < 0 ? Math.sin(time * .22) * .1 : 0), el = sel < 0 ? .5 : .36, d = D * zoom;
  camera.position.set(target.x + Math.sin(a) * Math.cos(el) * d, target.y + Math.sin(el) * d, target.z + Math.cos(a) * Math.cos(el) * d);
  camera.lookAt(target); camera.updateMatrixWorld();
  steam.forEach(s => { const t = (s.userData.t + time * .14) % 1; s.position.set(-11 + t * 1.1, 4.8 + t * 3, -5.9); s.scale.setScalar(.5 + t * 2); s.material.opacity = Math.sin(t * Math.PI) * .5; });
  const used = [];
  PINS.map(o => { o.v.set(...o.at).project(camera); o.x = (o.v.x + 1) / 2 * W; o.y = (1 - o.v.y) / 2 * H; return o; }).sort((m, n) => n.y - m.y).forEach(o => {
    let x = Math.max(8, Math.min(W - o.w - 8, o.x - o.w / 2)), y = Math.max(8, o.y - o.h - 10);
    for (let k = 0; k < 6; k++) { const h = used.find(r => x < r.x + r.w + 6 && x + o.w + 6 > r.x && y < r.y + r.h + 6 && y + o.h + 6 > r.y); if (!h) break; y = h.y - o.h - 6; }
    used.push({ x, y, w: o.w, h: o.h }); o.b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    o.b.style.visibility = sel >= 0 ? 'hidden' : '';
  });
  renderer.render(scene, camera);
}
const once = () => { if (!running && visible) step(calm.matches ? 1 : .016); };
function loop(now) {
  if (!running) return;
  const gap = now - last; last = now; step(Math.min(.05, gap / 1000 || .016));
  if (gap < 400) { seen++; if (gap > 34) slow++; }
  if (seen > 70) { if (slow > 35 && q > .6) { q -= .2; resize(); } seen = slow = 0; } // телефон не успевает: снижаем чёткость
  requestAnimationFrame(loop);
}
function toggle() {
  const go = visible && !document.hidden && !calm.matches;
  if (go && !running) { running = true; last = performance.now(); requestAnimationFrame(loop); } else if (!go) { running = false; once(); }
}
stage.addEventListener('pointerdown', e => { if (!e.target.closest('button')) drag = { x: e.clientX, a: azTo }; });
addEventListener('pointermove', e => { if (drag) { azTo = Math.max(-1.15, Math.min(1.15, drag.a - (e.clientX - drag.x) * .006)); once(); } });
['pointerup', 'pointercancel'].forEach(k => addEventListener(k, () => drag = null));
document.addEventListener('visibilitychange', toggle);
new ResizeObserver(resize).observe(stage);
new IntersectionObserver(x => { visible = x.at(-1).isIntersecting; toggle(); }, { rootMargin: '60px' }).observe(stage);
mix(1); visible = true; resize(); toggle();
stage.classList.add('ready');
