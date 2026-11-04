// OXIO NOVA TRADE · блоки после сцены товаров: меню, схемы моделей, путь сделки, карта, документы, форма.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const root = document.documentElement;

  // ---------- меню на телефоне ----------
  const burger = $('.burger'), menu = $('#menu');
  const setMenu = (open) => {
    root.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (window.__lenis) open ? window.__lenis.stop() : window.__lenis.start();
  };
  if (burger && menu) {
    burger.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
    addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  }

  // на телефоне навести на контейнер нельзя
  const hint = $('.hint__txt');
  if (hint && !fine) hint.textContent = 'Scroll to see the range';

  // ---------- схемы двух моделей ----------
  $$('.diagram').forEach((d, n) => {
    const svg = $('.dsvg', d), kind = d.dataset.diagram;
    const draw = () => {
      const r = d.getBoundingClientRect();
      if (!r.width) return;
      const box = (el) => { const b = el.getBoundingClientRect(); return { l: b.left - r.left, r: b.right - r.left, t: b.top - r.top, b: b.bottom - r.top, cx: b.left - r.left + b.width / 2, cy: b.top - r.top + b.height / 2 }; };
      const a = box($('.dnode--a', d)), o = box($('.dnode--o', d)), b = box($('.dnode--b', d));
      svg.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
      svg.innerHTML = '';
      const id = `dp${n}`;
      const path = (dd, cls, pid) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', dd); p.setAttribute('class', cls); if (pid) p.id = pid; svg.appendChild(p); };
      const mover = (begin) => {
        const rc = document.createElementNS(NS, 'rect');
        [['width', 18], ['height', 10], ['rx', 2], ['x', -9], ['y', -5]].forEach(([k, v]) => rc.setAttribute(k, v));
        if (!reduce) {
          const am = document.createElementNS(NS, 'animateMotion');
          [['dur', '3.4s'], ['begin', begin], ['repeatCount', 'indefinite'], ['rotate', 'auto']].forEach(([k, v]) => am.setAttribute(k, v));
          const mp = document.createElementNS(NS, 'mpath'); mp.setAttribute('href', `#${id}`);
          am.appendChild(mp); rc.appendChild(am);
        }
        svg.appendChild(rc);
      };
      path(`M ${a.r} ${a.cy} L ${b.l} ${b.cy}`, 'ln', id);
      if (kind === 'broker') {
        path(`M ${o.l} ${o.cy} Q ${a.cx} ${o.cy} ${a.cx} ${a.t}`, 'ln ln--m');
        path(`M ${o.r} ${o.cy} Q ${b.cx} ${o.cy} ${b.cx} ${b.t}`, 'ln ln--m');
      }
      mover('0s'); mover('-1.7s');
    };
    draw();
    addEventListener('resize', draw);
    if (document.fonts) document.fonts.ready.then(draw);
  });

  // ---------- карта стран закупки ----------
  const mapBox = $('.map'), cv = $('#map');
  if (mapBox && cv && window.LAND) {
    const LON0 = -15, LON1 = 125, LAT0 = 56, LAT1 = -6 - 10;
    const bin = atob(LAND.b64), bits = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bits[i] = bin.charCodeAt(i);
    const isLand = (lat, lon) => {
      const x = Math.floor(((lon + 180) / 360) * LAND.w), y = Math.floor(((90 - lat) / 180) * LAND.h);
      const i = y * LAND.w + x;
      return (bits[i >> 3] >> (i & 7)) & 1;
    };
    const HUBS = [
      { n: 'Spain', lat: 40.2, lon: -3.7, at: 'translate(calc(-100% - 14px), -50%)', atM: 'translate(12px, 4px)' },
      { n: 'The Netherlands', lat: 52.2, lon: 5.3, at: 'translate(-30%, calc(-100% - 14px))' },
      { n: 'Malaysia', lat: 3.6, lon: 101.9, at: 'translate(calc(-100% - 14px), -50%)' },
      { n: 'Jakarta, Indonesia · HQ', lat: -6.2, lon: 106.8, hq: true, at: 'translate(-60%, 16px)', atM: 'translate(-92%, 16px)' },
    ];
    const tagBox = $('.map__tags');
    const tags = HUBS.map((h) => { const t = document.createElement('span'); t.className = 'mtag' + (h.hq ? ' mtag--hq' : ''); t.textContent = h.n; tagBox.appendChild(t); return t; });
    const ctx = cv.getContext('2d');
    const base = document.createElement('canvas'), bctx = base.getContext('2d');
    let W = 0, H = 0, dpr = 1, ppd = 1;
    const P = (lat, lon) => [((lon - LON0) / (LON1 - LON0)) * W, ((LAT0 - lat) / (LAT0 - LAT1)) * H];
    const layout = () => {
      const r = mapBox.getBoundingClientRect();
      dpr = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; ppd = W / (LON1 - LON0);
      [cv, base].forEach((c) => { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bctx.clearRect(0, 0, W, H);
      const step = ppd < 5 ? 2 : 1, rad = Math.max(0.8, ppd * step * 0.2);
      for (let lat = LAT0; lat >= LAT1; lat -= step) {
        for (let lon = LON0; lon <= LON1; lon += step) {
          if (!isLand(lat, lon)) continue;
          let near = 0;
          HUBS.forEach((h) => { const d = Math.hypot(h.lat - lat, (h.lon - lon) * Math.cos(lat * Math.PI / 180)); near = Math.max(near, 1 - Math.min(1, d / 5)); });
          const [x, y] = P(lat, lon);
          bctx.fillStyle = near > 0 ? `rgba(255,138,92,${0.25 + near * 0.6})` : 'rgba(255,255,255,0.2)';
          bctx.beginPath(); bctx.arc(x, y, rad, 0, Math.PI * 2); bctx.fill();
        }
      }
      HUBS.forEach((h, k) => { const [x, y] = P(h.lat, h.lon); tags[k].style.left = `${x}px`; tags[k].style.top = `${y}px`; tags[k].style.transform = (W < 640 && h.atM) || h.at; });
    };
    layout();
    addEventListener('resize', layout);

    const hq = HUBS[3];
    const curve = (h) => {
      const [x0, y0] = P(h.lat, h.lon), [x1, y1] = P(hq.lat, hq.lon);
      const d = Math.hypot(x1 - x0, y1 - y0);
      return [x0, y0, (x0 + x1) / 2, Math.max(H * 0.04, Math.min(y0, y1) - Math.min(d * 0.16, H * 0.22)), x1, y1];
    };
    const at = (c, t) => { const u = 1 - t; return [u * u * c[0] + 2 * u * t * c[2] + t * t * c[4], u * u * c[1] + 2 * u * t * c[3] + t * t * c[5]]; };
    let t0 = 0, on = false, started = false;
    const frame = (now) => {
      if (!on) return;
      requestAnimationFrame(frame);
      const t = (now - t0) / 1000;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.drawImage(base, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      HUBS.slice(0, 3).forEach((h, k) => {
        const c = curve(h);
        const draw = reduce ? 1 : Math.min(1, Math.max(0, (t - k * 0.3) / 1.4));
        const e = 1 - Math.pow(1 - draw, 3);
        ctx.strokeStyle = 'rgba(255,90,31,0.85)'; ctx.lineWidth = 1.6; ctx.setLineDash([]);
        ctx.beginPath(); ctx.moveTo(c[0], c[1]);
        for (let i = 1; i <= 60; i++) { const [x, y] = at(c, (i / 60) * e); ctx.lineTo(x, y); }
        ctx.stroke();
        if (draw >= 1 && !reduce) {
          const p = ((t * 0.32 + k * 0.33) % 1);
          const [x, y] = at(c, p);
          const g = ctx.createRadialGradient(x, y, 0, x, y, 10);
          g.addColorStop(0, 'rgba(255,200,170,1)'); g.addColorStop(1, 'rgba(255,90,31,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
        }
      });
      HUBS.forEach((h, k) => {
        const [x, y] = P(h.lat, h.lon);
        const ph = reduce ? 0 : ((t * 0.6 + k * 0.25) % 1);
        ctx.strokeStyle = `rgba(255,90,31,${(1 - ph) * 0.8})`; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(x, y, 5 + ph * 16, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = h.hq ? '#ffffff' : '#ff5a1f';
        ctx.beginPath(); ctx.arc(x, y, h.hq ? 5.5 : 4.5, 0, Math.PI * 2); ctx.fill();
        if (h.hq) { ctx.fillStyle = '#ff5a1f'; ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill(); }
        if (t > 0.6 + k * 0.3) tags[k].classList.add('is-on');
      });
    };
    new IntersectionObserver(([en]) => {
      on = en.isIntersecting;
      if (on) { if (!started) { t0 = performance.now(); started = true; } requestAnimationFrame(frame); }
    }, { threshold: 0.15 }).observe(mapBox);
  }

  // ---------- документы: печать и галочки при появлении ----------
  const io = new IntersectionObserver((list) => list.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } }), { threshold: 0.45 });
  $$('.doc').forEach((d) => io.observe(d));

  // ---------- форма заявки: собирает письмо ----------
  const form = $('.form');
  if (form) {
    const err = $('.form__err', form), note = $('.form__note', form);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(form);
      const v = (k) => String(f.get(k) || '').trim();
      const okCompany = !!v('company'), okEmail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('email'));
      form.company.classList.toggle('is-bad', !okCompany);
      form.email.classList.toggle('is-bad', !okEmail);
      err.hidden = okCompany && okEmail;
      if (!err.hidden) return;
      const lines = [
        `Product: ${v('product')}`,
        `Volume: ${v('volume') || 'not specified'}`,
        `Delivery terms and destination: ${v('terms') || 'not specified'}`,
        `Company: ${v('company')}`,
        `Email: ${v('email')}`,
        '',
        v('message'),
      ];
      const href = `mailto:oxionovatrade@gmail.com?subject=${encodeURIComponent(`Supply request: ${v('product')}, ${v('company')}`)}&body=${encodeURIComponent(lines.join('\n'))}`;
      location.href = href;
      note.innerHTML = 'Your email app should open with the request. If it does not, write to <a href="mailto:oxionovatrade@gmail.com">oxionovatrade@gmail.com</a>.';
    });
  }

  // ---------- путь сделки ----------
  const track = $('.track'), fill = $('.track__fill'), tbox = $('.track__box'), steps = $$('.step');
  const vertical = () => matchMedia('(max-width: 1100px)').matches;
  const setTrack = (p) => {
    const v = vertical();
    if (v) { fill.style.transform = `scaleY(${p})`; tbox.style.left = '50%'; tbox.style.top = `${p * 100}%`; }
    else { fill.style.transform = `scaleX(${p})`; tbox.style.top = '50%'; tbox.style.left = `${p * 100}%`; }
    const tr = track.getBoundingClientRect();
    steps.forEach((s) => {
      const r = s.getBoundingClientRect();
      const c = v ? (r.top + r.height * 0.35 - tr.top) / tr.height : (r.left + r.width / 2 - tr.left) / tr.width;
      s.classList.toggle('is-on', p >= c - 0.05);
    });
  };

  if (!window.gsap || reduce) { if (track) setTrack(1); return; }
  gsap.registerPlugin(ScrollTrigger);

  if (track) ScrollTrigger.create({
    trigger: track, start: () => (vertical() ? 'top 70%' : 'top 78%'), end: () => (vertical() ? 'bottom 55%' : 'bottom 45%'),
    scrub: 0.6, invalidateOnRefresh: true, onUpdate: (st) => setTrack(st.progress), onRefresh: (st) => setTrack(st.progress),
  });

  // появление заголовков и карточек
  $$('.head').forEach((h) => gsap.from(h.children, { y: 36, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.08, scrollTrigger: { trigger: h, start: 'top 85%' } }));
  const rise = (sel, trig, stag = 0.1) => { const els = $$(sel); if (els.length) gsap.from(els, { y: 50, opacity: 0, duration: 1, ease: 'power3.out', stagger: stag, clearProps: 'transform,opacity', scrollTrigger: { trigger: trig || els[0], start: 'top 85%' } }); };
  rise('.model', '.models');
  rise('.step', '.steps', 0.08);
  rise('.doc', '.docs');
  rise('.origins__list li', '.origins__list', 0.07);
  rise('.company__about > p', '.company__about', 0.08);
  rise('.plate dl > div', '.plate', 0.06);
  rise('.contact__cards > div', '.contact__cards', 0.08);
  gsap.from('.form', { y: 60, opacity: 0, duration: 1.1, ease: 'expo.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.form', start: 'top 88%' } });
  gsap.from('.map', { opacity: 0, scale: 0.97, duration: 1.4, ease: 'power3.out', scrollTrigger: { trigger: '.map', start: 'top 85%' } });
  gsap.to('.city img', { yPercent: -12, ease: 'none', scrollTrigger: { trigger: '.city', start: 'top bottom', end: 'bottom top', scrub: true } });

  const big = $('.contact h2');
  if (big && window.SplitText) {
    const sp = new SplitText(big, { type: 'chars' });
    gsap.from(sp.chars, { yPercent: 90, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.025, scrollTrigger: { trigger: big, start: 'top 85%' } });
  }
})();
