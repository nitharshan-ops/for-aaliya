import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { glowTexture, pointsMaterial } from '../fx.js';

// A spiral galaxy. Some stars are memories: tap one and the camera flies to it.
export function createGalaxy(app) {
  const { theme, content: C, isMobile, renderer, audio, gsap } = app;
  const $ = (id) => document.getElementById(id);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 500);
  const galaxy = new THREE.Group(); scene.add(galaxy);

  const N = isMobile ? 9000 : 16000, R = 14, BR = 3, SPIN = 0.32;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N), ph = new Float32Array(N);
  const cIn = new THREE.Color(theme.gold), cMid = new THREE.Color(theme.accent), cOut = new THREE.Color(theme.accent2), c = new THREE.Color();
  const rs = () => Math.pow(Math.random(), 3) * (Math.random() < 0.5 ? 1 : -1);
  for (let i = 0; i < N; i++) {
    const r = Math.pow(Math.random(), 1.5) * R;
    const a = ((i % BR) / BR) * Math.PI * 2 + r * SPIN;
    const spread = 0.45 * (0.3 + r * 0.25);
    pos.set([Math.cos(a) * r + rs() * spread * 2, rs() * spread * 0.6, Math.sin(a) * r + rs() * spread * 2], i * 3);
    const k = r / R;
    if (k < 0.35) c.copy(cIn).lerp(cMid, k / 0.35); else c.copy(cMid).lerp(cOut, (k - 0.35) / 0.65);
    if (Math.random() < 0.08) c.lerp(new THREE.Color('#fff'), 0.7);
    col.set([c.r, c.g, c.b], i * 3);
    size[i] = 0.5 + Math.random() * 1.4; ph[i] = Math.random() * 6.28;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
  const mat = pointsMaterial(renderer, { sizeK: 75, alpha: 0.8, twinkle: 0.3 });
  galaxy.add(new THREE.Points(geo, mat));

  const glow = glowTexture();
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: new THREE.Color(theme.gold), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
  core.scale.setScalar(9); galaxy.add(core);

  // memory stars
  const mems = C.memories || [];
  const stars = mems.map((m, i) => {
    const r = 3.8 + (i / Math.max(1, mems.length - 1)) * (R * 0.62);
    const a = ((i % BR) / BR) * Math.PI * 2 + r * SPIN + 0.15;
    const g = new THREE.Group();
    g.position.set(Math.cos(a) * r, 0.5, Math.sin(a) * r);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: new THREE.Color(theme.accent).multiplyScalar(1.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    halo.scale.setScalar(2.6);
    const coreS = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: new THREE.Color(2, 2, 2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    coreS.scale.setScalar(0.9);
    const hitM = new THREE.Mesh(new THREE.SphereGeometry(2.1, 8, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    hitM.userData.i = i;
    g.add(halo, coreS, hitM);
    galaxy.add(g);
    return { g, halo, coreS, hitM, visited: false };
  });

  const ray = new THREE.Raycaster();
  let controls = null, flying = false, open = -1, saved = null;
  const rot = { speed: 1 };
  const lookTarget = new THREE.Vector3();

  function updateCount() {
    const v = stars.filter((s) => s.visited).length;
    $('gx-count').textContent = `${v} / ${stars.length} memories found`;
  }
  function fit() {
    const aspect = innerWidth / innerHeight;
    camera.aspect = aspect; camera.updateProjectionMatrix();
    return THREE.MathUtils.clamp(22 / aspect, 21, 40);
  }

  function focus(i) {
    if (flying || open >= 0) return;
    const s = stars[i];
    flying = true; controls.enabled = false;
    saved = { pos: camera.position.clone(), tgt: controls.target.clone() };
    gsap.to(rot, { speed: 0, duration: 0.8 });
    const wp = new THREE.Vector3(); s.g.getWorldPosition(wp);
    const out = wp.clone().setY(0).normalize();
    const camTo = wp.clone().addScaledVector(out, -Math.min(4.2, wp.clone().setY(0).length() * 0.55)).add(new THREE.Vector3(0, 2.6, 0));
    const look = wp.clone().add(new THREE.Vector3(0, -1.4, 0));
    lookTarget.copy(controls.target);
    audio.chime(659, 1.6, 0.1); audio.whoosh(0.1);
    gsap.to(lookTarget, { x: look.x, y: look.y, z: look.z, duration: 1.8, ease: 'power3.inOut' });
    gsap.to(camera.position, { x: camTo.x, y: camTo.y, z: camTo.z, duration: 1.8, ease: 'power3.inOut', onComplete: () => showCard(i) });
  }
  function showCard(i) {
    open = i;
    const m = mems[i], card = $('mem-card'), ph = $('mem-photo');
    if (m.photo) { ph.className = 'mem-photo'; ph.style.backgroundImage = `url("${m.photo}")`; ph.textContent = ''; }
    else { ph.className = 'mem-photo placeholder'; ph.style.backgroundImage = ''; ph.textContent = 'photo goes here'; }
    $('mem-date').textContent = m.date || '';
    $('mem-title').textContent = m.title || '';
    $('mem-text').textContent = m.text || '';
    card.hidden = false;
    gsap.to('#ch-galaxy .ch-head, #ch-galaxy .ch-foot', { autoAlpha: 0, duration: 0.4 });
    gsap.fromTo(card, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' });
    audio.sparkle();
    stars[i].visited = true;
    stars[i].halo.material.color.set(theme.gold).multiplyScalar(1.6);
    updateCount();
  }
  $('mem-close').onclick = () => {
    const card = $('mem-card');
    gsap.to(card, { opacity: 0, y: 30, duration: 0.4, onComplete: () => { card.hidden = true; } });
    gsap.to('#ch-galaxy .ch-head, #ch-galaxy .ch-foot', { autoAlpha: 1, duration: 0.8, delay: 1 });
    open = -1;
    gsap.to(lookTarget, { x: saved.tgt.x, y: saved.tgt.y, z: saved.tgt.z, duration: 1.6, ease: 'power3.inOut' });
    gsap.to(camera.position, {
      x: saved.pos.x, y: saved.pos.y, z: saved.pos.z, duration: 1.6, ease: 'power3.inOut',
      onComplete: () => {
        flying = false; controls.enabled = true; gsap.to(rot, { speed: 1, duration: 1.5 });
        const b = $('gx-next');
        if (b.hidden) { b.hidden = false; gsap.from(b, { opacity: 0, y: 20, duration: 0.8 }); }
      },
    });
  };

  return {
    scene, camera,
    bloom: { strength: 0.9, radius: 0.6, threshold: 0.3 },
    enter() {
      const dist = fit();
      camera.position.set(0, dist * 0.55, dist * 0.85);
      controls = new OrbitControls(camera, renderer.domElement);
      Object.assign(controls, { enableZoom: false, enablePan: false, enableDamping: true, autoRotate: true, autoRotateSpeed: 0.15, minPolarAngle: 0.35, maxPolarAngle: 1.35 });
      controls.target.set(0, 0, 0);
      $('mem-card').hidden = true; $('gx-next').hidden = !stars.some((s) => s.visited);
      flying = false; open = -1; rot.speed = 1;
      updateCount();
      // gentle intro dolly
      gsap.from(camera.position, { y: dist * 1.4, z: dist * 0.2, duration: 2.8, ease: 'power3.out' });
    },
    exit() { controls?.dispose(); controls = null; },
    resize() { fit(); },
    onTap(p) {
      if (!controls) return;
      ray.setFromCamera(p.ndc, camera);
      const hit = ray.intersectObjects(stars.map((s) => s.hitM))[0];
      if (hit) focus(hit.object.userData.i);
    },
    update(t, dt) {
      mat.uniforms.uTime.value = t;
      galaxy.rotation.y += dt * 0.035 * rot.speed;
      core.material.opacity = 0.75 + Math.sin(t * 1.3) * 0.1;
      stars.forEach((s, i) => {
        const p = 1 + Math.sin(t * 2.4 + i * 1.7) * 0.18;
        s.halo.scale.setScalar((open === i ? 3.4 : 2.6) * p);
        s.coreS.scale.setScalar(0.9 * (2 - p));
      });
      if (!controls) return;
      if (flying) camera.lookAt(lookTarget);
      else controls.update();
    },
  };
}
