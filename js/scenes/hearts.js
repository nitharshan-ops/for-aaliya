import * as THREE from 'three';
import { heartGeometry } from '../fx.js';

// Iridescent glass-like 3D hearts drifting upward. Backdrop for the reasons + letter chapters.
export function createHearts(app) {
  const { theme, isMobile } = app;
  const scene = new THREE.Scene();
  scene.environment = app.envMap;
  scene.environmentIntensity = 0.9;
  const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 200);
  camera.position.set(0, 0, 22);

  scene.add(new THREE.HemisphereLight(0xffffff, new THREE.Color(theme.bg2), 0.6));
  const l1 = new THREE.DirectionalLight(new THREE.Color(theme.accent), 2.2); l1.position.set(6, 6, 8); scene.add(l1);
  const l2 = new THREE.DirectionalLight(new THREE.Color(theme.accent2), 2); l2.position.set(-8, -3, 4); scene.add(l2);

  const COUNT = isMobile ? 26 : 40;
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.16, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.08,
    iridescence: 0.9, iridescenceIOR: 1.6, iridescenceThicknessRange: [200, 700], sheen: 0.4, sheenColor: new THREE.Color(theme.accent2),
  });
  const mesh = new THREE.InstancedMesh(heartGeometry(1), mat, COUNT);
  const palette = [theme.accent, theme.accent2, theme.gold, '#ffd1e3'].map((c) => new THREE.Color(c));
  const items = [];
  const d = new THREE.Object3D();
  for (let i = 0; i < COUNT; i++) {
    mesh.setColorAt(i, palette[i % palette.length]);
    items.push({
      x: 0, y: 0, z: -14 + Math.random() * 16, s: 0.5 + Math.random() * 1.1,
      sp: 0.4 + Math.random() * 0.9, rx: Math.random() * 6, ry: Math.random() * 6,
      vrx: (Math.random() - 0.5) * 0.6, vry: (Math.random() - 0.5) * 1.2, ph: Math.random() * 6,
    });
  }
  scene.add(mesh);
  let span = { w: 20, h: 18 };
  function layout(first) {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    span = app.visible(camera, 30);
    for (const it of items) {
      it.x = (Math.random() - 0.5) * span.w * 1.1;
      if (first) it.y = (Math.random() - 0.5) * span.h * 1.2;
    }
  }
  layout(true);
  const dim = { k: 1 };

  return {
    scene, camera,
    bloom: { strength: 0.45, radius: 0.5, threshold: 0.85 },
    enter(id) { this.chapter(id); },
    chapter(id) { app.gsap.to(dim, { k: id === 'letter' ? 0.55 : 1, duration: 1.2 }); },
    resize() { layout(false); },
    update(t, dt) {
      for (let i = 0; i < COUNT; i++) {
        const it = items[i];
        it.y += it.sp * dt * dim.k;
        if (it.y > span.h * 0.65) { it.y = -span.h * 0.65; it.x = (Math.random() - 0.5) * span.w * 1.1; }
        it.rx += it.vrx * dt; it.ry += it.vry * dt;
        d.position.set(it.x + Math.sin(t * 0.5 + it.ph) * 0.6 + app.pointer.x * (it.z + 14) * 0.08, it.y, it.z);
        d.rotation.set(Math.sin(it.rx) * 0.5, it.ry, Math.sin(t + it.ph) * 0.2);
        d.scale.setScalar(it.s * (1 + Math.pow(Math.max(0, Math.sin(t * 2.4 + it.ph)), 12) * 0.08));
        d.updateMatrix(); mesh.setMatrixAt(i, d.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      scene.environmentIntensity = 0.9 * dim.k;
    },
  };
}
