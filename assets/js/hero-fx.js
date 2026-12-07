/* Hero background: floating tires, wrenches, gears and nuts + connected spark particles.
   Plain canvas (no library). Pauses off-screen / hidden tab, mouse-reactive, reduced-motion safe. */
(function () {
  const hero = document.querySelector('.hero'), cv = document.getElementById('hero-fx');
  if (!hero || !cv) return;
  const ctx = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover)').matches;
  const TAU = Math.PI * 2, RED = '#ED1C24';
  let W = 0, H = 0, dpr = 1, items = [], dots = [], raf = 0, last = 0, onScreen = true;
  const mouse = { x: -9999, y: -9999 };

  /* vector shapes, drawn around (0,0) with size s */
  const SHAPES = {
    tire(c, s) {
      [1, .62, .2].forEach(r => { c.beginPath(); c.arc(0, 0, s * r, 0, TAU); c.stroke(); });
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5; c.beginPath(); c.moveTo(Math.cos(a) * s * .2, Math.sin(a) * s * .2); c.lineTo(Math.cos(a) * s * .62, Math.sin(a) * s * .62); c.stroke(); }
    },
    gear(c, s) {
      const t = 8, w = Math.PI / t * .5; c.beginPath();
      for (let i = 0; i < t; i++) {
        const a = i * TAU / t;
        [[a - w, .72], [a - w * .6, 1], [a + w * .6, 1], [a + w, .72]].forEach(([b, r], k) => { const x = Math.cos(b) * s * r, y = Math.sin(b) * s * r; (i || k) ? c.lineTo(x, y) : c.moveTo(x, y); });
      }
      c.closePath(); c.stroke(); c.beginPath(); c.arc(0, 0, s * .3, 0, TAU); c.stroke();
    },
    nut(c, s) {
      c.beginPath();
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6; i ? c.lineTo(Math.cos(a) * s, Math.sin(a) * s) : c.moveTo(Math.cos(a) * s, Math.sin(a) * s); }
      c.closePath(); c.stroke(); c.beginPath(); c.arc(0, 0, s * .45, 0, TAU); c.stroke();
    },
    wrench(c, s) {
      const h = s * .13, R = s * .4, cx = s * .6, g = .55, t0 = Math.asin(h / R), o = s * .17;
      c.beginPath();
      c.moveTo(-s + h, -h);
      c.lineTo(cx + Math.cos(Math.PI + t0) * R, -h);
      c.arc(cx, 0, R, Math.PI + t0, TAU - g);
      c.lineTo(cx + R * .2, -o); c.lineTo(cx + R * .2, o);
      c.lineTo(cx + Math.cos(g) * R, Math.sin(g) * R);
      c.arc(cx, 0, R, g, Math.PI - t0);
      c.lineTo(-s + h, h);
      c.arc(-s + h, 0, h, Math.PI / 2, Math.PI * 1.5);
      c.closePath(); c.stroke();
      c.beginPath(); c.arc(-s + h, 0, h * .4, 0, TAU); c.stroke();
    }
  };
  const TYPES = ['tire', 'wrench', 'gear', 'nut', 'wrench', 'tire'];
  const rnd = (a, b) => a + Math.random() * (b - a);

  function build() {
    const n = W < 640 ? 9 : W < 1100 ? 14 : 20, d = W < 640 ? 28 : W < 1100 ? 45 : 65;
    items = Array.from({ length: n }, (_, i) => ({
      type: TYPES[i % TYPES.length], s: rnd(16, 40), x: rnd(0, W), y: rnd(0, H),
      vx: rnd(-.12, .12), vy: rnd(-.2, -.04), a: rnd(0, TAU), va: rnd(-.0006, .0006),
      alpha: rnd(.12, .3), color: Math.random() < .18 ? RED : (Math.random() < .5 ? '#A7A7A7' : '#ffffff')
    }));
    dots = Array.from({ length: d }, () => ({ x: rnd(0, W), y: rnd(0, H), vx: rnd(-.25, .25), vy: rnd(-.25, .25), r: rnd(1, 2.2), red: Math.random() < .3 }));
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = hero.clientWidth; H = hero.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build(); frame(0, true);
  }

  function frame(t, still) {
    const dt = still ? 0 : Math.min(t - last, 50); last = t;
    ctx.clearRect(0, 0, W, H);

    /* particles + connecting lines */
    for (const p of dots) {
      p.x += p.vx * dt / 16; p.y += p.vy * dt / 16;
      if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1;
    }
    ctx.lineWidth = 1;
    for (let i = 0; i < dots.length; i++) {
      const a = dots[i];
      for (let j = i + 1; j < dots.length; j++) {
        const b = dots[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 110) { ctx.strokeStyle = `rgba(167,167,167,${(1 - d / 110) * .22})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      const dm = Math.hypot(a.x - mouse.x, a.y - mouse.y);
      if (dm < 160) { ctx.strokeStyle = `rgba(237,28,36,${(1 - dm / 160) * .6})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke(); }
      ctx.fillStyle = a.red ? 'rgba(237,28,36,.8)' : 'rgba(255,255,255,.45)';
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, TAU); ctx.fill();
    }

    /* tools */
    ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const it of items) {
      it.x += it.vx * dt / 16; it.y += it.vy * dt / 16; it.a += it.va * dt;
      const dx = it.x - mouse.x, dy = it.y - mouse.y, d = Math.hypot(dx, dy);
      if (d < 150 && d > 0) { const f = (1 - d / 150) * 1.2; it.x += dx / d * f; it.y += dy / d * f; }
      const m = it.s * 1.6;
      if (it.x < -m) it.x = W + m; else if (it.x > W + m) it.x = -m;
      if (it.y < -m) it.y = H + m; else if (it.y > H + m) it.y = -m;
      ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(it.a);
      ctx.globalAlpha = it.alpha; ctx.strokeStyle = it.color;
      SHAPES[it.type](ctx, it.s); ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  const loop = t => { raf = 0; if (!onScreen || document.hidden) return; frame(t); raf = requestAnimationFrame(loop); };
  const start = () => { if (!raf && onScreen && !document.hidden && !reduce) { last = performance.now(); raf = requestAnimationFrame(loop); } };

  if (fine) {
    hero.addEventListener('mousemove', e => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    hero.addEventListener('mouseleave', () => { mouse.x = mouse.y = -9999; });
  }
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { onScreen = es[0].isIntersecting; start(); }).observe(hero);
  document.addEventListener('visibilitychange', start);
  let rt, lw = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (hero.clientWidth !== lw) { lw = hero.clientWidth; resize(); start(); } }, 200); });
  lw = hero.clientWidth; resize(); start();
})();