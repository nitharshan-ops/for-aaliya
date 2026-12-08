import * as THREE from 'three';
import { glowTexture, drawHeartPath, Fireworks, Confetti, dust } from '../fx.js';

// A wrapped 3D gift box. Tap it: it shakes, the lid flies off, light pours out → the letter.
export function createGift(app) {
  const { theme, renderer, audio, gsap } = app;
  const scene = new THREE.Scene();
  scene.environment = app.envMap;
  scene.environmentIntensity = 0.6;
  const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 200);
  const target = new THREE.Vector3(0, 1.6, 0);

  scene.add(new THREE.HemisphereLight(0xffeef6, 0x1a1030, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 1.8); key.position.set(5, 8, 7); scene.add(key);
  const rim = new THREE.DirectionalLight(new THREE.Color(theme.accent2), 1.6); rim.position.set(-6, 3, -5); scene.add(rim);
  const inner = new THREE.PointLight(new THREE.Color(theme.gold), 0, 12, 1.5); inner.position.set(0, 3, 0); scene.add(inner);

  // wrapping paper
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = new THREE.Color(theme.accent).lerp(new THREE.Color(theme.bg2), 0.25).getStyle(); g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const px = x * 64 + (y % 2) * 32 + 16, py = y * 64 + 14;
    if ((x + y) % 2) { g.fillStyle = 'rgba(255,255,255,0.85)'; drawHeartPath(g, px, py, 26); g.fill(); }
    else { g.fillStyle = theme.gold; g.beginPath(); g.arc(px, py + 14, 4, 0, 6.28); g.fill(); }
  }
  const wrapTex = new THREE.CanvasTexture(c); wrapTex.colorSpace = THREE.SRGBColorSpace;
  wrapTex.wrapS = wrapTex.wrapT = THREE.RepeatWrapping; wrapTex.repeat.set(1.2, 1.2); wrapTex.anisotropy = 4;
  const wrapMat = new THREE.MeshPhysicalMaterial({ map: wrapTex, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.3, sheen: 0.3 });
  const ribbonMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(theme.gold), metalness: 0.75, roughness: 0.28, sheen: 1, sheenColor: new THREE.Color('#ffffff') });

  const gift = new THREE.Group(); scene.add(gift);
  const box = new THREE.Mesh(new THREE.BoxGeometry(3, 2.4, 3), wrapMat); box.position.y = 1.2; gift.add(box);
  const rb1 = new THREE.Mesh(new THREE.BoxGeometry(3.03, 2.42, 0.5), ribbonMat); rb1.position.y = 1.2; gift.add(rb1);
  const rb2 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.42, 3.03), ribbonMat); rb2.position.y = 1.2; gift.add(rb2);

  const lid = new THREE.Group(); lid.position.y = 2.4; gift.add(lid);
  const lidBox = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.55, 3.25), wrapMat); lidBox.position.y = 0.275; lid.add(lidBox);
  const lr1 = new THREE.Mesh(new THREE.BoxGeometry(3.28, 0.57, 0.52), ribbonMat); lr1.position.y = 0.275; lid.add(lr1);
  const lr2 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.57, 3.28), ribbonMat); lr2.position.y = 0.275; lid.add(lr2);
  const loopGeo = new THREE.TorusGeometry(0.5, 0.15, 16, 48);
  [-1, 1].forEach((s) => {
    const loop = new THREE.Mesh(loopGeo, ribbonMat);
    loop.position.set(s * 0.5, 0.95, 0); loop.rotation.set(0, s * 0.9, s * -0.5); loop.scale.set(1, 0.8, 1);
    lid.add(loop);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.9), ribbonMat);
    tail.position.set(s * 0.32, 0.6, 0.55); tail.rotation.set(0.5, s * 0.5, 0); lid.add(tail);
  });
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), ribbonMat); knot.position.y = 0.72; knot.scale.set(1, 0.85, 1); lid.add(knot);

  // light beam pouring out
  const beamGeo = new THREE.CylinderGeometry(1.25, 1.45, 14, 48, 1, true); beamGeo.translate(0, 7, 0);
  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uO: { value: 0 }, uT: { value: 0 }, uC: { value: new THREE.Color(theme.gold) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform float uO; uniform float uT; uniform vec3 uC; varying vec2 vUv;
      void main(){ float rays = 0.55 + 0.45 * sin(vUv.x * 50.0 + uT * 2.0) * sin(vUv.x * 23.0 - uT * 1.3);
        float a = pow(1.0 - vUv.y, 2.2) * rays * uO * 0.4; gl_FragColor = vec4(mix(uC, vec3(1.0), 0.4) * 1.8, a); }`,
  });
  const beam = new THREE.Mesh(beamGeo, beamMat); beam.position.y = 2.4; gift.add(beam);
  const glow = glowTexture();
  const burstGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: new THREE.Color(theme.gold).multiplyScalar(2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  burstGlow.position.y = 2.6; gift.add(burstGlow);

  const floor = new THREE.Mesh(new THREE.CircleGeometry(8, 64), new THREE.MeshBasicMaterial({ map: glow, color: new THREE.Color(theme.accent2), transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(3.4, 48), new THREE.MeshBasicMaterial({ map: glow, color: 0x000000, transparent: true, opacity: 0.75, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.01; scene.add(shadow);
  const sparkles = dust(renderer, [theme.gold, '#ffffff', theme.accent], { count: 120, radius: 6, height: 7, sizeK: 55 });
  scene.add(sparkles);

  const fw = new Fireworks(scene, { scale: 0.8 });
  const confetti = new Confetti([theme.accent, theme.accent2, theme.gold, '#ffffff'], { max: 260 });
  confetti.floor = 0; scene.add(confetti.mesh);
  const ray = new THREE.Raycaster();
  let opening = false, tl = null;

  function fit() {
    const aspect = innerWidth / innerHeight;
    camera.aspect = aspect; camera.updateProjectionMatrix();
    const dist = THREE.MathUtils.clamp(6 / (0.73 * aspect), 11, 20);
    camera.position.set(0, target.y + dist * 0.38, dist);
    camera.lookAt(target);
  }

  function open() {
    if (opening) return;
    opening = true;
    audio.audioCtx();
    document.getElementById('gift-hint').textContent = '';
    tl = gsap.timeline();
    tl.to(gift.rotation, { z: 0.07, duration: 0.07, yoyo: true, repeat: 7, ease: 'sine.inOut', onRepeat: () => audio.pop(0.05) })
      .to(gift.rotation, { z: 0, duration: 0.1 })
      .to(gift.scale, { x: 1.06, y: 0.9, z: 1.06, duration: 0.18, ease: 'power2.in' })
      .to(gift.scale, { x: 1, y: 1, z: 1, duration: 0.5, ease: 'elastic.out(1.2,0.4)' })
      .add(() => { audio.boom(0.3); audio.sparkle(); }, '<')
      .to(lid.position, { y: 7.5, x: 2.4, z: -1.5, duration: 1.4, ease: 'power2.out' }, '<')
      .to(lid.rotation, { x: -1.3, z: 0.8, y: 1.2, duration: 1.4, ease: 'power2.out' }, '<')
      .to(beamMat.uniforms.uO, { value: 1, duration: 0.8 }, '<')
      .fromTo(beam.scale, { x: 0.3, y: 0.01, z: 0.3 }, { x: 1, y: 1, z: 1, duration: 1, ease: 'power3.out' }, '<')
      .to(burstGlow.material, { opacity: 0.55, duration: 0.3 }, '<')
      .fromTo(burstGlow.scale, { x: 1, y: 1 }, { x: 5, y: 5, duration: 1.2, ease: 'power2.out' }, '<')
      .to(inner, { intensity: 8, duration: 0.6 }, '<')
      .add(() => {
        for (let k = 0; k < 4; k++) setTimeout(() => fw.burst(new THREE.Vector3(0, 2.8, 0), [theme.gold, theme.accent, '#ffffff', theme.accent2][k], { speed: 4, up: 4, gravity: 3.5, count: 110, life: 2 }), k * 220);
        confetti.burst(new THREE.Vector3(0, 3, 0), 220, { spread: 1.5, up: 11, out: 4 });
      }, '<0.1')
      .to(camera.position, { y: '+=1.2', z: '-=3', duration: 2.4, ease: 'power2.inOut', onUpdate: () => camera.lookAt(target) }, '<')
      .add(() => app.go('letter'), '+=0.6');
  }

  return {
    scene, camera,
    bloom: { strength: 0.7, radius: 0.5, threshold: 0.85 },
    enter() {
      tl?.kill(); opening = false;
      lid.position.set(0, 2.4, 0); lid.rotation.set(0, 0, 0);
      gift.rotation.set(0, 0.6, 0); gift.scale.setScalar(1);
      beamMat.uniforms.uO.value = 0; burstGlow.material.opacity = 0; inner.intensity = 0;
      document.getElementById('gift-hint').textContent = 'tap the gift to open it';
      fit();
    },
    exit() { tl?.kill(); fw.clear(); },
    resize() { if (!opening) fit(); },
    onTap(p) {
      ray.setFromCamera(p.ndc, camera);
      if (ray.intersectObject(gift, true).length) open();
    },
    update(t, dt) {
      if (!opening) { gift.rotation.y += dt * 0.45; gift.position.y = Math.sin(t * 1.6) * 0.08; }
      beamMat.uniforms.uT.value = t;
      sparkles.update(t);
      fw.update(dt); confetti.update(dt, t);
    },
  };
}
