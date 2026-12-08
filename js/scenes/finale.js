import * as THREE from 'three';
import { glowTexture, Fireworks, Confetti } from '../fx.js';

// A heart-shaped constellation draws itself, fireworks follow her taps, and the moon keeps a secret.
export function createFinale(app) {
  const { theme, content: C, audio, gsap } = app;
  const $ = (id) => document.getElementById(id);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 300);
  camera.position.set(0, 0, 30);
  const glow = glowTexture();

  const K = 26;
  const raw = [];
  for (let i = 0; i < K; i++) {
    const t = (i / K) * Math.PI * 2;
    raw.push([16 * Math.pow(Math.sin(t), 3), 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)]);
  }
  const heart = new THREE.Group(); scene.add(heart);
  const starSprites = raw.map((_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: new THREE.Color(i % 4 ? '#ffffff' : theme.gold).multiplyScalar(1.8), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    s.scale.setScalar(0); heart.add(s); return s;
  });
  const lineGeo = new THREE.BufferGeometry();
  const linePos = new Float32Array((K + 1) * 3);
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
  const lineMat = new THREE.LineBasicMaterial({ color: new THREE.Color(theme.accent2).multiplyScalar(1.4), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, toneMapped: false });
  const line = new THREE.Line(lineGeo, lineMat); heart.add(line);

  // moon
  const mc = document.createElement('canvas'); mc.width = mc.height = 256;
  const mg = mc.getContext('2d');
  const halo = mg.createRadialGradient(128, 128, 40, 128, 128, 128);
  halo.addColorStop(0, 'rgba(255,240,215,0.5)'); halo.addColorStop(1, 'rgba(255,240,215,0)');
  mg.fillStyle = halo; mg.fillRect(0, 0, 256, 256);
  const body = mg.createRadialGradient(110, 105, 10, 128, 128, 56);
  body.addColorStop(0, '#fffaf0'); body.addColorStop(1, '#f3dcb5');
  mg.fillStyle = body; mg.beginPath(); mg.arc(128, 128, 54, 0, 6.28); mg.fill();
  mg.fillStyle = 'rgba(190,160,130,0.25)';
  [[110, 112, 10], [148, 140, 13], [125, 158, 7], [150, 105, 6], [100, 145, 5]].forEach(([x, y, r]) => { mg.beginPath(); mg.arc(x, y, r, 0, 6.28); mg.fill(); });
  const moonTex = new THREE.CanvasTexture(mc); moonTex.colorSpace = THREE.SRGBColorSpace;
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, color: new THREE.Color(0.8, 0.8, 0.8), transparent: true, depthWrite: false }));
  scene.add(moon);
  const moonHit = new THREE.Mesh(new THREE.SphereGeometry(2, 8, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  scene.add(moonHit);

  const fw = new Fireworks(scene, { scale: 1.3 });
  const confetti = new Confetti([theme.accent, theme.accent2, theme.gold, '#ffffff'], { max: 300, size: 1.6 });
  confetti.floor = -20; scene.add(confetti.mesh);
  const cols = [theme.accent, theme.accent2, theme.gold, '#ffffff', '#8fe3ff'];
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();
  let vis = { w: 10, h: 20 }, draw = { p: 0 }, auto = 3, taps = 0, tl = null, wordTimer = null;

  function layout() {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    vis = app.visible(camera, 30);
    const s = Math.min((vis.w * 0.5) / 32, (vis.h * 0.26) / 22);
    const cy = vis.h * 0.14;
    raw.forEach(([x, y], i) => {
      starSprites[i].position.set(x * s, (y + 4) * s + cy, 0);
      linePos.set([x * s, (y + 4) * s + cy, 0], i * 3);
    });
    linePos.set(linePos.subarray(0, 3), K * 3);
    lineGeo.attributes.position.needsUpdate = true;
    const mx = -Math.min(vis.w * 0.34, 10), my = vis.h * 0.36;
    moon.position.set(mx, my, 0); moon.scale.setScalar(3.8);
    moonHit.position.copy(moon.position);
  }
  layout();

  function launchAt(x, y) {
    const to = new THREE.Vector3(x, y, (Math.random() - 0.5) * 4);
    fw.launch(new THREE.Vector3(x * 0.7 + (Math.random() - 0.5) * 3, -vis.h * 0.55, to.z), to, cols[(Math.random() * cols.length) | 0], { onBurst: () => audio.boom(0.22) });
  }

  function floatWords() {
    const words = C.ourWords || [];
    const box = $('floating-words'); box.innerHTML = '';
    if (!words.length) return;
    let k = 0;
    const spawn = () => {
      const s = document.createElement('span');
      s.textContent = words[k++ % words.length];
      s.style.left = 8 + Math.random() * 70 + '%'; s.style.top = 15 + Math.random() * 55 + '%';
      s.style.transform = `rotate(${(Math.random() - 0.5) * 16}deg)`;
      box.appendChild(s);
      gsap.timeline({ onComplete: () => s.remove() })
        .to(s, { opacity: 0.85, y: -20, duration: 2, ease: 'sine.out' })
        .to(s, { opacity: 0, y: -45, duration: 2, ease: 'sine.in' }, '+=1');
    };
    spawn();
    wordTimer = setInterval(spawn, 2200);
  }

  $('btn-replay').onclick = () => app.go('invite');
  $('secret-close').onclick = () => { const s = $('secret'); gsap.to(s, { opacity: 0, duration: 0.4, onComplete: () => { s.hidden = true; } }); };

  return {
    scene, camera,
    bloom: { strength: 0.9, radius: 0.55, threshold: 0.7 },
    enter() {
      layout();
      taps = 0; draw.p = 0; auto = 2.5;
      $('secret').hidden = true;
      starSprites.forEach((s) => s.scale.setScalar(0));
      lineGeo.setDrawRange(0, 0);
      tl?.kill();
      tl = gsap.timeline({ delay: 0.6 });
      tl.to(draw, {
        p: K + 1, duration: 4.2, ease: 'power1.inOut',
        onUpdate: () => {
          const n = Math.floor(draw.p);
          lineGeo.setDrawRange(0, n);
          starSprites.forEach((s, i) => { if (i < n && s.scale.x === 0) { gsap.to(s.scale, { x: 0.75, y: 0.75, duration: 0.6, ease: 'back.out(3)' }); if (i % 3 === 0) audio.chime(880 + i * 40, 0.8, 0.04); } });
        },
      });
      tl.add(() => {
        confetti.burst(new THREE.Vector3(0, vis.h * 0.55, 0), 300, { spread: vis.w, up: 0.5, out: 1.5 });
        for (let k = 0; k < 5; k++) setTimeout(() => launchAt((Math.random() - 0.5) * vis.w * 0.8, vis.h * (0.05 + Math.random() * 0.3)), k * 400);
      });
      floatWords();
    },
    exit() { tl?.kill(); clearInterval(wordTimer); fw.clear(); },
    resize() { layout(); },
    onTap(p) {
      ray.setFromCamera(p.ndc, camera);
      if (ray.intersectObject(moonHit).length) {
        taps++;
        audio.chime(523 * Math.pow(1.122, taps), 1, 0.1);
        gsap.fromTo(moon.scale, { x: 4.5, y: 4.5 }, { x: 3.8, y: 3.8, duration: 0.6, ease: 'elastic.out(1,0.4)' });
        if (taps >= (C.secret?.taps || 5)) {
          taps = 0;
          const s = $('secret'); s.hidden = false;
          gsap.fromTo(s, { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.7, ease: 'back.out(1.7)' });
          audio.sparkle();
          for (let k = 0; k < 3; k++) setTimeout(() => fw.burst(moon.position.clone(), theme.gold, { count: 90, speed: 4 }), k * 250);
        }
        return;
      }
      if (ray.ray.intersectPlane(plane, hit)) launchAt(hit.x, hit.y);
    },
    update(t, dt) {
      heart.position.y = Math.sin(t * 0.7) * 0.25;
      const beat = 1 + 0.035 * Math.pow(Math.max(0, Math.sin(t * 2.4)), 10);
      heart.scale.setScalar(beat);
      starSprites.forEach((s, i) => { s.material.opacity = 0.75 + Math.sin(t * 3 + i) * 0.25; });
      lineMat.opacity = 0.75 + Math.sin(t * 1.5) * 0.15;
      moon.material.rotation = Math.sin(t * 0.3) * 0.05;
      camera.position.x += (app.pointer.x * 1.2 - camera.position.x) * 0.03;
      camera.position.y += (app.pointer.y * 0.8 - camera.position.y) * 0.03;
      camera.lookAt(0, 0, 0);
      auto -= dt;
      if (auto < 0 && draw.p >= K) { auto = 2.2 + Math.random() * 2.5; launchAt((Math.random() - 0.5) * vis.w * 0.8, vis.h * (0.05 + Math.random() * 0.3)); }
      fw.update(dt); confetti.update(dt, t);
    },
  };
}
