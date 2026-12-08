import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { glowTexture, flameTexture, Confetti, Fireworks, dust } from '../fx.js';

// A 3D two-tier cake with one candle per year. Blow into the mic (or tap) to blow them out.
export function createCake(app) {
  const { theme, content: C, renderer, audio, gsap } = app;
  const $ = (id) => document.getElementById(id);
  const scene = new THREE.Scene();
  scene.environment = app.envMap;
  scene.environmentIntensity = 0.3;
  const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.1, 300);
  const target = new THREE.Vector3(0, 2.7, 0);

  const hemi = new THREE.HemisphereLight(0xffeef6, 0x1a1030, 0.45); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff0e8, 1.1); key.position.set(4, 9, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(new THREE.Color(theme.accent2), 1.4); rim.position.set(-6, 4, -6); scene.add(rim);
  const flameLight = new THREE.PointLight(0xffa860, 5, 14, 2); flameLight.position.set(0, 5.5, 0); scene.add(flameLight);

  const cake = new THREE.Group(); scene.add(cake);
  const white = new THREE.Color('#fff6ef');
  const c1 = new THREE.Color(theme.accent).lerp(white, 0.28), c2 = new THREE.Color(theme.accent2).lerp(white, 0.25);
  const frost = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.6, sheen: 0.7, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.45 });
  const cream = new THREE.MeshPhysicalMaterial({ color: white, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.25 });
  const pearlMat = new THREE.MeshPhysicalMaterial({ color: '#fffaf2', roughness: 0.12, metalness: 0.15, iridescence: 1, iridescenceIOR: 1.45, clearcoat: 1 });
  const d = new THREE.Object3D();

  const plate = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.0, 0.22, 80), new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: 0.2, roughness: 0.12, clearcoat: 1 }));
  plate.position.y = 0.11; cake.add(plate);

  const tiers = [{ r: 3.1, h: 2.0, y: 0.22, mat: frost(c1) }, { r: 2.15, h: 1.6, y: 2.22, mat: frost(c2) }];
  for (const t of tiers) {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(t.r, t.r, t.h, 80), t.mat);
    body.position.y = t.y + t.h / 2; cake.add(body);
    const top = t.y + t.h;
    const lip = new THREE.Mesh(new THREE.TorusGeometry(t.r - 0.02, 0.14, 14, 100), cream);
    lip.rotation.x = Math.PI / 2; lip.position.y = top; cake.add(lip);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(t.r, t.r, 0.06, 80), cream);
    cap.position.y = top + 0.01; cake.add(cap);
    const dripN = Math.round(t.r * 13);
    const drips = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.12, 1, 4, 10), cream, dripN);
    for (let i = 0; i < dripN; i++) {
      const a = (i / dripN) * Math.PI * 2 + Math.random() * 0.05;
      const len = 0.35 + Math.random() * Math.random() * 0.8;
      d.position.set(Math.cos(a) * (t.r + 0.02), top - len / 2 - 0.05, Math.sin(a) * (t.r + 0.02));
      d.rotation.set(0, 0, 0); d.scale.set(1 + Math.random() * 0.25, len, 1);
      d.updateMatrix(); drips.setMatrixAt(i, d.matrix);
    }
    cake.add(drips);
    const pearlN = Math.round(t.r * 17);
    const pearls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 14, 12), pearlMat, pearlN);
    for (let i = 0; i < pearlN; i++) {
      const a = (i / pearlN) * Math.PI * 2;
      d.position.set(Math.cos(a) * (t.r + 0.06), t.y + 0.12, Math.sin(a) * (t.r + 0.06));
      d.scale.setScalar(1); d.updateMatrix(); pearls.setMatrixAt(i, d.matrix);
    }
    cake.add(pearls);
  }
  // sprinkles
  const palette = [theme.accent, theme.accent2, theme.gold, '#ffffff', '#8fe3ff'];
  const SPR = 190;
  const spr = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.035, 0.12, 2, 6), new THREE.MeshStandardMaterial({ roughness: 0.4 }), SPR);
  const tc = new THREE.Color();
  for (let i = 0; i < SPR; i++) {
    let r, y;
    if (i < 100) { r = 2.4 + Math.random() * 0.5; y = 2.25; } else { r = Math.sqrt(Math.random()) * 1.25; y = 3.88; }
    const a = Math.random() * Math.PI * 2;
    d.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    d.rotation.set(Math.PI / 2, 0, Math.random() * Math.PI); d.scale.setScalar(1);
    d.updateMatrix(); spr.setMatrixAt(i, d.matrix); spr.setColorAt(i, tc.set(palette[i % palette.length]));
  }
  cake.add(spr);

  // candles
  const cc = document.createElement('canvas'); cc.width = 64; cc.height = 256;
  const cg = cc.getContext('2d');
  cg.fillStyle = '#fffaf4'; cg.fillRect(0, 0, 64, 256);
  cg.fillStyle = theme.accent;
  for (let y = -64; y < 256; y += 40) { cg.beginPath(); cg.moveTo(0, y); cg.lineTo(64, y + 32); cg.lineTo(64, y + 48); cg.lineTo(0, y + 16); cg.fill(); }
  const candleTex = new THREE.CanvasTexture(cc); candleTex.colorSpace = THREE.SRGBColorSpace;
  const candleMat = new THREE.MeshStandardMaterial({ map: candleTex, roughness: 0.45 });
  const wickMat = new THREE.MeshBasicMaterial({ color: 0x2a1a10 });
  const candleGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.85, 16), wickGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.14, 6);
  const glow = glowTexture(), flameTex = flameTexture();
  const flames = [];
  const count = Math.max(1, Math.min(30, C.age || 18));
  const TOP = 3.86;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const x = Math.cos(a) * 1.62, z = Math.sin(a) * 1.62;
    const cm = new THREE.Mesh(candleGeo, candleMat); cm.position.set(x, TOP + 0.425, z); cake.add(cm);
    const wick = new THREE.Mesh(wickGeo, wickMat); wick.position.set(x, TOP + 0.9, z); cake.add(wick);
    const outer = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xff8a3a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    outer.position.set(x, TOP + 1.08, z);
    const inner = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    inner.center.set(0.5, 0.1); inner.position.set(x, TOP + 0.9, z);
    cake.add(outer, inner);
    flames.push({ outer, inner, x, z, life: 1, alive: true, ph: Math.random() * 10 });
  }

  // floor glow + shadow
  const floor = new THREE.Mesh(new THREE.CircleGeometry(10, 64), new THREE.MeshBasicMaterial({ map: glow, color: new THREE.Color(theme.accent), transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.01; scene.add(floor);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(5.6, 48), new THREE.MeshBasicMaterial({ map: glow, color: 0x000000, transparent: true, opacity: 0.7, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.0; scene.add(shadow);

  const sparkles = dust(renderer, [theme.gold, '#ffffff', theme.accent2], { count: 140, radius: 7, height: 9, y: 0.5, sizeK: 55 });
  scene.add(sparkles);

  const confetti = new Confetti(palette, { max: 380, size: 1.1 });
  confetti.floor = 0; scene.add(confetti.mesh);
  const fw = new Fireworks(scene, { scale: 1 });

  // smoke puffs
  const smokes = [];
  function puff(f) {
    for (let k = 0; k < 6; k++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xc8c2d6, transparent: true, opacity: 0, depthWrite: false }));
      s.position.set(f.x, TOP + 1.0, f.z); s.scale.setScalar(0.12);
      cake.add(s);
      smokes.push({ s, age: -k * 0.1, vx: (Math.random() - 0.5) * 0.25, vz: (Math.random() - 0.5) * 0.25 });
    }
  }

  /* ---- mic ---- */
  let mic = null;
  async function startMic() {
    const ctx = audio.audioCtx();
    if (!ctx || !navigator.mediaDevices?.getUserMedia) return false;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const src = ctx.createMediaStreamSource(stream);
      const an = ctx.createAnalyser(); an.fftSize = 1024; src.connect(an);
      mic = { stream, an, buf: new Float32Array(an.fftSize), base: 0.01, t0: performance.now() };
      return true;
    } catch (e) { return false; }
  }
  function micLevel() {
    if (!mic) return 0;
    mic.an.getFloatTimeDomainData(mic.buf);
    let s = 0; for (let i = 0; i < mic.buf.length; i++) s += mic.buf[i] * mic.buf[i];
    const rms = Math.sqrt(s / mic.buf.length);
    if (performance.now() - mic.t0 < 700) { mic.base = Math.max(mic.base, rms); return 0; }
    const thr = Math.max(0.05, mic.base * 2.2);
    return THREE.MathUtils.clamp((rms - thr) / (thr * 1.5), 0, 1);
  }
  function stopMic() { mic?.stream.getTracks().forEach((t) => t.stop()); mic = null; }

  /* ---- state ---- */
  const st = { gust: 0, wind: 0, blowTime: 0, done: false, force: false };
  let controls = null, timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  function setWishUI() {
    $('cake-title').textContent = C.cake.wishTitle;
    $('cake-sub').textContent = C.cake.wishSub;
    $('cake-status').textContent = 'drag to spin the cake';
    $('cake-actions').hidden = false;
    $('cake-next').hidden = true;
  }
  $('btn-mic').onclick = async () => {
    $('cake-status').textContent = 'asking for your microphone…';
    const ok = await startMic();
    $('cake-status').textContent = ok ? 'listening… now blow! 🌬️' : "couldn't use the mic, so tap to blow instead ♡";
    if (ok) $('btn-mic').hidden = true;
  };
  $('btn-blow').onclick = () => {
    audio.audioCtx(); audio.whoosh(0.2);
    st.force = true;
    gsap.to(st, { gust: 1, duration: 0.25, onComplete: () => gsap.to(st, { gust: 0, duration: 1.2, delay: 0.9 }) });
  };

  function celebrate() {
    st.done = true; stopMic();
    $('cake-actions').hidden = true;
    gsap.to(flameLight, { intensity: 0, duration: 0.8 });
    gsap.to(hemi, { intensity: 0.2, duration: 0.8 });
    gsap.to(scene, { environmentIntensity: 0.2, duration: 0.8 });
    later(() => {
      audio.sparkle();
      $('cake-title').textContent = C.cake.doneTitle;
      $('cake-sub').textContent = C.cake.doneSub;
      $('cake-status').textContent = '';
      app.ui.reveal($('cake-title'));
      confetti.burst(new THREE.Vector3(0, 9, 0), 360, { spread: 7, up: 2, out: 3 });
      gsap.to(hemi, { intensity: 0.45, duration: 2, delay: 1.5 });
      gsap.to(scene, { environmentIntensity: 0.3, duration: 2, delay: 1.5 });
      const cols = [theme.accent, theme.accent2, theme.gold, '#ffffff'];
      for (let k = 0; k < 9; k++) later(() => {
        const to = new THREE.Vector3((Math.random() - 0.5) * 12, 8 + Math.random() * 4, -4 - Math.random() * 4);
        fw.launch(new THREE.Vector3(to.x * 0.6, 0, to.z), to, cols[k % cols.length], { onBurst: () => audio.boom(0.25) });
      }, 300 + k * 520);
      later(() => { const b = $('cake-next'); b.hidden = false; gsap.from(b, { opacity: 0, y: 20, duration: 0.8 }); }, 2600);
    }, 900);
  }

  function fit() {
    const aspect = innerWidth / innerHeight;
    camera.aspect = aspect; camera.updateProjectionMatrix();
    const dist = THREE.MathUtils.clamp(9.6 / (0.69 * aspect), 16, 26);
    const dir = new THREE.Vector3().subVectors(camera.position, target);
    if (dir.lengthSq() < 0.01) dir.set(0, 0.42, 1);
    camera.position.copy(target).addScaledVector(dir.normalize(), dist);
  }

  return {
    scene, camera,
    bloom: { strength: 0.9, radius: 0.55, threshold: 0.92 },
    enter() {
      for (const f of flames) { f.alive = true; f.life = 1; f.outer.visible = f.inner.visible = true; }
      Object.assign(st, { gust: 0, wind: 0, blowTime: 0, done: false, force: false });
      flameLight.intensity = 26; hemi.intensity = 0.55; scene.environmentIntensity = 0.3;
      camera.position.set(0, 0.42, 1);
      fit();
      controls = new OrbitControls(camera, renderer.domElement);
      Object.assign(controls, { enableZoom: false, enablePan: false, enableDamping: true, autoRotate: true, autoRotateSpeed: 0.7, minPolarAngle: 0.75, maxPolarAngle: 1.42 });
      controls.target.copy(target);
      $('btn-mic').hidden = false;
      setWishUI();
    },
    exit() {
      controls?.dispose(); controls = null;
      stopMic(); timers.forEach(clearTimeout); timers = [];
      fw.clear();
    },
    resize() { fit(); },
    update(t, dt) {
      controls?.update();
      sparkles.update(t);
      const lvl = Math.max(micLevel(), st.gust);
      st.wind += (lvl - st.wind) * Math.min(1, dt * 10);
      let alive = 0;
      for (const f of flames) {
        if (!f.alive) continue;
        if (st.wind > 0.2) {
          f.life -= dt * st.wind * (0.6 + Math.random() * 2.2) * (st.force ? 2.2 : 1);
          if (f.life <= 0) { f.alive = false; f.outer.visible = f.inner.visible = false; puff(f); audio.puff(); continue; }
        } else f.life = Math.min(1, f.life + dt * 0.4);
        alive++;
        const fl = 1 + Math.sin(t * 22 + f.ph) * 0.07 + Math.sin(t * 37 + f.ph * 2) * 0.05;
        const s = (0.35 + 0.65 * f.life) * fl;
        f.inner.scale.set(0.17 * s * (1 + st.wind * 0.3), 0.36 * s * (1 - st.wind * 0.35), 1);
        f.inner.material.rotation = -st.wind * 0.9 + Math.sin(t * 9 + f.ph) * 0.05;
        f.outer.scale.setScalar(0.75 * s);
        f.outer.material.opacity = 0.55 * f.life;
      }
      if (st.wind > 0.2) st.blowTime += dt;
      // a long, steady blow (or the tap button) always finishes the job
      if ((st.blowTime > 2.4 || (st.force && st.gust < 0.05 && st.blowTime > 0.6)) && alive > 0) {
        const f = flames.find((f) => f.alive); f.alive = false; f.outer.visible = f.inner.visible = false; puff(f); alive--;
      }
      if (!st.done) {
        flameLight.intensity = 5 * (alive / flames.length) * (0.92 + Math.sin(t * 17) * 0.05 + Math.random() * 0.06);
        if (alive === 0) celebrate();
      }
      for (let i = smokes.length - 1; i >= 0; i--) {
        const s = smokes[i]; s.age += dt;
        if (s.age < 0) continue;
        s.s.position.y += dt * 0.7; s.s.position.x += s.vx * dt; s.s.position.z += s.vz * dt;
        s.s.scale.setScalar(0.12 + s.age * 0.45);
        s.s.material.opacity = 0.3 * Math.min(1, s.age * 4) * Math.max(0, 1 - s.age / 2.4);
        if (s.age > 2.4) { cake.remove(s.s); s.s.material.dispose(); smokes.splice(i, 1); }
      }
      confetti.update(dt, t);
      fw.update(dt);
    },
  };
}
