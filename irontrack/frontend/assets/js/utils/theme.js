/*
 * Modo claro / oscuro.
 * - La elección se guarda en el navegador. Si nunca se ha elegido, se usa el modo oscuro (la identidad de IRONTRACK).
 * - Un pequeño script en <head> aplica el tema guardado antes de pintar, para que no parpadee.
 * - Al cambiar, el tema nuevo se revela en círculo desde el interruptor (View Transitions API).
 *   Si el navegador no la tiene, se hace un fundido suave de colores. Con "reducir movimiento" el cambio es directo.
 */
IT.theme = (function () {
  const KEY = 'theme';
  const META = { dark: '#0B0B0C', light: '#F3F3F5' };
  const root = document.documentElement;
  let state = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';

  const get = () => state;
  const prefersReducedMotion = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // Mantiene accesible el interruptor (el aspecto lo controla el CSS según data-theme)
  function refreshButtons() {
    IT.$$('[data-theme-toggle]').forEach(b => b.setAttribute('aria-checked', String(state === 'light')));
  }

  // Aplica el tema al documento (sin animación)
  function apply(t) {
    root.setAttribute('data-theme', t);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', META[t]);
    refreshButtons();
    document.dispatchEvent(new CustomEvent('themechange', { detail: t }));
  }

  // Aplica el tema con animación. Devuelve una promesa que se resuelve al terminar.
  function animateTo(t, origin) {
    if (prefersReducedMotion()) { apply(t); return Promise.resolve(); }

    if (typeof document.startViewTransition === 'function') {
      const o = origin || { x: window.innerWidth - 60, y: window.innerHeight - 60 };
      // Radio necesario para que el círculo cubra toda la pantalla desde el punto de origen
      const r = Math.hypot(Math.max(o.x, window.innerWidth - o.x), Math.max(o.y, window.innerHeight - o.y));
      const vt = document.startViewTransition(() => apply(t));
      const run = vt.ready.then(() => {
        root.animate(
          { clipPath: ['circle(0px at ' + o.x + 'px ' + o.y + 'px)', 'circle(' + r + 'px at ' + o.x + 'px ' + o.y + 'px)'] },
          { duration: 650, easing: 'cubic-bezier(.2,.7,.2,1)', pseudoElement: '::view-transition-new(root)' }
        );
        return vt.finished;
      }).catch(() => { apply(t); }); // si la transición se cancela (por ejemplo, otro cambio rápido), nos quedamos con el tema final
      // Seguridad: la promesa nunca queda colgada si la animación se atasca
      return Promise.race([run, new Promise(resolve => setTimeout(resolve, 2000))]);
    }

    // Alternativa: fundido de colores durante medio segundo
    root.classList.add('theme-animating');
    apply(t);
    return new Promise(resolve => setTimeout(() => { root.classList.remove('theme-animating'); resolve(); }, 520));
  }

  function set(t, origin) {
    state = t === 'light' ? 'light' : 'dark';
    IT.store.set(KEY, state);
    // Seguridad: si por cualquier motivo la transición no llegó a aplicar el tema, se aplica igualmente
    setTimeout(() => { if (root.getAttribute('data-theme') !== state) apply(state); }, 900);
    return animateTo(state, origin);
  }
  function toggle(origin) { return set(state === 'light' ? 'dark' : 'light', origin); }

  // Interruptor: etiqueta con el modo actual + pista con la bolita (sol y luna)
  function buttonHTML(cls) {
    return '<button type="button" class="' + (cls || 'theme-toggle') + '" data-theme-toggle role="switch" aria-checked="' + (state === 'light') + '" aria-label="Modo claro">' +
      '<span class="ts-label" aria-hidden="true"><span class="l-dark">Modo oscuro</span><span class="l-light">Modo claro</span></span>' +
      '<span class="ts-track" aria-hidden="true"><span class="ts-knob">' +
      '<span class="i i-moon">' + IT.icon('moon', 14) + '</span><span class="i i-sun">' + IT.icon('sun', 14) + '</span>' +
      '</span></span></button>';
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-theme-toggle]');
    if (!b) return;
    // El efecto nace en la bolita del interruptor
    const knob = b.querySelector('.ts-knob') || b;
    const r = knob.getBoundingClientRect();
    IT.theme.toggle({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  });

  apply(state);
  return { get: get, set: set, toggle: toggle, buttonHTML: buttonHTML };
})();
