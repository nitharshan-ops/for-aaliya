import * as THREE from 'three';

/* ---------------- procedural textures ---------------- */
const cache = {};
function canvasTex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

export function glowTexture() {
  if (cache.glow) return cache.glow;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.18, 'rgba(255,255,255,0.85)');
  gr.addColorStop(0.45, 'rgba(255,255,255,0.22)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return (cache.glow = canvasTex(c));
}

export function flameTexture() {
  if (cache.flame) return cache.flame;
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const g = c.getContext('2d');
  g.filter = 'blur(2px)';
  const gr = g.createRadialGradient(32, 96, 2, 32, 80, 78);
  gr.addColorStop(0, 'rgba(255,255,245,1)');
  gr.addColorStop(0.3, 'rgba(255,226,130,1)');
  gr.addColorStop(0.62, 'rgba(255,140,40,0.75)');
  gr.addColorStop(1, 'rgba(255,70,0,0)');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(32, 6);
  g.bezierCurveTo(40, 40, 54, 68, 54, 94);
  g.arc(32, 94, 22, 0, Math.PI, false);
  g.bezierCurveTo(10, 68, 24, 40, 32, 6);
  g.fill();
  return (cache.flame = canvasTex(c));
}

export function drawHeartPath(g, x, y, s) {
  g.beginPath();
  g.moveTo(x, y + s * 0.3);
  g.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3);
  g.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.78, x, y + s);
  g.bezierCurveTo(x, y + s * 0.78, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3);
  g.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3);
  g.closePath();
}

export function heartTexture() {
  if (cache.heart) return cache.heart;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.shadowColor = 'rgba(255,255,255,0.9)'; g.shadowBlur = 18;
  g.fillStyle = '#fff';
  drawHeartPath(g, 64, 26, 80);
  g.fill();
  return (cache.heart = canvasTex(c));
}

export function heartShape() {
  const s = new THREE.Shape();
  s.moveTo(5, 5);
  s.bezierCurveTo(5, 5, 4, 0, 0, 0);
  s.bezierCurveTo(-6, 0, -6, 7, -6, 7);
  s.bezierCurveTo(-6, 11, -3, 15.4, 5, 19);
  s.bezierCurveTo(12, 15.4, 16, 11, 16, 7);
  s.bezierCurveTo(16, 7, 16, 0, 10, 0);
  s.bezierCurveTo(7, 0, 5, 5, 5, 5);
  return s;
}

export function heartGeometry(size = 1) {
  const geo = new THREE.ExtrudeGeometry(heartShape(), {
    depth: 3, bevelEnabled: true, bevelThickness: 2.2, bevelSize: 2, bevelSegments: 6, curveSegments: 24,
  });
  geo.center(); geo.rotateZ(Math.PI);
  const k = 0.06 * size; geo.scale(k, k, k);
  geo.computeVertexNormals();
  return geo;
}

/* ---------------- shared soft-point shader ---------------- */
export function pointsMaterial(renderer, { sizeK = 100, alpha = 0.9, twinkle = 0.35 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPR: { value: renderer.getPixelRatio() }, uK: { value: sizeK }, uTw: { value: twinkle }, uAlpha: { value: alpha } },
    vertexShader: /* glsl */`
      uniform float uTime; uniform float uPR; uniform float uK; uniform float uTw;
      attribute vec3 aColor; attribute float aSize; attribute float aPhase;
      varying vec3 vColor; varying float vTw;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        vTw = (1.0 - uTw) + uTw * sin(uTime * 2.1 + aPhase * 7.0);
        gl_PointSize = min(aSize * uPR * (uK / -mv.z) * (0.75 + 0.25 * vTw), 14.0 * uPR);
        vColor = aColor;
      }`,
    fragmentShader: /* glsl */`
      uniform float uAlpha; varying vec3 vColor; varying float vTw;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float a = smoothstep(0.5, 0.0, d); a *= a;
        gl_FragColor = vec4(vColor * (0.8 + 0.5 * vTw), a * uAlpha);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}

/* ---------------- global backdrop: nebula + twinkling stars + shooting stars ---------------- */
export function createBackdrop(theme, isMobile, renderer) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 2000);

  const nebMat = new THREE.ShaderMaterial({
    depthWrite: false, depthTest: false,
    uniforms: {
      uTime: { value: 0 }, uRes: { value: new THREE.Vector2(innerWidth, innerHeight) }, uMouse: { value: new THREE.Vector2() },
      uC1: { value: new THREE.Color(theme.bg) }, uC2: { value: new THREE.Color(theme.bg2) },
      uC3: { value: new THREE.Color(theme.accent) }, uC4: { value: new THREE.Color(theme.accent2) },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }`,
    fragmentShader: /* glsl */`
      precision highp float;
      varying vec2 vUv; uniform float uTime; uniform vec2 uRes; uniform vec2 uMouse;
      uniform vec3 uC1, uC2, uC3, uC4;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }
      float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
      void main(){
        vec2 asp = vec2(uRes.x / uRes.y, 1.0);
        vec2 p = (vUv - 0.5) * asp * 2.2 + uMouse * 0.06;
        float t = uTime * 0.025;
        float n1 = fbm(p * 1.1 + vec2(t, -t * 0.7));
        float n2 = fbm(p * 2.2 - vec2(t * 1.3, t) + n1 * 1.6);
        vec3 col = mix(uC1, uC2, smoothstep(0.0, 1.0, vUv.y * 0.55 + n1 * 0.55));
        col += uC3 * pow(smoothstep(0.45, 0.95, n2), 2.0) * 0.22;
        col += uC4 * pow(smoothstep(0.5, 1.0, n1 * n2 * 1.9), 2.0) * 0.28;
        float vig = smoothstep(1.5, 0.2, length((vUv - 0.5) * asp));
        col *= mix(0.45, 1.0, vig);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const neb = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), nebMat);
  neb.frustumCulled = false; neb.renderOrder = -10;
  scene.add(neb);

  // stars
  const N = isMobile ? 1800 : 3200;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N), ph = new Float32Array(N);
  const tints = [new THREE.Color('#ffffff'), new THREE.Color(theme.accent2), new THREE.Color(theme.gold), new THREE.Color(theme.accent)];
  const v = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    v.randomDirection().multiplyScalar(150 + Math.random() * 250);
    pos.set([v.x, v.y, v.z], i * 3);
    const r = Math.random();
    const c = tints[r < 0.7 ? 0 : r < 0.82 ? 1 : r < 0.93 ? 2 : 3];
    col.set([c.r, c.g, c.b], i * 3);
    size[i] = Math.random() < 0.04 ? 3 + Math.random() * 2 : 0.8 + Math.random() * 1.6;
    ph[i] = Math.random() * 6.28;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  g.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
  const starMat = pointsMaterial(renderer, { sizeK: 260, alpha: 1, twinkle: 0.45 });
  const stars = new THREE.Points(g, starMat);
  scene.add(stars);

  // shooting stars
  const trailGeo = new THREE.PlaneGeometry(36, 0.55); trailGeo.translate(-18, 0, 0);
  const trailMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uO: { value: 0 }, uC: { value: new THREE.Color(theme.gold).lerp(new THREE.Color('#fff'), 0.5) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uO; uniform vec3 uC; varying vec2 vUv;
      void main(){ float a = pow(vUv.x, 2.5) * (1.0 - abs(vUv.y - 0.5) * 2.0); gl_FragColor = vec4(uC * 1.6, a * uO); }`,
  });
  const shooters = [0, 1].map(() => { const m = new THREE.Mesh(trailGeo, trailMat.clone()); m.visible = false; scene.add(m); return { m, life: 0, dur: 1, dir: new THREE.Vector3() }; });
  let nextShoot = 3;

  function spawn(s) {
    s.m.visible = true; s.life = 0; s.dur = 0.9 + Math.random() * 0.6;
    const ang = -0.35 - Math.random() * 0.5 + (Math.random() < 0.5 ? Math.PI : 0) * 0;
    const dirX = Math.random() < 0.5 ? 1 : -1;
    s.dir.set(Math.cos(ang) * dirX, Math.sin(ang), 0);
    s.m.position.set((Math.random() - 0.5) * 220 - s.dir.x * 60, 40 + Math.random() * 70, -230);
    s.m.rotation.z = Math.atan2(s.dir.y, s.dir.x);
  }

  return {
    scene, camera,
    resize(w, h) { camera.aspect = w / h; camera.updateProjectionMatrix(); nebMat.uniforms.uRes.value.set(w, h); },
    update(t, dt, pointer) {
      nebMat.uniforms.uTime.value = t;
      starMat.uniforms.uTime.value = t;
      nebMat.uniforms.uMouse.value.lerp(new THREE.Vector2(pointer.x, pointer.y), 0.03);
      stars.rotation.y = t * 0.004; stars.rotation.x = Math.sin(t * 0.02) * 0.05;
      camera.rotation.y += (-pointer.x * 0.05 - camera.rotation.y) * 0.03;
      camera.rotation.x += (pointer.y * 0.035 - camera.rotation.x) * 0.03;
      nextShoot -= dt;
      if (nextShoot <= 0) { const s = shooters.find(s => !s.m.visible); if (s) spawn(s); nextShoot = 3 + Math.random() * 6; }
      for (const s of shooters) {
        if (!s.m.visible) continue;
        s.life += dt;
        const k = s.life / s.dur;
        s.m.position.addScaledVector(s.dir, dt * 190);
        s.m.material.uniforms.uO.value = Math.sin(Math.min(1, k) * Math.PI);
        if (k >= 1) s.m.visible = false;
      }
    },
  };
}

/* ---------------- confetti (instanced) ---------------- */
export class Confetti {
  constructor(colors, { max = 360, size = 1 } = {}) {
    const geo = new THREE.PlaneGeometry(0.13 * size, 0.24 * size);
    const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false });
    this.mesh = new THREE.InstancedMesh(geo, mat, max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.p = [];
    this.d = new THREE.Object3D();
    const c = new THREE.Color();
    for (let i = 0; i < max; i++) {
      c.set(colors[i % colors.length]).multiplyScalar(0.85 + Math.random() * 0.3);
      this.mesh.setColorAt(i, c);
      this.p.push({ alive: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), rot: new THREE.Euler(), rv: new THREE.Vector3(), life: 0, ph: Math.random() * 6 });
      this.d.scale.setScalar(0); this.d.updateMatrix(); this.mesh.setMatrixAt(i, this.d.matrix);
    }
    this.floor = -10;
  }
  burst(origin, count = 150, { spread = 3, up = 6, out = 4 } = {}) {
    let n = 0;
    for (const p of this.p) {
      if (p.alive) continue;
      p.alive = true; p.life = 0;
      p.pos.set(origin.x + (Math.random() - 0.5) * spread, origin.y + (Math.random() - 0.5) * spread * 0.3, origin.z + (Math.random() - 0.5) * spread);
      const a = Math.random() * Math.PI * 2, r = Math.random() * out;
      p.vel.set(Math.cos(a) * r, up * (0.5 + Math.random() * 0.8), Math.sin(a) * r);
      p.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      p.rv.set((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12);
      if (++n >= count) break;
    }
  }
  update(dt, t) {
    const drag = Math.pow(0.35, dt);
    for (let i = 0; i < this.p.length; i++) {
      const p = this.p[i];
      if (!p.alive) continue;
      p.life += dt;
      p.vel.y -= 5.5 * dt;
      p.vel.multiplyScalar(drag);
      if (p.vel.y < -2.2) p.vel.y = -2.2;
      p.pos.addScaledVector(p.vel, dt);
      p.pos.x += Math.sin(t * 3 + p.ph) * dt * 0.6;
      p.rot.x += p.rv.x * dt; p.rot.y += p.rv.y * dt; p.rot.z += p.rv.z * dt;
      const fade = p.life > 7 ? Math.max(0, 1 - (p.life - 7)) : 1;
      if (p.pos.y < this.floor || fade <= 0) { p.alive = false; this.d.scale.setScalar(0); }
      else { this.d.position.copy(p.pos); this.d.rotation.copy(p.rot); this.d.scale.setScalar(fade); }
      this.d.updateMatrix(); this.mesh.setMatrixAt(i, this.d.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/* ---------------- fireworks: rockets + glowing bursts ---------------- */
export class Fireworks {
  constructor(scene, { scale = 1 } = {}) {
    this.scene = scene; this.bursts = []; this.rockets = []; this.scale = scale;
    this.tex = glowTexture();
  }
  burst(pos, color, { count = 150, speed = 6, size = 0.4, gravity = 2.6, life = 2.2, up = 0 } = {}) {
    const s = this.scale;
    const geo = new THREE.BufferGeometry();
    const p = new Float32Array(count * 3), c = new Float32Array(count * 3), vel = new Float32Array(count * 3);
    const base = new THREE.Color(color), white = new THREE.Color('#ffffff'), tmp = new THREE.Color(), v = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      p.set([pos.x, pos.y, pos.z], i * 3);
      v.randomDirection().multiplyScalar(speed * s * (0.55 + Math.random() * 0.45));
      vel.set([v.x, v.y + up * s, v.z], i * 3);
      tmp.copy(base).lerp(white, Math.random() < 0.2 ? 0.7 : 0).multiplyScalar(1.6);
      c.set([tmp.r, tmp.g, tmp.b], i * 3);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const mat = new THREE.PointsMaterial({
      size: size * s, map: this.tex, vertexColors: true, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false,
    });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false;
    this.scene.add(pts);
    this.bursts.push({ pts, vel, age: 0, life, gravity: gravity * s });
    // flash
    const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, color: base.clone().lerp(white, 0.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    flash.position.copy(pos); flash.scale.setScalar(3 * s);
    this.scene.add(flash);
    this.bursts.push({ flash, age: 0, life: 0.35 });
  }
  launch(from, to, color, opts = {}) {
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    spr.scale.setScalar(0.5 * this.scale);
    spr.position.copy(from);
    this.scene.add(spr);
    this.rockets.push({ spr, from: from.clone(), to: to.clone(), t: 0, dur: opts.dur || 0.9 + Math.random() * 0.3, color, opts });
  }
  update(dt) {
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.t += dt / r.dur;
      const k = 1 - Math.pow(1 - Math.min(1, r.t), 2.2);
      r.spr.position.lerpVectors(r.from, r.to, k);
      r.spr.position.x += Math.sin(r.t * 30) * 0.03 * this.scale;
      r.spr.material.opacity = 0.6 + Math.random() * 0.4;
      if (r.t >= 1) {
        this.scene.remove(r.spr); r.spr.material.dispose();
        this.burst(r.to, r.color, r.opts);
        r.opts.onBurst?.();
        this.rockets.splice(i, 1);
      }
    }
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.age += dt;
      const k = b.age / b.life;
      if (b.flash) {
        b.flash.material.opacity = 1 - k;
        b.flash.scale.multiplyScalar(1 + dt * 2);
        if (k >= 1) { this.scene.remove(b.flash); b.flash.material.dispose(); this.bursts.splice(i, 1); }
        continue;
      }
      const arr = b.pts.geometry.attributes.position.array, vel = b.vel;
      const drag = Math.pow(0.28, dt);
      for (let j = 0; j < vel.length; j += 3) {
        vel[j] *= drag; vel[j + 1] = vel[j + 1] * drag - b.gravity * dt; vel[j + 2] *= drag;
        arr[j] += vel[j] * dt; arr[j + 1] += vel[j + 1] * dt; arr[j + 2] += vel[j + 2] * dt;
      }
      b.pts.geometry.attributes.position.needsUpdate = true;
      b.pts.material.opacity = Math.max(0, 1 - k * k) * (k > 0.6 ? 0.7 + Math.random() * 0.3 : 1);
      if (k >= 1) { this.scene.remove(b.pts); b.pts.geometry.dispose(); b.pts.material.dispose(); this.bursts.splice(i, 1); }
    }
  }
  clear() {
    for (const r of this.rockets) this.scene.remove(r.spr);
    for (const b of this.bursts) this.scene.remove(b.pts || b.flash);
    this.rockets = []; this.bursts = [];
  }
}

/* ---------------- drifting golden dust ---------------- */
export function dust(renderer, colors, { count = 160, radius = 8, height = 8, y = 0, sizeK = 60 } = {}) {
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3), size = new Float32Array(count), ph = new Float32Array(count);
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * radius;
    pos.set([Math.cos(a) * r, y + Math.random() * height, Math.sin(a) * r], i * 3);
    c.set(colors[i % colors.length]); col.set([c.r, c.g, c.b], i * 3);
    size[i] = 0.6 + Math.random() * 1.6; ph[i] = Math.random() * 6.28;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  g.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
  const m = pointsMaterial(renderer, { sizeK, alpha: 0.9, twinkle: 0.6 });
  const pts = new THREE.Points(g, m);
  pts.update = (t) => { m.uniforms.uTime.value = t; pts.rotation.y = t * 0.05; pts.position.y = Math.sin(t * 0.5) * 0.2; };
  return pts;
}

export function visibleSize(camera, dist) {
  const h = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  return { w: h * camera.aspect, h };
}
