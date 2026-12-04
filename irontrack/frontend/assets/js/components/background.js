/*
 * Fondo animado: resplandores, chispas que suben y siluetas de gimnasio flotando.
 * Respeta "reducir movimiento", se pausa con la pestaña oculta y usa menos chispas en móvil.
 */
IT.background = (function () {
  const ICONS = {
    plate: '<circle cx="100" cy="100" r="92"/><circle cx="100" cy="100" r="70"/><circle cx="100" cy="100" r="16"/><path d="M100 8v22M100 170v22M8 100h22M170 100h22"/>',
    dumbbell: '<rect x="6" y="72" width="24" height="56" rx="4"/><rect x="30" y="54" width="26" height="92" rx="4"/><rect x="56" y="93" width="88" height="14" rx="3"/><rect x="144" y="54" width="26" height="92" rx="4"/><rect x="170" y="72" width="24" height="56" rx="4"/>',
    kettlebell: '<path d="M68 84C52 20 148 20 132 84"/><circle cx="100" cy="132" r="52"/><path d="M82 100h36"/>'
  };

  // [icono, tamaño px, izquierda %, arriba %, duración s, retardo s, giro inicial, giro final]
  const ITEMS = [
    ['plate', 260, 4, 8, 46, 0, -10, 14],
    ['dumbbell', 220, 72, 6, 52, -8, 12, -8],
    ['kettlebell', 200, 84, 52, 44, -15, -6, 10],
    ['plate', 170, 38, 62, 58, -4, 20, -12],
    ['dumbbell', 190, 10, 70, 50, -22, -14, 6],
    ['kettlebell', 150, 52, 14, 62, -30, 8, -10]
  ];

  function build() {
    const layer = document.createElement('div');
    layer.className = 'bg-layer';
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML =
      '<div class="bg-glow g1"></div><div class="bg-glow g2"></div><div class="bg-grid"></div>' +
      ITEMS.map(it =>
        '<div class="bg-ico" style="width:' + it[1] + 'px;height:' + it[1] + 'px;left:' + it[2] + '%;top:' + it[3] + '%;' +
        'animation-duration:' + it[4] + 's;animation-delay:' + it[5] + 's;--r0:' + it[6] + 'deg;--r1:' + it[7] + 'deg">' +
        '<svg viewBox="0 0 200 200">' + ICONS[it[0]] + '</svg></div>'
      ).join('') +
      '<canvas></canvas><div class="bg-vignette"></div>';
    document.body.prepend(layer);
    return layer;
  }

  function embers(canvas, animate) {
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, parts = [], raf = null;

    const make = randomY => ({
      x: Math.random() * W, y: randomY ? Math.random() * H : H + 10,
      r: Math.random() * 1.3 + 0.4, vy: -(Math.random() * 0.35 + 0.12), vx: (Math.random() - 0.5) * 0.15,
      a: Math.random() * 0.25 + 0.1, ph: Math.random() * 6.28, hot: Math.random() < 0.65, g: 70 + Math.random() * 40
    });

    function resize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = W < 700 ? 12 : 28;
      while (parts.length < n) parts.push(make(true));
      parts.length = n;
      if (!animate) draw();
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      for (const p of parts) {
        const tw = 0.6 + 0.4 * Math.sin(p.ph * 3);
        ctx.beginPath();
        // En modo claro las chispas blancas no se verían: se usan tonos naranja más oscuros
        const light = document.documentElement.getAttribute('data-theme') === 'light';
        if (light) {
          ctx.fillStyle = 'rgba(217,' + Math.round(p.g - 20) + ',11,' + (p.a * tw * 0.9).toFixed(3) + ')';
        } else {
          ctx.fillStyle = p.hot ? 'rgba(255,' + Math.round(p.g) + ',26,' + (p.a * tw).toFixed(3) + ')' : 'rgba(255,255,255,' + (p.a * tw * 0.45).toFixed(3) + ')';
        }
        ctx.arc(p.x, p.y, p.r, 0, 6.2832);
        ctx.fill();
      }
    }

    function step() {
      for (const p of parts) {
        p.ph += 0.01;
        p.y += p.vy;
        p.x += p.vx + Math.sin(p.ph) * 0.12;
        if (p.y < -10) Object.assign(p, make(false));
      }
      draw();
      raf = requestAnimationFrame(step);
    }

    window.addEventListener('resize', resize);
    document.addEventListener('themechange', () => { if (!animate) draw(); });
    resize();
    if (animate) {
      raf = requestAnimationFrame(step);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) { cancelAnimationFrame(raf); raf = null; }
        else if (!raf) raf = requestAnimationFrame(step);
      });
    }
  }

  function init() {
    if (document.querySelector('.bg-layer')) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const layer = build();
    if (reduce) layer.classList.add('still');
    embers(layer.querySelector('canvas'), !reduce);
  }

  return { init: init };
})();

IT.background.init();
