import * as THREE from 'three';
import { pointsMaterial } from '../fx.js';

// Thousands of glowing particles that morph: her name → "Happy 18th Birthday" → a beating heart.
export function createParticles(app) {
  const { theme, content: C, isMobile, renderer, audio } = app;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 200);
  camera.position.set(0, 0, 30);

  const N = isMobile ? 4500 : 8000;
  const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), tgt = new Float32Array(N * 3);
  const col = new Float32Array(N * 3), size = new Float32Array(N), phase = new Float32Array(N), zj = new Float32Array(N);
  const cA = new THREE.Color(theme.accent), cB = new THREE.Color(theme.accent2), cG = new THREE.Color(theme.gold), cW = new THREE.Color(1, 1, 1), tmp = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const r = Math.random();
    if (r < 0.06) { tmp.copy(cW); size[i] = 1.8 + Math.random() * 1.4; }
    else if (r < 0.2) { tmp.copy(cG); size[i] = 1.1 + Math.random(); }
    else { tmp.copy(cA).lerp(cB, Math.random()); size[i] = 0.75 + Math.random() * 0.9; }
    col.set([tmp.r, tmp.g, tmp.b], i * 3);
    phase[i] = Math.random() * Math.PI * 2;
    zj[i] = (Math.random() - 0.5) * 1.2;
  }
  const geo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(pos, 3); posAttr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', posAttr);
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  const mat = pointsMaterial(renderer, { sizeK: 95, alpha: 0.55, twinkle: 0.35 });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);

  /* ---- shape sampling ---- */
  function fromRaw(raw, jitter) {
    const n = raw.length / 2;
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (let i = 0; i < n; i++) {
      const x = raw[i * 2], y = raw[i * 2 + 1];
      if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    const pts = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) {
      const k = (Math.random() * n) | 0;
      pts[i * 2] = raw[k * 2] - cx + (Math.random() - 0.5) * jitter;
      pts[i * 2 + 1] = -(raw[k * 2 + 1] - cy) + (Math.random() - 0.5) * jitter;
    }
    return { pts, w: maxX - minX, h: maxY - minY };
  }
  function textShape(lines, family, weight, style) {
    const W = 1600, H = 900;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true });
    const font = (s) => `${style} ${weight} ${s}px ${family}`;
    let s = 300; g.font = font(s);
    const longest = Math.max(...lines.map((l) => g.measureText(l).width));
    s = Math.min(s, (s * W * 0.9) / longest, (H * 0.9) / lines.length / 1.15);
    g.font = font(s); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
    lines.forEach((l, i) => g.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * s * 1.12));
    const d = g.getImageData(0, 0, W, H).data, raw = [];
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 140) raw.push(x, y);
    return fromRaw(raw, 2);
  }
  function heartShape() {
    const raw = [];
    while (raw.length < 24000) {
      const x = Math.random() * 2.6 - 1.3, y = Math.random() * 2.6 - 1.25;
      const a = x * x + y * y - 1, f = a * a * a - x * x * y * y * y;
      if (f <= 0 && (f > -0.04 || Math.random() < 0.45)) raw.push(x * 100, -y * 100);
    }
    return fromRaw(raw, 1);
  }
  const shapes = [
    textShape([C.name], "'Great Vibes'", 400, 'normal'),
    textShape(isMobile || innerWidth < innerHeight ? [`Happy ${C.age}th`, 'Birthday'] : [`Happy ${C.age}th Birthday`], "'Cormorant Garamond'", 600, 'italic'),
    heartShape(),
  ];
  const captions = C.particleCaptions || [];

  // Her name, traced from the hand-lettered image (dark ink on a light background).
  // Falls back to the Great Vibes font above if the image can't load.
  const lettering = new Image();
  lettering.onload = () => {
    const W = 1400, H = Math.round((W * lettering.height) / lettering.width);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    g.drawImage(lettering, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data, raw = [];
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
      const i = (y * W + x) * 4;
      if (d[i] + d[i + 1] + d[i + 2] < 330) raw.push(x, y);
    }
    if (raw.length < 200) return;
    shapes[0] = fromRaw(raw, 1.5);
    if (shapeIdx === 0) applyShape(0, false);
  };
  lettering.src = 'assets/name-lettering.webp';

  let shapeIdx = -1, timer = 0, cycles = 0, yOff = 0;
  function applyShape(k, kick = true) {
    shapeIdx = k;
    const s = shapes[k];
    const v = app.visible(camera, 30);
    const heart = k === 2;
    const sc = Math.min((v.w * 0.84) / s.w, (v.h * (heart ? 0.4 : 0.3)) / s.h);
    yOff = v.h * 0.05;
    for (let i = 0; i < N; i++) {
      tgt[i * 3] = s.pts[i * 2] * sc;
      tgt[i * 3 + 1] = s.pts[i * 2 + 1] * sc + yOff;
      tgt[i * 3 + 2] = zj[i] * (heart ? 2.2 : 1);
      if (kick) { vel[i * 3] += (Math.random() - 0.5) * 1.1; vel[i * 3 + 1] += (Math.random() - 0.5) * 1.1; vel[i * 3 + 2] += (Math.random() - 0.5) * 1.6; }
    }
    const cap = document.getElementById('pt-caption');
    app.gsap.fromTo(cap, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 1, delay: 0.6, onStart: () => { cap.textContent = captions[k] || ''; } });
    timer = 0;
  }
  function next() {
    const k = (shapeIdx + 1) % shapes.length;
    if (k === 0) cycles++;
    applyShape(k);
    audio.sparkle(); audio.whoosh(0.06);
    if (k === 2 && cycles === 0) setTimeout(() => {
      const b = document.getElementById('pt-next');
      if (b.hidden) { b.hidden = false; app.gsap.from(b, { opacity: 0, y: 20, duration: 0.8 }); }
    }, 1500);
  }

  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();
  let started = false;

  return {
    scene, camera,
    bloom: { strength: 0.7, radius: 0.5, threshold: 0.38 },
    enter() {
      for (let i = 0; i < N; i++) {
        const a = Math.random() * 6.28, b = Math.acos(Math.random() * 2 - 1), r = 30 + Math.random() * 40;
        pos[i * 3] = Math.sin(b) * Math.cos(a) * r; pos[i * 3 + 1] = Math.sin(b) * Math.sin(a) * r; pos[i * 3 + 2] = Math.cos(b) * r - 20;
        vel[i * 3] = vel[i * 3 + 1] = vel[i * 3 + 2] = 0;
        tgt[i * 3] = pos[i * 3] * 0.3; tgt[i * 3 + 1] = pos[i * 3 + 1] * 0.3; tgt[i * 3 + 2] = -5;
      }
      document.getElementById('pt-next').hidden = true;
      document.getElementById('pt-caption').textContent = '';
      shapeIdx = -1; cycles = 0; started = false;
      setTimeout(() => { started = true; applyShape(0, false); audio.sparkle(); }, 700);
    },
    resize(w, h) {
      camera.aspect = w / h; camera.updateProjectionMatrix();
      if (shapeIdx >= 0) applyShape(shapeIdx, false);
    },
    onTap() { if (started) next(); },
    update(t, dt) {
      mat.uniforms.uTime.value = t;
      if (started) { timer += dt; if (timer > 5.5) next(); }
      let px = 1e9, py = 1e9;
      if (app.pointer.active) {
        ray.setFromCamera(app.pointer.ndc, camera);
        if (ray.ray.intersectPlane(plane, hit)) { px = hit.x; py = hit.y; }
      }
      const f = Math.min(dt * 60, 2.5);
      const damp = Math.pow(0.86, f), k = 0.012 * f;
      const beat = shapeIdx === 2 ? 1 + 0.06 * Math.pow(Math.max(0, Math.sin(t * 2.6)), 8) + 0.03 * Math.pow(Math.max(0, Math.sin(t * 2.6 - 0.5)), 8) : 1;
      const R = 3.2, R2 = R * R;
      for (let i = 0; i < N; i++) {
        const ix = i * 3;
        const tx = tgt[ix] * beat + Math.sin(t * 1.3 + phase[i]) * 0.05;
        const ty = (tgt[ix + 1] - yOff) * beat + yOff + Math.cos(t * 1.1 + phase[i]) * 0.05;
        let ax = (tx - pos[ix]) * k, ay = (ty - pos[ix + 1]) * k, az = (tgt[ix + 2] - pos[ix + 2]) * k;
        const dx = pos[ix] - px, dy = pos[ix + 1] - py, d2 = dx * dx + dy * dy;
        if (d2 < R2) { const d = Math.sqrt(d2) + 0.001, s = ((R - d) / R) * 0.5 * f; ax += (dx / d) * s; ay += (dy / d) * s; az += s * 0.6; }
        vel[ix] = vel[ix] * damp + ax; vel[ix + 1] = vel[ix + 1] * damp + ay; vel[ix + 2] = vel[ix + 2] * damp + az;
        pos[ix] += vel[ix] * f * 0.6; pos[ix + 1] += vel[ix + 1] * f * 0.6; pos[ix + 2] += vel[ix + 2] * f * 0.6;
      }
      posAttr.needsUpdate = true;
      camera.position.x += (app.pointer.x * 1.6 - camera.position.x) * 0.03;
      camera.position.y += (app.pointer.y * 1.2 - camera.position.y) * 0.03;
      camera.lookAt(0, 0, 0);
    },
  };
}
