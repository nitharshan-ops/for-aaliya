import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CONTENT, THEMES } from './content.js';
import { createBackdrop, visibleSize } from './fx.js';
import * as audio from './audio.js';
import { createParticles } from './scenes/particles.js';
import { createCake } from './scenes/cake.js';
import { createGalaxy } from './scenes/galaxy.js';
import { createGallery } from './scenes/gallery.js';
import { createHearts } from './scenes/hearts.js';
import { createGift } from './scenes/gift.js';
import { createFinale } from './scenes/finale.js';
import { initUI } from './ui.js';

const gsap = window.gsap;
const params = new URLSearchParams(location.search);
const theme = THEMES[params.get('theme')] || THEMES[CONTENT.theme] || THEMES.twilight;
for (const [k, v] of Object.entries(theme)) document.documentElement.style.setProperty('--' + k, v);
document.querySelector('meta[name=theme-color]').content = theme.bg;
document.title = `For ${CONTENT.name} ✦`;

const isMobile = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
const canvas = document.getElementById('gl');
const veil = document.getElementById('veil');

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, powerPreference: 'high-performance' });
} catch (e) {
  document.getElementById('no-webgl').hidden = false;
  document.getElementById('loader').remove();
  throw e;
}
const DPR = Math.min(devicePixelRatio, isMobile ? 1.75 : 2);
renderer.setPixelRatio(DPR);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.setClearColor(theme.bg);

const pmrem = new THREE.PMREMGenerator(renderer);
const envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const backdrop = createBackdrop(theme, isMobile, renderer);

/* --- render pipeline: backdrop pass → chapter scene pass → bloom → output --- */
const composer = new EffectComposer(renderer);
const emptyScene = new THREE.Scene(), emptyCam = new THREE.PerspectiveCamera();
const bgPass = new RenderPass(backdrop.scene, backdrop.camera);
const scenePass = new RenderPass(emptyScene, emptyCam);
scenePass.clear = false; scenePass.clearDepth = true;
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.8, 0.5, 0.3);
composer.addPass(bgPass);
composer.addPass(scenePass);
composer.addPass(bloom);
composer.addPass(new OutputPass());

/* --- pointer (shared by all scenes) --- */
const pointer = { x: 0, y: 0, active: false, ndc: new THREE.Vector2() };
let active = null, down = null;
function setPointer(e) {
  pointer.x = (e.clientX / innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / innerHeight) * 2 + 1;
  pointer.ndc.set(pointer.x, pointer.y);
}
canvas.addEventListener('pointerdown', (e) => {
  setPointer(e); pointer.active = true;
  down = { x: e.clientX, y: e.clientY, t: performance.now() };
  active?.onDown?.(pointer, e);
});
window.addEventListener('pointermove', (e) => {
  setPointer(e);
  if (e.pointerType === 'mouse') pointer.active = true;
  active?.onMove?.(pointer, e);
});
window.addEventListener('pointerup', (e) => {
  setPointer(e);
  if (e.pointerType !== 'mouse') pointer.active = false;
  active?.onUp?.(pointer, e);
  if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 12 && performance.now() - down.t < 500) active?.onTap?.(pointer, e);
  down = null;
});
document.addEventListener('mouseleave', () => { pointer.active = false; });

/* --- app context handed to every scene --- */
const app = {
  THREE, gsap, theme, content: CONTENT, isMobile, renderer, envMap, audio, pointer, dpr: DPR,
  visible: visibleSize,
  go: (id) => go(id),
  ui: null,
};

const SCENES = {
  particles: createParticles, cake: createCake, galaxy: createGalaxy, gallery: createGallery,
  hearts: createHearts, gift: createGift, finale: createFinale,
};
export const CHAPTERS = {
  lock:      { scene: null },
  invite:    { scene: null,        title: 'The invitation' },
  particles: { scene: 'particles', title: 'Your name in stars' },
  cake:      { scene: 'cake',      title: 'Make a wish' },
  galaxy:    { scene: 'galaxy',    title: 'A galaxy of us' },
  gallery:   { scene: 'gallery',   title: 'Little snapshots' },
  reasons:   { scene: 'hearts',    title: 'Things I adore' },
  gift:      { scene: 'gift',      title: 'A gift' },
  letter:    { scene: 'hearts',    title: 'A letter' },
  finale:    { scene: 'finale',    title: 'Happy birthday' },
};
const instances = {};
function sceneFor(key) {
  if (!key) return null;
  if (!instances[key]) instances[key] = SCENES[key](app);
  return instances[key];
}

function setActive(sc) {
  active = sc;
  scenePass.scene = sc ? sc.scene : emptyScene;
  scenePass.camera = sc ? sc.camera : emptyCam;
  const b = sc?.bloom || { strength: 0.6, radius: 0.5, threshold: 0.3 };
  bloom.strength = b.strength; bloom.radius = b.radius; bloom.threshold = b.threshold;
  sc?.resize?.(innerWidth, innerHeight);
}

let current = null, busy = false;
async function go(id) {
  if (busy || id === current || !CHAPTERS[id]) return;
  busy = true;
  await gsap.to(veil, { opacity: 1, duration: current ? 0.7 : 0.01, ease: 'power2.inOut' });
  const prev = current ? CHAPTERS[current] : null, next = CHAPTERS[id];
  if (prev) {
    document.getElementById('ch-' + current).classList.remove('active');
    app.ui.exit(current);
    if (prev.scene !== next.scene) sceneFor(prev.scene)?.exit?.();
  }
  const sc = sceneFor(next.scene);
  if (!prev || prev.scene !== next.scene) { setActive(sc); sc?.enter?.(id); }
  else sc?.chapter?.(id);
  current = id;
  document.getElementById('ch-' + id).classList.add('active');
  app.ui.enter(id);
  renderer.compile?.(scenePass.scene, scenePass.camera);
  await gsap.to(veil, { opacity: 0, duration: 1.1, ease: 'power2.inOut' });
  busy = false;
}
app.current = () => current;

/* --- loop --- */
const clock = new THREE.Clock();
let t = 0;
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  t += dt;
  backdrop.update(t, dt, pointer);
  active?.update?.(t, dt);
  composer.render(dt);
}
renderer.setAnimationLoop(frame);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) renderer.setAnimationLoop(null);
  else { clock.getDelta(); renderer.setAnimationLoop(frame); }
});

function onResize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloom.setSize(Math.round(w * DPR * (isMobile ? 0.5 : 0.75)), Math.round(h * DPR * (isMobile ? 0.5 : 0.75)));
  backdrop.resize(w, h);
  for (const k in instances) instances[k].resize?.(w, h);
}
window.addEventListener('resize', onResize);
onResize();

/* --- boot --- */
(async function boot() {
  const fonts = Promise.all([
    document.fonts.load("40px 'Great Vibes'"),
    document.fonts.load("italic 600 40px 'Cormorant Garamond'"),
    document.fonts.load("500 40px 'Caveat'"),
    document.fonts.load("500 16px 'Quicksand'"),
  ]).catch(() => {});
  await Promise.race([fonts, new Promise((r) => setTimeout(r, 3500))]);
  app.ui = initUI(app, CHAPTERS);

  const unlocked = Date.now() >= new Date(CONTENT.unlockDate).getTime();
  const preview = params.has('preview');
  const start = params.get('chapter');
  const loader = document.getElementById('loader');
  gsap.to(loader, { opacity: 0, duration: 0.6, onComplete: () => loader.remove() });
  if (!unlocked && !preview) go('lock');
  else { audio.startMusic(CONTENT.music); go(start && CHAPTERS[start] ? start : 'invite'); }
})();
