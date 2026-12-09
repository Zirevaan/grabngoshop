import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/* 3D-display voor de hero: zelfde model als op de live site, in een eigen vak, met slepen om te draaien. */
function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
/* De display is opgebouwd uit foto's van de echte GRAB N GO display (rechtgetrokken),
   op een nagebouwde vorm: voetplaat, zwarte middenkolom met kop, twee plexiglas bakken. */
const CASE_B = -1.43;
const K = 0.039; // centimeter -> scène-eenheden
const DIM = { W: 21.4, H: 70, BOX: 9.1, COL_D: 9.8, COL_W: 22.9, HDR: 5.6, BASE_W: 25.5, BASE_D: 31.5, BASE_H: 1.2 };
const DUO_X = (DIM.BASE_W / 2 + 2.2) * K;

function photo(url) {
  const t = new THREE.TextureLoader().load(url);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function buildUnit(T) {
  const { W, H, BOX, COL_D, COL_W, HDR, BASE_W, BASE_D, BASE_H } = DIM;
  const zc = COL_D / 2, zf = zc + BOX;
  const u = new THREE.Group();
  const black = new THREE.MeshPhysicalMaterial({ color: 0x060607, roughness: 0.16, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.1 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(BASE_W, BASE_H, BASE_D), black); base.position.y = BASE_H / 2; u.add(base);
  const body = new THREE.Group(); body.position.y = BASE_H; u.add(body);
  const col = new THREE.Mesh(new THREE.BoxGeometry(COL_W, H + HDR, COL_D), black); col.position.y = (H + HDR) / 2; body.add(col);

  const pm = map => new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, toneMapped: false });
  const mFront = pm(T.front), mSF = pm(T.sideF), mSL = pm(T.sideL);
  const add = (w, mat, ry, x, z) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, H), mat); p.rotation.y = ry; p.position.set(x, H / 2, z); body.add(p); };
  add(W, mFront, 0, 0, zf);                       // voorkant
  add(W, mFront, Math.PI, 0, -zf);                // deurkant
  add(BOX, mSF, Math.PI / 2, W / 2, zc + BOX / 2);
  add(BOX, mSL, Math.PI / 2, W / 2, -(zc + BOX / 2));
  add(BOX, mSL, -Math.PI / 2, -W / 2, zc + BOX / 2);
  add(BOX, mSF, -Math.PI / 2, -W / 2, -(zc + BOX / 2));

  // logo op beide kanten van de kop
  const logoMat = new THREE.MeshBasicMaterial({ map: T.logo, transparent: true, toneMapped: false });
  const LH = COL_W * 334 / 1400;
  [1, -1].forEach(s => { const p = new THREE.Mesh(new THREE.PlaneGeometry(COL_W, LH), logoMat); p.position.set(0, H + HDR - LH / 2 + 0.05, s * (zc + 0.03)); if (s < 0) p.rotation.y = Math.PI; body.add(p); });

  // plexiglas: glans, deksel en randen
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, roughness: 0.04, envMapIntensity: 2, depthWrite: false });
  const lid = new THREE.MeshPhysicalMaterial({ color: 0xdde1e6, transparent: true, opacity: 0.6, roughness: 0.12, envMapIntensity: 1.4, depthWrite: false, side: THREE.DoubleSide });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x7d848c, transparent: true, opacity: 0.55 });
  [1, -1].forEach(s => {
    const geo = new THREE.BoxGeometry(W + 0.3, H + 0.2, BOX + 0.15);
    const shell = new THREE.Mesh(geo, glass); shell.position.set(0, H / 2 + 0.1, s * (zc + BOX / 2 + 0.08)); shell.renderOrder = 5; body.add(shell);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat); e.position.copy(shell.position); body.add(e);
    const l = new THREE.Mesh(new THREE.PlaneGeometry(W, BOX), lid); l.rotation.x = -Math.PI / 2; l.position.set(0, H + 0.02, s * (zc + BOX / 2)); l.renderOrder = 4; body.add(l);
  });

  // deurbeslag: twee scharnieren en het slot
  const hm = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.45, metalness: 0.3 });
  const sm = new THREE.MeshStandardMaterial({ color: 0x2c2c2e, roughness: 0.35, metalness: 0.8 });
  const HH = 8, LW = 1.7, TH = 0.22, xe = -(W / 2 + 0.2), zd = -(zf + 0.16);
  [H * 0.9125, H * 0.1175].forEach(cy => {
    const a = new THREE.Mesh(new THREE.BoxGeometry(LW, HH, TH), hm); a.position.set(xe + LW / 2 + 0.1, cy, zd - TH / 2); body.add(a);
    const b = new THREE.Mesh(new THREE.BoxGeometry(TH, HH, LW), hm); b.position.set(xe - TH / 2, cy, zd + LW / 2 + 0.1); body.add(b);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, HH, 20), hm); pin.position.set(xe - 0.12, cy, zd - 0.12); body.add(pin);
    [-HH * 0.33, 0, HH * 0.33].forEach(dy => {
      const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.12, 16), sm); s1.rotation.x = Math.PI / 2; s1.position.set(xe + LW / 2 + 0.1, cy + dy, zd - TH - 0.05); body.add(s1);
      const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.12, 16), sm); s2.rotation.z = Math.PI / 2; s2.position.set(xe - TH - 0.05, cy + dy, zd + LW / 2 + 0.1); body.add(s2);
    });
  });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xd9dbde, roughness: 0.18, metalness: 1 });
  const lx = W * 0.294, ly = H * 0.48;
  const lock = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 1.5, 36), chrome); lock.rotation.x = Math.PI / 2; lock.position.set(lx, ly, zd - 0.75); body.add(lock);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.35, 36), chrome); rim.rotation.x = Math.PI / 2; rim.position.set(lx, ly, zd - 0.18); body.add(rim);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.95, 0.06), new THREE.MeshBasicMaterial({ color: 0x111111 })); slot.position.set(lx, ly, zd - 1.52); body.add(slot);

  u.scale.setScalar(K); u.position.y = CASE_B - BASE_H * K;
  return u;
}

export function initHero3D(box) {
  const canvas = box.querySelector('canvas');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return false; }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50); camera.position.set(0, 0.06, 7.3);
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(3, 5, 6); scene.add(key);
  const inner = new THREE.PointLight(0xffffff, 4, 3); inner.position.set(0, 0.2, 1.4);

  let pending = 4;
  const mgr = () => { if (--pending === 0) box.classList.add('is-3d'); };
  const load = url => { const t = new THREE.TextureLoader().load(url, mgr, undefined, mgr); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const T = { front: load('/tex/front.jpg'), sideF: load('/tex/side-a.jpg'), sideL: load('/tex/side-b.jpg'), logo: load('/tex/logo.png') };
  const display = new THREE.Group(); display.add(buildUnit(T), inner); scene.add(display);

  const sh = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    map: tex(256, 256, g => { const r = g.createRadialGradient(128, 128, 8, 128, 128, 128); r.addColorStop(0, 'rgba(0,0,0,.34)'); r.addColorStop(0.4, 'rgba(0,0,0,.12)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); })
  }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = CASE_B - 0.085; scene.add(sh);

  const resize = () => { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  new ResizeObserver(resize).observe(box); resize();

  /* slepen = draaien; loslaten = rustig verder draaien */
  let ry = -0.55, vel = 0, drag = null, touched = false;
  canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, ry }; touched = true; vel = 0; canvas.setPointerCapture(e.pointerId); box.classList.add('is-drag', 'is-touched'); });
  canvas.addEventListener('pointermove', e => { if (!drag) return; const n = drag.ry + (e.clientX - drag.x) * 0.012; vel = n - ry; ry = n; });
  const end = () => { drag = null; box.classList.remove('is-drag'); };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);

  let onscreen = true;
  new IntersectionObserver(es => { onscreen = es[0].isIntersecting; }).observe(box);
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!onscreen || document.hidden) return;
    if (!drag) { ry += vel; vel *= 0.94; if (!reduced) ry += dt * (touched ? 0.12 : 0.28); }
    display.rotation.y = ry; display.rotation.x = 0.05;
    renderer.render(scene, camera);
  });
  return true;
}
