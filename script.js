/* =========================================================
   LUMEN STUDIO — interactions (GSAP + ScrollTrigger + SplitText + Lenis)
   Animations volontairement sobres : apparitions, parallaxe des layers du jeu.
   ========================================================= */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- bords déchirés (sections claires) ---------- */
  $$('.torn').forEach((el, k) => {
    const pts = [];
    let x = 0, seed = k * 97 + 13;
    const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    while (x < 100) { pts.push(`${x.toFixed(2)}% ${(rnd() * 26).toFixed(1)}px`); x += 0.8 + rnd() * 2.6; }
    pts.push('100% 10px', '100% 100%', '0% 100%');
    el.style.clipPath = `polygon(${pts.join(',')})`;
  });

  /* ---------- Wisp : animation "idle" (4 frames du jeu) ---------- */
  const frames = [0, 1, 2, 3].map(i => `assets/sprites/wisp_Idle_${i}.webp`);
  frames.forEach(src => { const i = new Image(); i.src = src; });
  if (!reduce) {
    let f = 0;
    setInterval(() => { f = (f + 1) % frames.length; $$('.wisp-frame').forEach(img => img.src = frames[f]); }, 180);
  }

  /* ---------- lecteurs vidéo (tous les trailers) ---------- */
  const players = $$('[data-player]');
  players.forEach(player => {
    const video = $('video', player);
    const playBtn = $('.player__play', player);
    if (!video || !playBtn) return;
    playBtn.addEventListener('click', () => {
      players.forEach(other => {
        if (other === player) return;
        const ov = $('video', other);
        if (ov && !ov.paused) ov.pause();
      });
      video.controls = true;
      video.play();
      player.classList.add('playing');
    });
    video.addEventListener('ended', () => {
      player.classList.remove('playing');
      video.controls = false;
      video.load();
    });
  });

  /* ---------- menu mobile ---------- */
  const header = $('#header');
  $('#burger').addEventListener('click', () => header.classList.toggle('open'));

  /* ---------- sans GSAP : contenu visible, on s'arrête là ---------- */
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(SplitText);

  /* ---------- défilement doux ---------- */
  let lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new Lenis({ lerp: 0.1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const target = id === '#top' ? 0 : $(id);
    if (target === null) return;
    e.preventDefault();
    header.classList.remove('open');
    if (lenis) lenis.scrollTo(target, { duration: 1.4 });
    else target === 0 ? scrollTo({ top: 0, behavior: 'smooth' }) : target.scrollIntoView({ behavior: 'smooth' });
  }));

  /* ---------- arrivée sur la page ---------- */
  gsap.from('.hl__in', { yPercent: 110, duration: 1.3, ease: 'expo.out', stagger: .1, delay: .15 });
  gsap.from('[data-hero]', { autoAlpha: 0, y: 24, duration: 1, ease: 'power3.out', stagger: .08, delay: .5 });
  // intro en opacité + échelle seulement : yPercent reste réservé au scroll (sinon le décor se décale en haut de page)
  gsap.from('#heroScene .lyr, #heroScene .wisp', { scale: 1.06, autoAlpha: 0, duration: 1.8, ease: 'power3.out', stagger: .12 });

  ScrollTrigger.create({ start: 80, onToggle: s => header.classList.toggle('mini', s.isActive) });

  /* ---------- parallaxe du décor (hero) : scroll + souris ---------- */
  const heroLayers = $$('#heroScene [data-depth]');
  heroLayers.forEach(l => gsap.fromTo(l, { yPercent: 0 }, {
    yPercent: () => +l.dataset.depth * 70, ease: 'none', immediateRender: false,
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
  }));
  if (fine && !reduce) {
    const movers = heroLayers.map(l => ({
      d: +l.dataset.depth,
      x: gsap.quickTo(l, 'x', { duration: 1.2, ease: 'power3' }),
      y: gsap.quickTo(l, 'y', { duration: 1.2, ease: 'power3' })
    }));
    addEventListener('pointermove', e => {
      const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
      movers.forEach(m => { m.x(-nx * m.d * 180); m.y(-ny * m.d * 110); });
    });
  }

  /* ---------- parallaxe de la fenêtre de jeu (projet) ---------- */
  $$('#villageScene [data-depth]').forEach(l => gsap.fromTo(l,
    { yPercent: () => -(+l.dataset.depth) * 14 },
    { yPercent: () => (+l.dataset.depth) * 14, ease: 'none',
      scrollTrigger: { trigger: '#villageScene', start: 'top bottom', end: 'bottom top', scrub: true } }));

  /* ---------- sol du jeu : chaque premier plan glisse à sa vitesse ---------- */
  $$('.ground__l').forEach(l => gsap.fromTo(l, { xPercent: 0 }, {
    xPercent: +l.dataset.drift, ease: 'none',
    scrollTrigger: { trigger: '.ground', start: 'top bottom', end: 'bottom top', scrub: true }
  }));

  /* ---------- apparitions ---------- */
  const build = () => {
    $$('[data-split]').forEach(el => {
      if (!window.SplitText) return;
      const split = SplitText.create(el, { type: 'lines', mask: 'lines' });
      gsap.from(split.lines, { yPercent: 105, duration: 1.1, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: el, start: 'top 85%' } });
    });
    $$('[data-fade]').forEach(el => gsap.from(el, { y: 40, autoAlpha: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } }));
    $$('[data-slab]').forEach((el, i) => gsap.from(el, { xPercent: i % 2 ? 30 : -30, autoAlpha: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } }));
    $$('[data-reveal]').forEach(el => {
      gsap.from(el, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut', scrollTrigger: { trigger: el, start: 'top 88%' } });
      if (el.dataset.speed) gsap.to(el, { yPercent: +el.dataset.speed, ease: 'none', scrollTrigger: { trigger: el, scrub: true } });
    });
    $$('.list').forEach(list => gsap.from($$('.row', list), { y: 40, autoAlpha: 0, duration: .9, ease: 'power3.out', stagger: .07, scrollTrigger: { trigger: list, start: 'top 85%' } }));
    gsap.from('.stat', { y: 50, autoAlpha: 0, stagger: .1, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.stats__grid', start: 'top 85%' } });
    $$('[data-count]').forEach(el => {
      const o = { v: +(el.dataset.from || 0) };
      gsap.to(o, { v: +el.dataset.count, duration: 1.8, ease: 'power3.out', onUpdate: () => el.textContent = Math.round(o.v), scrollTrigger: { trigger: el, start: 'top 85%' } });
    });
    gsap.from('.mate', { y: 60, autoAlpha: 0, duration: 1.1, ease: 'power3.out', stagger: .1, scrollTrigger: { trigger: '.crew', start: 'top 80%' } });
    gsap.from('.g', { y: 40, autoAlpha: 0, duration: 1, ease: 'power3.out', stagger: .08, scrollTrigger: { trigger: '.gallery', start: 'top 85%' } });

    $$('.menu a[href^="#"]').forEach(a => {
      const sec = $(a.getAttribute('href'));
      if (sec) ScrollTrigger.create({ trigger: sec, start: 'top 50%', end: 'bottom 50%', onToggle: s => a.classList.toggle('active', s.isActive) });
    });
    ScrollTrigger.refresh();
  };
  Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1200))]).then(build);
  addEventListener('load', () => ScrollTrigger.refresh());

  /* ---------- curseur (point doré, grossit sur les liens, "Lecture" sur la vidéo) ---------- */
  if (fine && !reduce) {
    document.body.classList.add('has-cursor');
    const cur = $('#cursor'), lab = $('#cursorLabel');
    const cx = gsap.quickTo(cur, 'x', { duration: .3, ease: 'power3' });
    const cy = gsap.quickTo(cur, 'y', { duration: .3, ease: 'power3' });
    addEventListener('pointermove', e => { cx(e.clientX); cy(e.clientY); });
    $$('a, button:not(.player__play)').forEach(el => {
      el.addEventListener('pointerenter', () => cur.classList.add('link'));
      el.addEventListener('pointerleave', () => cur.classList.remove('link'));
    });
    $$('.player__play').forEach(pb => {
      pb.addEventListener('pointerenter', () => { lab.textContent = 'Lecture'; cur.classList.add('big'); });
      pb.addEventListener('pointerleave', () => cur.classList.remove('big'));
      pb.addEventListener('click', () => cur.classList.remove('big'));
    });
    // sur une vidéo en lecture : on rend le vrai curseur pour les contrôles
    $$('[data-player] video').forEach(v => {
      v.addEventListener('pointerenter', () => { cur.classList.add('off'); v.style.cursor = 'auto'; });
      v.addEventListener('pointerleave', () => { cur.classList.remove('off'); });
    });

    /* ---------- accueil : flamme bleue (particules) à la place du curseur ---------- */
    const hero = $('.hero'), fly = $('#wispFly'), face = $('#wispFace');
    let mx = innerWidth / 2, my = innerHeight / 2, inHero = false, following = false, timer = null;
    const checkHero = () => {
      const r = hero.getBoundingClientRect();
      inHero = my >= r.top && my <= r.bottom;
      cur.classList.toggle('flame', inHero);
      if (!inHero && following) stopFollow();
    };
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; checkHero(); });
    addEventListener('scroll', checkHero, { passive: true });

    const cv = document.createElement('canvas');
    cv.className = 'flame-fx';
    cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    const ctx = cv.getContext('2d');
    const fitCanvas = () => {
      const d = Math.min(devicePixelRatio || 1, 2);
      cv.width = innerWidth * d; cv.height = innerHeight * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    fitCanvas();
    addEventListener('resize', fitCanvas);

    const parts = [];
    let t = 0;
    gsap.ticker.add(() => {
      t += 1;
      if (inHero && !document.hidden) {
        for (let k = 0; k < 6; k++) parts.push({
          x: mx + (Math.random() - .5) * 5, y: my + Math.random() * 3,
          vx: (Math.random() - .5) * .3, vy: -(1.6 + Math.random() * 1.6),
          s: 4 + Math.random() * 4, life: 0, max: 16 + Math.random() * 16, ph: Math.random() * 6.28
        });
      }
      if (!parts.length) return;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      ctx.globalCompositeOperation = 'source-over';   // reste bleue même sur le ciel clair
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.life++;
        const k = p.life / p.max;
        if (k >= 1) { parts.splice(i, 1); continue; }
        p.x += p.vx + Math.sin(t * .25 + p.ph) * .25 * k;   // la pointe ondule, la base reste stable
        p.x += (mx - p.x) * .04 * (1 - k);                // la base reste accrochée au curseur
        p.y += p.vy;
        p.vy *= 1.02;
        const r = p.s * (1.25 - k);   // large à la base, s'affine vers la pointe
        // cœur blanc-bleu → bleu → bleu profond
        const c = k < .18 ? '225,245,255' : k < .5 ? '70,160,255' : '35,70,230';
        const a = (1 - k) * (k < .18 ? .55 : .4);
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        g.addColorStop(0, `rgba(${c},${a})`);
        g.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.2832); ctx.fill();
      }
      // petit cœur lumineux à la base
      if (inHero) {
        const g = ctx.createRadialGradient(mx, my, 0, mx, my, 6);
        g.addColorStop(0, 'rgba(235,250,255,.95)');
        g.addColorStop(1, 'rgba(90,170,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(mx, my, 6, 0, 6.2832); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    });

    /* ---------- le Wisp vient suivre la flamme, lentement, de temps en temps ---------- */
    // mouvement maison : vitesse qui varie en permanence + petite dérive, pour un vol irrégulier
    let wx = 0, wy = 0, wt = 0, facingLeft = false;
    const setFacing = left => { if (left !== facingLeft) { facingLeft = left; face.classList.toggle('left', left); } };
    const schedule = sec => { if (timer) timer.kill(); timer = gsap.delayedCall(sec ?? gsap.utils.random(15, 25), startFollow); };
    function startFollow() {
      if (!inHero || document.hidden) return schedule(4);
      following = true;
      fly.parentElement.classList.add('is-following');
      gsap.to(fly, { scale: .45, duration: 2.5, ease: 'sine.inOut', overwrite: 'auto' });
      if (timer) timer.kill();
      timer = gsap.delayedCall(9, stopFollow); // durée de la balade, puis retour
    }
    function stopFollow() {
      following = false;
      gsap.to(fly, { scale: 1, duration: 3.5, ease: 'sine.inOut', overwrite: 'auto' });
      schedule();
    }
    gsap.ticker.add(() => {
      if (!fly.parentElement.classList.contains('is-following')) return;
      wt += 1;
      const home = fly.parentElement.getBoundingClientRect();     // place "maison" du Wisp
      const hx = home.left + home.width / 2, hy = home.top + home.height / 2;
      const nx = hx + wx;                                         // place actuelle
      let tx = 0, ty = 0;
      if (following) {
        tx = mx + (facingLeft ? 120 : -120) - hx + Math.sin(wt * .017) * 35;   // derrière la flamme, en flânant
        ty = my + 30 - hy + Math.sin(wt * .023 + 2) * 25;
      }
      if (hx + tx < nx - 40) setFacing(true);                     // il va à gauche : il se retourne
      else if (hx + tx > nx + 40) setFacing(false);
      // vitesse irrégulière : accélère et ralentit sans cesse, toujours lentement
      const speed = .004 + .014 * (.5 + .5 * Math.sin(wt * .011)) * (.5 + .5 * Math.sin(wt * .029 + 1.3));
      wx += (tx - wx) * speed;
      wy += (ty - wy) * speed;
      gsap.set(fly, { x: wx, y: wy });
      if (!following && Math.abs(wx) < 2 && Math.abs(wy) < 2) {   // rentré à la maison
        wx = wy = 0; gsap.set(fly, { x: 0, y: 0 });
        gsap.to(fly, { scale: 1, duration: .6, overwrite: 'auto' });
        fly.parentElement.classList.remove('is-following'); setFacing(false);
      }
    });
    schedule(5);
  }
})();
