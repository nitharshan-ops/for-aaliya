// DOM-side chapters: countdown, envelope, reasons cards, letter, menu, sound.
export function initUI(app, CHAPTERS) {
  const { content: C, gsap, audio } = app;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  /* ---- fill text from content.js ---- */
  $$('[data-name]').forEach((e) => { e.textContent = C.name; });
  $$('[data-initial]').forEach((e) => { e.textContent = C.name[0]; });
  $$('[data-c]').forEach((e) => {
    const v = e.dataset.c.split('.').reduce((o, k) => o?.[k], C);
    if (v != null) e.textContent = v;
  });
  $$('[data-next]').forEach((b) => b.addEventListener('click', () => { audio.audioCtx(); audio.chime(988, 1, 0.07); app.go(b.dataset.next); }));

  /* ---- letter-by-letter reveal ---- */
  function reveal(el, delay = 0) {
    if (!el) return;
    if (!el.dataset.split || el.dataset.split !== el.textContent) {
      const text = el.textContent;
      el.innerHTML = text.split(' ').map((w) => `<span class="w">${[...w].map((ch) => `<span class="ch">${esc(ch)}</span>`).join('')}</span>`).join(' ');
      el.dataset.split = el.textContent;
      el.classList.add('reveal');
    }
    gsap.fromTo(el.querySelectorAll('.ch'), { opacity: 0, y: 24, rotateX: -80, filter: 'blur(8px)' },
      { opacity: 1, y: 0, rotateX: 0, filter: 'blur(0px)', stagger: 0.035, duration: 1, ease: 'power3.out', delay });
  }

  /* ---- sound + menu ---- */
  const sb = $('#btn-sound');
  sb.onclick = () => { audio.audioCtx(); audio.setMuted(!audio.isMuted()); sb.classList.toggle('off', audio.isMuted()); };
  const drawer = $('#drawer'), menu = $('#btn-menu');
  const list = $('#drawer-list');
  Object.entries(CHAPTERS).forEach(([id, ch]) => {
    if (!ch.title) return;
    const li = document.createElement('li');
    li.innerHTML = `<button data-go="${id}">${esc(ch.title)}</button>`;
    list.appendChild(li);
  });
  list.addEventListener('click', (e) => {
    const id = e.target.closest('[data-go]')?.dataset.go;
    if (!id) return;
    drawer.classList.remove('open');
    app.go(id);
  });
  menu.onclick = (e) => { e.stopPropagation(); drawer.classList.toggle('open'); };
  document.addEventListener('pointerdown', (e) => { if (!drawer.contains(e.target) && e.target !== menu) drawer.classList.remove('open'); });

  /* ---- countdown ---- */
  const unlock = new Date(C.unlockDate).getTime();
  let cdTimer = null;
  const pad = (n) => String(n).padStart(2, '0');
  function tick() {
    const diff = Math.max(0, unlock - Date.now());
    const v = { d: Math.floor(diff / 864e5), h: Math.floor(diff / 36e5) % 24, m: Math.floor(diff / 6e4) % 60, s: Math.floor(diff / 1e3) % 60 };
    for (const k in v) {
      const el = $(`[data-cd="${k}"]`), txt = pad(v[k]);
      if (el.textContent !== txt) { el.textContent = txt; gsap.fromTo(el, { y: -10, opacity: 0.2 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out' }); }
    }
    if (diff <= 0) {
      clearInterval(cdTimer);
      const b = $('#lock-open');
      if (b.hidden) { b.hidden = false; gsap.from(b, { opacity: 0, scale: 0.8, duration: 0.8, ease: 'back.out(2)' }); audio.sparkle(); }
    }
  }
  $('#lock-open').onclick = () => { audio.audioCtx(); app.go('invite'); };

  /* ---- envelope ---- */
  let opened = false;
  const envCard = $('.env-card'), flap = $('.env-flap');
  function resetEnvelope() {
    opened = false;
    gsap.set('.seal', { clearProps: 'all' });
    gsap.set(flap, { rotateX: 0, zIndex: 4 });
    gsap.set(envCard, { yPercent: 0, scale: 1, zIndex: 2, rotateX: 0, rotateY: 0 });
    gsap.set('.env-back, .env-front', { y: 0, opacity: 1 });
    gsap.set('#invite-rsvp', { autoAlpha: 0, y: 20 });
    gsap.set('#invite-hint', { autoAlpha: 1 });
    gsap.fromTo('.envelope', { y: 60, opacity: 0, rotateX: 25 }, { y: 0, opacity: 1, rotateX: 0, duration: 1.4, ease: 'power3.out', delay: 0.3 });
  }
  function openEnvelope() {
    if (opened) return;
    opened = true;
    audio.audioCtx(); audio.startMusic(C.music);
    audio.chime(784, 1.6, 0.1); setTimeout(() => audio.chime(1175, 1.6, 0.07), 160);
    gsap.timeline()
      .to('#invite-hint', { autoAlpha: 0, duration: 0.3 })
      .to('.seal', { scale: 1.25, duration: 0.15 }, '<')
      .to('.seal', { scale: 0, rotate: 120, opacity: 0, duration: 0.35, ease: 'back.in(2)' })
      .to(flap, { rotateX: 180, duration: 0.75, ease: 'power2.inOut' })
      .set(flap, { zIndex: 1 }, '-=0.38')
      .to(envCard, { yPercent: -62, duration: 0.9, ease: 'power3.out' }, '-=0.1')
      .set(envCard, { zIndex: 6 })
      .to('.env-back, .env-front, .env-flap', { y: '70vh', opacity: 0, duration: 0.9, ease: 'power2.in' }, '+=0.1')
      .to(envCard, { yPercent: -8, scale: 1.18, duration: 1, ease: 'power3.inOut' }, '<')
      .add(() => audio.sparkle())
      .to('#invite-rsvp', { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out' }, '+=0.4');
  }
  $('#envelope').addEventListener('click', openEnvelope);
  window.addEventListener('pointermove', () => {
    if (!opened || app.current() !== 'invite') return;
    gsap.to(envCard, { rotateY: app.pointer.x * 12, rotateX: app.pointer.y * 10, duration: 0.8, ease: 'power2.out' });
  });

  /* ---- reasons: flip + swipe card stack ---- */
  const stack = $('#card-stack');
  let idx = 0, drag = null;
  function buildStack() {
    stack.innerHTML = ''; idx = 0;
    C.reasons.forEach((r, i) => {
      const el = document.createElement('div');
      el.className = 'rcard';
      el.innerHTML = `<div class="rcard-inner">
        <div class="face front"><span class="num">${String(i + 1).padStart(2, '0')}</span><span class="big-heart">♡</span><span class="tap">tap to reveal</span></div>
        <div class="face back"><p>${esc(r)}</p><span class="num">${i + 1} / ${C.reasons.length}</span></div></div>`;
      stack.appendChild(el);
    });
    $('#rs-next').hidden = true; $('#rs-again').hidden = true; $('#rs-hint').hidden = false;
    layoutStack(true);
  }
  function layoutStack(first) {
    [...stack.children].forEach((el, i) => {
      const k = i - idx;
      if (k < 0) return;
      el.style.zIndex = 100 - k;
      gsap.to(el, { y: k * 14, scale: 1 - k * 0.05, rotate: k === 0 ? 0 : (k % 2 ? 2.5 : -2.5) * Math.min(k, 2), opacity: k > 3 ? 0 : 1, duration: first ? 0 : 0.6, ease: 'power3.out' });
    });
    if (first) gsap.from(stack.children, { y: 200, opacity: 0, rotate: () => (Math.random() - 0.5) * 30, stagger: { each: 0.06, from: 'end' }, duration: 1, ease: 'power3.out', delay: 0.4 });
  }
  function throwCard(dir) {
    const el = stack.children[idx];
    if (!el) return;
    audio.whoosh(0.1);
    gsap.to(el, { x: dir * innerWidth, rotate: dir * 35, opacity: 0, duration: 0.6, ease: 'power2.in' });
    idx++;
    layoutStack(false);
    if (idx >= stack.children.length) {
      $('#rs-hint').hidden = true;
      const n = $('#rs-next'), a = $('#rs-again');
      n.hidden = false; a.hidden = false;
      gsap.from([a, n], { opacity: 0, y: 20, stagger: 0.1, duration: 0.8 });
      audio.sparkle();
    }
  }
  stack.addEventListener('pointerdown', (e) => {
    const el = stack.children[idx];
    if (!el || !el.contains(e.target)) return;
    drag = { el, x0: e.clientX, dx: 0 };
    el.setPointerCapture(e.pointerId);
  });
  stack.addEventListener('pointermove', (e) => {
    if (!drag) return;
    drag.dx = e.clientX - drag.x0;
    gsap.set(drag.el, { x: drag.dx, rotate: drag.dx * 0.06 });
  });
  const endDrag = () => {
    if (!drag) return;
    const { el, dx } = drag; drag = null;
    if (Math.abs(dx) > 80) throwCard(Math.sign(dx));
    else {
      gsap.to(el, { x: 0, rotate: 0, duration: 0.5, ease: 'back.out(2)' });
      if (Math.abs(dx) < 8) { el.classList.toggle('flipped'); audio.chime(el.classList.contains('flipped') ? 1046 : 784, 1, 0.07); }
    }
  };
  stack.addEventListener('pointerup', endDrag);
  stack.addEventListener('pointercancel', endDrag);
  $('#rs-again').onclick = () => buildStack();

  /* ---- letter typewriter ---- */
  let typeRaf = 0, typeDone = false, finishTyping = null;
  function typeLetter() {
    const body = $('#letter-body'), scroll = $('#letter-scroll'), end = $('#letter-end');
    body.innerHTML = ''; typeDone = false;
    gsap.set(end, { opacity: 0, y: 10 });
    $('#letter-next').hidden = true; $('#letter-hint').hidden = false;
    gsap.fromTo('#letter', { y: 80, opacity: 0, rotateX: 20 }, { y: 0, opacity: 1, rotateX: 0, duration: 1.2, ease: 'power3.out' });
    const paras = C.letter.body.map((txt) => { const p = document.createElement('p'); body.appendChild(p); return { p, txt }; });
    const caret = document.createElement('span'); caret.className = 'caret';
    let pi = 0, ci = 0, last = 0, wait = 1.2;
    const finish = () => {
      if (typeDone) return;
      typeDone = true; cancelAnimationFrame(typeRaf);
      paras.forEach(({ p, txt }) => { p.textContent = txt; });
      caret.remove();
      gsap.to(end, { opacity: 1, y: 0, duration: 1, ease: 'power2.out' });
      $('#letter-hint').hidden = true;
      setTimeout(() => {
        scroll.scrollTo({ top: scroll.scrollHeight, behavior: 'smooth' });
        const b = $('#letter-next'); b.hidden = false; gsap.from(b, { opacity: 0, y: 20, duration: 0.8 });
      }, 700);
    };
    finishTyping = finish;
    const step = (now) => {
      const dt = last ? (now - last) / 1000 : 0; last = now;
      wait -= dt;
      while (wait <= 0 && pi < paras.length) {
        const { p, txt } = paras[pi];
        ci++;
        p.textContent = txt.slice(0, ci); p.appendChild(caret);
        const ch = txt[ci - 1];
        wait += ch === '.' || ch === ',' || ch === '!' || ch === '?' ? 0.28 : 0.032;
        if (ci >= txt.length) { pi++; ci = 0; wait += 0.6; }
        if (scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight > 4) scroll.scrollTop = scroll.scrollHeight;
      }
      if (pi >= paras.length) return finish();
      typeRaf = requestAnimationFrame(step);
    };
    typeRaf = requestAnimationFrame(step);
  }
  $('#letter').addEventListener('click', () => finishTyping?.());

  /* ---- chapter enter / exit ---- */
  function enter(id) {
    const sec = document.getElementById('ch-' + id);
    menu.hidden = id === 'lock' || (id === 'invite' && !localStorage.getItem('aal_seen'));
    if (id !== 'lock' && id !== 'invite') localStorage.setItem('aal_seen', '1');
    $$('#drawer-list button').forEach((b) => b.classList.toggle('current', b.dataset.go === id));
    sec.querySelectorAll('.ch-head .display, .reveal').forEach((el, i) => reveal(el, 0.5 + i * 0.2));
    sec.querySelectorAll('.ch-head .kicker, .ch-head .sub, .ch-foot .hint, .fade-in').forEach((el, i) => gsap.fromTo(el, { opacity: 0, y: 12 }, { opacity: el.classList.contains('hint') ? 0.6 : 1, y: 0, duration: 1, delay: 0.8 + i * 0.12 }));
    if (id === 'lock') { tick(); cdTimer = setInterval(tick, 1000); }
    if (id === 'invite') resetEnvelope();
    if (id === 'reasons') buildStack();
    if (id === 'letter') typeLetter();
    if (id === 'finale') gsap.fromTo('.finale-text .name', { opacity: 0, scale: 0.85, filter: 'blur(10px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 1.8, delay: 1.6, ease: 'power3.out' });
  }
  function exit(id) {
    if (id === 'lock') clearInterval(cdTimer);
    if (id === 'letter') { cancelAnimationFrame(typeRaf); typeDone = true; }
    if (id === 'invite') gsap.set(envCard, { rotateX: 0, rotateY: 0 });
  }

  return { enter, exit, reveal };
}
