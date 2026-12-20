/* Fondo decorativo: iniciales DG que se dibujan a trazo + ondas de sonido tenues.
   Solo diseño: no toca la lógica del sitio. Respeta prefers-reduced-motion. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  // Intensidad (puede sobrescribirse con window.FONDO_CFG antes de cargar este archivo)
  var C = Object.assign({ color: '#000', dgOp: 0.3, dgMin: 0.3, dgW: 1.6, waveMul: 2.4, waveW: 1.3 }, window.FONDO_CFG || {});
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function el(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  var wrap = document.createElement('div');
  wrap.className = 'fondo';
  wrap.setAttribute('aria-hidden', 'true');

  /* ── Ondas ── */
  var waves = el('svg', { 'class': 'fondo-waves', viewBox: '0 0 1600 900', preserveAspectRatio: 'xMidYMid slice' }, wrap);
  var scrollG = el('g', { 'class': 'w-scroll' }, waves);
  var driftG = el('g', { 'class': 'w-drift' }, scrollG);
  // Periodo de cada onda = 160 (dos segmentos de 80) → bucle continuo sin saltos
  var defs = [
    { y: 560, a: 60, o: 0.11, w: 1.3 },
    { y: 620, a: 38, o: 0.09, w: 1.2 },
    { y: 680, a: 78, o: 0.07, w: 1.1 },
    { y: 740, a: 24, o: 0.06, w: 1.0 }
  ];
  defs.forEach(function (d) {
    var p = 'M-320 ' + d.y + ' q40 ' + (-d.a) + ' 80 0';
    for (var i = 0; i < 24; i++) p += ' t80 0';
    el('path', { d: p, fill: 'none', stroke: C.color, 'stroke-opacity': Math.min(1, d.o * C.waveMul), 'stroke-width': d.w * C.waveW,
      'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke' }, driftG);
  });

  /* ── Iniciales DG ── */
  var dg = el('svg', { 'class': 'fondo-dg', viewBox: '0 0 300 150' }, wrap);
  var g = el('g', { fill: 'none', stroke: C.color, 'stroke-width': C.dgW, 'stroke-linecap': 'round',
    'stroke-linejoin': 'round' }, dg);
  var paths = [
    // D (contorno exterior) y trazo interior fino
    'M30 14 V136 H78 C140 136 158 102 158 75 C158 48 140 14 78 14 Z',
    'M46 30 V120 H76 C124 120 142 98 142 75 C142 52 124 30 76 30 Z',
    // G (contorno exterior) y barra
    'M268 44 C244 4 178 10 178 75 C178 140 246 146 272 106 V80 H226',
    'M252 52 C236 24 196 28 196 75 C196 122 238 126 256 98 V96'
  ].map(function (d) {
    return el('path', { d: d, pathLength: '1', 'vector-effect': 'non-scaling-stroke' }, g);
  });
  paths.forEach(function (p) { p.style.strokeDasharray = '1'; p.style.strokeDashoffset = '1'; });

  // Onda triangular: 0→1 (se dibuja) y 1→0 (se borra en reversa), de forma continua
  function tri(p) { p = ((p % 2) + 2) % 2; return p <= 1 ? p : 2 - p; }

  function setDraw(v) {
    // Cada trazo empieza un poco después del anterior
    paths.forEach(function (p, i) {
      var t = Math.max(0, Math.min(1, v * 1.5 - i * 0.18));
      p.style.strokeDashoffset = String(1 - t);
    });
  }

  document.body.insertBefore(wrap, document.body.firstChild);

  /* ── Comportamiento ── */
  if (reduce) { setDraw(1); dg.style.opacity = String(C.dgMin + 0.03); return; }

  var vh = window.innerHeight, maxScroll = 1, introDone = false, introV = 0, ticking = false;
  function measure() {
    vh = window.innerHeight;
    maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
  }

  function update() {
    ticking = false;
    var y = window.pageYOffset || 0;
    var prog = Math.min(1, y / maxScroll);
    // Trazo: se dibuja y se borra en reversa una y otra vez (1 pantalla de scroll por tramo)
    var draw = tri(introV + y / (vh * 1.0));
    if (introDone || y > 0) setDraw(draw);
    // Iniciales: suben un poco y se atenúan al avanzar la página
    var fade = Math.max(C.dgMin, C.dgOp - prog * (C.dgOp - C.dgMin) * 2);
    dg.style.opacity = String(fade);
    dg.style.transform = 'translate(-50%, calc(-50% - ' + Math.round(prog * 80) + 'px))';
    // Ondas: avanzan en horizontal y suben ligeramente con el scroll
    scrollG.setAttribute('transform', 'translate(' + (-prog * 360).toFixed(1) + ' ' + (-prog * 70).toFixed(1) + ')');
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }

  // Intro: al cargar, las iniciales se dibujan solas hasta el 35 %
  var t0 = null;
  function intro(ts) {
    if (t0 === null) t0 = ts;
    var k = Math.min(1, (ts - t0) / 1800);
    introV = 0.35 * (1 - Math.pow(1 - k, 3));
    setDraw(tri(introV + (window.pageYOffset || 0) / vh));
    if (k < 1) requestAnimationFrame(intro); else { introDone = true; update(); }
  }

  measure();
  update();
  setDraw(0);
  requestAnimationFrame(intro);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { measure(); onScroll(); });
  window.addEventListener('load', measure);
})();
