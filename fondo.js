/* Fondo decorativo: ondas de sonido tenues (más claras arriba, más oscuras abajo).
   Solo diseño: no toca la lógica del sitio. Respeta prefers-reduced-motion. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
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

  var waves = el('svg', { 'class': 'fondo-waves', viewBox: '0 0 1600 900', preserveAspectRatio: 'xMidYMid slice' }, wrap);
  var scrollG = el('g', { 'class': 'w-scroll' }, waves);
  var fitG = el('g', { 'class': 'w-fit' }, scrollG);          // escala vertical para que quepan en pantalla
  var driftG = el('g', { 'class': 'w-drift' }, fitG);

  // Periodo de cada onda = 160 (dos segmentos de 80) → bucle continuo sin saltos.
  // 'o' = opacidad del trazo negro: degradado de la onda superior (más clara) a la inferior (más oscura).
  var defs = [
    { y: 560, a: 60, o: 0.15, w: 1.4 },
    { y: 620, a: 38, o: 0.24, w: 1.3 },
    { y: 680, a: 78, o: 0.36, w: 1.2 },
    { y: 740, a: 24, o: 0.50, w: 1.1 }
  ];
  defs.forEach(function (d) {
    var p = 'M-320 ' + d.y + ' q40 ' + (-d.a) + ' 80 0';
    for (var i = 0; i < 24; i++) p += ' t80 0';
    el('path', { d: p, fill: 'none', stroke: '#000', 'stroke-opacity': d.o, 'stroke-width': d.w,
      'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke' }, driftG);
  });

  document.body.insertBefore(wrap, document.body.firstChild);

  /* Posición vertical: la primera onda arranca justo debajo de los botones del inicio,
     sea cual sea el dispositivo (calcula el desplazamiento a partir de la posición real). */
  var EXTRA = 320;         // debe coincidir con 'bottom: -320px' de .fondo en el CSS
  var GAP = 24;            // espacio entre los botones y la primera onda (px)
  var CREST = 530;         // altura (en el viewBox) de la cresta de la primera onda
  var heroEnd = document.querySelector('.hero-content');
  var BOTTOM_PAD = 28;     // margen libre entre la última onda y el borde visible (px)
  var LAST = 752;          // y (viewBox) del punto más bajo de la última onda
  function placeWaves() {
    var vw = window.innerWidth;
    var vh = (wrap.clientHeight || (window.innerHeight + EXTRA)) - EXTRA;   // alto de la capa
    // Alto realmente visible: en Safari termina antes de su barra inferior y ahí no se pinta nada fijo
    var vis = Math.min(window.innerHeight, window.visualViewport ? window.visualViewport.height : 1e5);
    var s = Math.max(vw / 1600, vh / 900);                 // escala del viewBox (slice)
    var base = (vh - 900 * s) / 2 + CREST * s;             // dónde cae la cresta sin desplazar
    var target = vh * 0.62;                                // respaldo si no hay hero
    if (heroEnd) target = heroEnd.getBoundingClientRect().bottom + (window.pageYOffset || 0) + GAP;
    var dy = Math.max(-vh * 0.4, Math.min(target - base, vh * 0.5));
    waves.style.transform = 'translateY(' + Math.round(dy) + 'px)';
    // Si no caben las 4 ondas entre los botones y el borde visible, se aplanan un poco (solo en vertical)
    var top = base + dy, natural = (LAST - CREST) * s, avail = vis - BOTTOM_PAD - top;
    var k = natural > 0 ? Math.max(0.3, Math.min(1, avail / natural)) : 1;
    fitG.setAttribute('transform', 'translate(0 ' + CREST + ') scale(1 ' + k.toFixed(3) + ') translate(0 ' + (-CREST) + ')');
    wrap.style.setProperty('--vis', vis + 'px');
  }
  placeWaves();
  window.addEventListener('resize', placeWaves);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', placeWaves);
  window.addEventListener('orientationchange', function () { setTimeout(placeWaves, 250); });
  window.addEventListener('load', placeWaves);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeWaves);
  if (window.ResizeObserver && heroEnd) new ResizeObserver(placeWaves).observe(heroEnd, { box: 'border-box' });

  if (reduce) return;

  var maxScroll = 1, ticking = false;
  function measure() { maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight); }

  function update() {
    ticking = false;
    var prog = Math.min(1, (window.pageYOffset || 0) / maxScroll);
    // Las ondas avanzan en horizontal y suben ligeramente con el scroll
    scrollG.setAttribute('transform', 'translate(' + (-prog * 360).toFixed(1) + ' ' + (-prog * 70).toFixed(1) + ')');
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }

  measure();
  update();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { measure(); onScroll(); });
  window.addEventListener('load', measure);
})();
