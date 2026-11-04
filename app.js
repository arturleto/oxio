// OXIO NOVA TRADE · вариант B: прокрутка, связь со сценой, блок товаров.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const S = (window.__yard = window.__yard || { hero: 0, f: 0, fade: 1 });

  const nav = document.querySelector('.nav');
  const onScroll = () => nav && nav.classList.toggle('is-solid', scrollY > 30);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (fine) document.querySelectorAll('.magnet').forEach((b) => {
    b.addEventListener('mousemove', (e) => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.28}px)`;
    });
    b.addEventListener('mouseleave', () => { b.style.transform = ''; });
  });

  const items = [...document.querySelectorAll('.item')];
  const count = document.querySelector('.range__i');
  const bar = document.querySelector('.range__bar i');
  let cur = 0;
  const setItem = (i) => {
    if (i === cur) return;
    cur = i;
    items.forEach((el, k) => el.classList.toggle('is-on', k === i));
    if (count) count.textContent = String(i + 1).padStart(2, '0');
  };

  if (!window.gsap) return;
  gsap.registerPlugin(ScrollTrigger);

  if (window.Lenis && !reduce) {
    const lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const el = document.querySelector(a.getAttribute('href'));
      if (el) { e.preventDefault(); document.documentElement.classList.remove('menu-open'); lenis.start(); lenis.scrollTo(el, { offset: el.id === 'products' || el.id === 'top' ? 0 : -60, duration: 1.4 }); }
    }));
  }

  // первый экран уходит: камера летит к первому контейнеру
  ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom top', onUpdate: (st) => { S.hero = st.progress; } });
  // закреплённая сцена: по прокрутке товар за товаром
  ScrollTrigger.create({
    trigger: '.range', start: 'top top', end: 'bottom bottom',
    onUpdate: (st) => {
      const n = items.length - 1;
      S.f = st.progress * n;
      setItem(Math.round(st.progress * n));
      if (bar) bar.style.transform = `scaleX(${st.progress})`;
    },
  });
  // в конце сцена гаснет, выходит подвал
  ScrollTrigger.create({ trigger: '.how', start: 'top bottom', end: 'top 35%', onUpdate: (st) => { S.fade = 1 - st.progress; } });

  if (reduce) return;

  const title = document.querySelector('.hero__title');
  if (title && window.SplitText) {
    const split = new SplitText(title, { type: 'words' });
    gsap.timeline({ delay: 0.1 })
      .from(split.words, { yPercent: 70, opacity: 0, duration: 1.05, ease: 'expo.out', stagger: 0.05 })
      .from('.kicker span', { y: 12, opacity: 0, duration: 0.7, ease: 'power3.out', stagger: 0.08 }, 0)
      .from('.hero__lead, .hero__cta, .hero__mail', { y: 20, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08 }, '-=0.75')
      .from('.manifest > div', { y: 24, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.07 }, '-=0.5')
      .from('.nav', { y: -16, opacity: 0, duration: 0.8, ease: 'power3.out' }, 0);
  }
  gsap.to('.hero__inner', { yPercent: -12, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: '25% top', end: '75% top', scrub: true } });
  gsap.from('.range__panel', { x: -40, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.range', start: 'top 60%' } });
})();
