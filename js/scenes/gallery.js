import * as THREE from 'three';
import { heartTexture, drawHeartPath } from '../fx.js';

// Polaroids arranged on a slowly turning 3D spiral. Swipe to browse, tap to open.
export function createGallery(app) {
  const { theme, content: C, renderer, audio, gsap } = app;
  const $ = (id) => document.getElementById(id);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 200);
  const helix = new THREE.Group(); scene.add(helix);

  const photos = C.photos?.length ? C.photos : [{ src: null, caption: '' }];
  const n = photos.length, STEP = 0.72, YSTEP = 1.7, R = 5.2;
  const PW = 2.3, PH = PW * (620 / 512);
  const W = 512, H = 620;
  const grads = [[theme.accent, theme.accent2], [theme.accent2, theme.bg2], [theme.gold, theme.accent], [theme.accent, theme.bg2]];

  function drawPolaroid(g, img, caption, i) {
    g.fillStyle = '#fbf7f1'; g.fillRect(0, 0, W, H);
    const x = 26, y = 26, s = W - 52;
    if (img) {
      const ar = img.width / img.height;
      let sw = img.width, sh = img.height, sx = 0, sy = 0;
      if (ar > 1) { sw = img.height; sx = (img.width - sw) / 2; } else { sh = img.width; sy = (img.height - sh) / 2; }
      g.drawImage(img, sx, sy, sw, sh, x, y, s, s);
      // Wide photos (group shots) aren't cropped: show the whole picture over a soft blurred copy of itself.
      if (ar > 1.15) {
        g.save();
        g.beginPath(); g.rect(x, y, s, s); g.clip();
        g.filter = 'blur(18px) brightness(0.75)';
        g.drawImage(img, sx, sy, sw, sh, x - 20, y - 20, s + 40, s + 40);
        g.filter = 'none';
        const dh = s / ar;
        g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 16;
        g.drawImage(img, x, y + (s - dh) / 2, s, dh);
        g.restore();
      }
    } else {
      const [a, b] = grads[i % grads.length];
      const gr = g.createLinearGradient(x, y, x + s, y + s);
      gr.addColorStop(0, a); gr.addColorStop(1, b);
      g.fillStyle = gr; g.fillRect(x, y, s, s);
      g.fillStyle = 'rgba(255,255,255,0.35)'; drawHeartPath(g, W / 2, y + s * 0.3, s * 0.38); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = "600 22px 'Quicksand', sans-serif"; g.textAlign = 'center';
      g.fillText(`PHOTO ${i + 1}`, W / 2, y + s * 0.82);
    }
    // soft inner shadow on the print
    const sh = g.createLinearGradient(0, y, 0, y + 30); sh.addColorStop(0, 'rgba(0,0,0,0.12)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sh; g.fillRect(x, y, s, 30);
    g.fillStyle = '#3b2440'; g.textAlign = 'center';
    let fs = 46;
    do { g.font = `600 ${fs}px 'Caveat', cursive`; fs -= 2; } while (fs > 26 && g.measureText(caption || '').width > W - 48);
    g.fillText(caption || '', W / 2, H - 42, W - 40);
  }

  const backMat = new THREE.MeshBasicMaterial({ color: '#8d7f9c', toneMapped: false });
  const geo = new THREE.PlaneGeometry(PW, PH);
  const cards = photos.map((p, i) => {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    drawPolaroid(g, null, p.caption, i);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    if (p.src) {
      const im = new Image();
      im.onload = () => { drawPolaroid(g, im, p.caption, i); tex.needsUpdate = true; };
      im.src = p.src;
    }
    const holder = new THREE.Group();
    const a = i * STEP;
    holder.position.set(Math.sin(a) * R, -i * YSTEP, Math.cos(a) * R);
    holder.rotation.y = a;
    const front = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    front.rotation.z = (Math.random() - 0.5) * 0.12;
    front.userData.i = i;
    const back = new THREE.Mesh(geo, backMat); back.rotation.y = Math.PI; back.position.z = -0.01;
    back.rotation.z = -front.rotation.z;
    holder.add(front, back);
    helix.add(holder);
    return { holder, front, canvas: c };
  });

  // floating hearts
  const htex = heartTexture();
  const hearts = [];
  for (let i = 0; i < 46; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: htex, color: new THREE.Color(i % 3 ? theme.accent : theme.accent2).multiplyScalar(1.3), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    const a = Math.random() * 6.28, r = 3 + Math.random() * 10;
    s.position.set(Math.cos(a) * r, (Math.random() - 0.5) * 16, Math.sin(a) * r - 3);
    s.scale.setScalar(0.25 + Math.random() * 0.45);
    s.userData = { sp: 0.3 + Math.random() * 0.6, ph: Math.random() * 6 };
    scene.add(s); hearts.push(s);
  }

  const st = { theta: 0, vel: 0, dragging: false, lastX: 0, snap: 0, idle: 0 };
  const ray = new THREE.Raycaster();
  const clampIdx = (k) => Math.max(0, Math.min(n - 1, k));
  function fit() {
    const aspect = innerWidth / innerHeight;
    camera.aspect = aspect; camera.updateProjectionMatrix();
    const d = THREE.MathUtils.clamp(3.4 / (0.828 * aspect), 9.5, 12);
    camera.position.set(0, 0.25, R + d);
    camera.lookAt(0, -0.1, R);
  }

  function openLightbox(i) {
    const lb = $('lightbox');
    $('lb-img').src = cards[i].canvas.toDataURL('image/jpeg', 0.92);
    lb.hidden = false;
    gsap.fromTo(lb, { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 0.6, ease: 'back.out(1.6)' });
    audio.chime(784, 1.2, 0.08);
  }
  $('lb-close').onclick = () => { const lb = $('lightbox'); gsap.to(lb, { opacity: 0, duration: 0.3, onComplete: () => { lb.hidden = true; } }); };

  return {
    scene, camera,
    bloom: { strength: 0.6, radius: 0.5, threshold: 0.95 },
    enter() {
      fit();
      Object.assign(st, { theta: 0.9, vel: 0, dragging: false, snap: 0, idle: 0 });
      $('lightbox').hidden = true;
    },
    resize() { fit(); },
    onDown(p, e) { st.dragging = true; st.lastX = e.clientX; st.vel = 0; st.idle = 0; },
    onMove(p, e) {
      if (!st.dragging) return;
      const dx = e.clientX - st.lastX; st.lastX = e.clientX;
      const d = dx * 0.004;
      st.theta += d; st.vel = d;
    },
    onUp() {
      if (!st.dragging) return;
      st.dragging = false;
      const prev = st.snap;
      st.snap = clampIdx(Math.round(-(st.theta + st.vel * 6) / STEP));
      if (st.snap !== prev) audio.pop(0.06);
    },
    onTap(p) {
      ray.setFromCamera(p.ndc, camera);
      const hit = ray.intersectObjects(cards.map((c) => c.front))[0];
      if (!hit) return;
      const i = hit.object.userData.i;
      if (i === st.snap) openLightbox(i);
      else { st.snap = i; audio.pop(0.06); }
    },
    update(t, dt) {
      if (!st.dragging) {
        st.idle += dt;
        if (st.idle > 4.5) { st.idle = 0; st.snap = (st.snap + 1) % n; }
        st.theta += (-st.snap * STEP - st.theta) * Math.min(1, dt * 4);
      }
      helix.rotation.y = st.theta;
      helix.position.y = (-st.theta * YSTEP) / STEP + Math.sin(t * 0.8) * 0.06;
      cards.forEach((c, i) => {
        const focus = Math.max(0, 1 - Math.abs(i * STEP + st.theta) / STEP);
        c.holder.scale.setScalar(1 + focus * 0.12);
        c.holder.position.x = Math.sin(i * STEP) * (R + focus * 0.4);
        c.holder.position.z = Math.cos(i * STEP) * (R + focus * 0.4);
      });
      for (const h of hearts) {
        h.position.y += dt * h.userData.sp;
        h.position.x += Math.sin(t + h.userData.ph) * dt * 0.2;
        h.material.rotation = Math.sin(t * 0.8 + h.userData.ph) * 0.4;
        if (h.position.y > 9) h.position.y = -9;
      }
    },
  };
}
