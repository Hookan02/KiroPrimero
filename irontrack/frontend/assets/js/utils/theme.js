/*
 * Modo claro / oscuro.
 *
 * Preferencia de la persona: 'auto' (por defecto), 'light' o 'dark'.
 *  - auto : sigue el tema del sistema (móvil u ordenador) y se actualiza en directo si el sistema cambia.
 *  - light / dark : elección manual con el interruptor; se respeta aunque el sistema cambie.
 * Si el sistema no indica preferencia, se usa el modo oscuro (la identidad de IRONTRACK).
 *
 * Un pequeño script en <head> aplica el tema antes de pintar la página, para que no parpadee.
 * Al cambiar, el tema nuevo se revela en círculo desde el interruptor (View Transitions API).
 * Si el navegador no la tiene, se hace un fundido suave de colores. Con "reducir movimiento" el cambio es directo.
 */
IT.theme = (function () {
  const KEY = 'theme';
  const META = { dark: '#0B0B0C', light: '#F3F3F5' };
  const root = document.documentElement;

  // Consulta del sistema: solo es "claro" si el sistema lo pide expresamente
  const lightQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
  const systemTheme = () => (lightQuery && lightQuery.matches ? 'light' : 'dark');

  const saved = IT.store.get(KEY, null);
  let pref = saved === 'light' || saved === 'dark' ? saved : 'auto';
  const effective = () => (pref === 'auto' ? systemTheme() : pref);
  let state = effective();

  const get = () => state;
  const preference = () => pref;
  const prefersReducedMotion = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // Mantiene accesibles los controles (el aspecto lo controla el CSS según data-theme)
  function refreshButtons() {
    root.setAttribute('data-theme-pref', pref); // lo usa el CSS para elegir el icono del menú del móvil
    IT.$$('[data-theme-toggle]').forEach(b => b.setAttribute('aria-checked', String(state === 'light')));
    IT.$$('[data-theme-choice]').forEach(b => b.setAttribute('aria-checked', String(b.getAttribute('data-theme-choice') === pref)));
    const names = { auto: 'Automático', light: 'Claro', dark: 'Oscuro' };
    IT.$$('[data-theme-menu]').forEach(b => b.setAttribute('aria-label', 'Tema: ' + names[pref] + '. Cambiar tema'));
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

  // Aplica la preferencia actual (calculando el tema efectivo) con animación
  function commit(origin) {
    state = effective();
    refreshButtons();
    // Seguridad: si por cualquier motivo la transición no llegó a aplicar el tema, se aplica igualmente
    setTimeout(() => { if (root.getAttribute('data-theme') !== state) apply(state); }, 900);
    return animateTo(state, origin);
  }

  // Elección manual: claro u oscuro (desactiva el modo automático)
  function set(t, origin) {
    pref = t === 'light' ? 'light' : 'dark';
    IT.store.set(KEY, pref);
    return commit(origin);
  }
  // Volver al modo automático (sigue al sistema)
  function auto(origin) {
    pref = 'auto';
    IT.store.remove(KEY);
    return commit(origin);
  }
  function toggle(origin) { return set(state === 'light' ? 'dark' : 'light', origin); }

  // Si el sistema cambia (por ejemplo, el móvil pasa a modo noche), se sigue en directo mientras esté en automático
  function onSystemChange() { if (pref === 'auto') commit(); }
  if (lightQuery) {
    if (typeof lightQuery.addEventListener === 'function') lightQuery.addEventListener('change', onSystemChange);
    else if (typeof lightQuery.addListener === 'function') lightQuery.addListener(onSystemChange);
  }

  // ORDENADOR: interruptor de solo icono (pista con la bolita, sol y luna). Cambia entre claro y oscuro.
  function buttonHTML(cls) {
    return '<button type="button" class="' + (cls || 'theme-toggle') + '" data-theme-toggle role="switch" aria-checked="' + (state === 'light') + '" aria-label="Modo claro" title="Cambiar entre modo claro y oscuro">' +
      '<span class="ts-track" aria-hidden="true"><span class="ts-knob">' +
      '<span class="i i-moon">' + IT.icon('moon', 14) + '</span><span class="i i-sun">' + IT.icon('sun', 14) + '</span>' +
      '</span></span></button>';
  }

  // MÓVIL: botón con el icono del tema actual (automático, sol o luna) que abre un menú con las tres opciones
  function menuHTML() {
    const item = (v, icon, label) =>
      '<button type="button" role="menuitemradio" data-theme-choice="' + v + '" aria-checked="' + (pref === v) + '">' +
      IT.icon(icon, 20) + '<span>' + label + '</span><span class="tm-tick">' + IT.icon('check', 18) + '</span></button>';
    return '<div class="theme-menu-wrap">' +
      '<button type="button" class="theme-menu-btn" data-theme-menu aria-haspopup="menu" aria-expanded="false" aria-label="Cambiar tema">' +
      '<span class="tm-i tm-auto">' + IT.icon('auto', 22) + '</span><span class="tm-i tm-light">' + IT.icon('sun', 22) + '</span><span class="tm-i tm-dark">' + IT.icon('moon', 22) + '</span></button>' +
      '<div class="theme-menu" role="menu" aria-label="Tema">' + item('auto', 'auto', 'Automático') + item('light', 'sun', 'Claro') + item('dark', 'moon', 'Oscuro') + '</div></div>';
  }

  function closeMenus() {
    IT.$$('.theme-menu-wrap.open').forEach(w => {
      w.classList.remove('open');
      const b = w.querySelector('[data-theme-menu]'); if (b) b.setAttribute('aria-expanded', 'false');
    });
  }
  const centerOf = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

  document.addEventListener('click', e => {
    // Menú del móvil: abrir/cerrar
    const mb = e.target.closest('[data-theme-menu]');
    if (mb) {
      const wrap = mb.closest('.theme-menu-wrap'), wasOpen = wrap.classList.contains('open');
      closeMenus();
      if (!wasOpen) { wrap.classList.add('open'); mb.setAttribute('aria-expanded', 'true'); }
      return;
    }
    // Menú del móvil: elegir Automático / Claro / Oscuro (el efecto nace en el botón del menú)
    const ch = e.target.closest('[data-theme-choice]');
    if (ch) {
      const v = ch.getAttribute('data-theme-choice');
      const origin = centerOf(ch.closest('.theme-menu-wrap').querySelector('[data-theme-menu]'));
      closeMenus();
      if (v === 'auto') IT.theme.auto(origin); else IT.theme.set(v, origin);
      return;
    }
    // Un clic fuera cierra el menú
    if (!e.target.closest('.theme-menu-wrap')) closeMenus();

    // Ordenador: el efecto nace en la bolita del interruptor
    const b = e.target.closest('[data-theme-toggle]');
    if (!b) return;
    IT.theme.toggle(centerOf(b.querySelector('.ts-knob') || b));
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const open = document.querySelector('.theme-menu-wrap.open');
    if (open) { closeMenus(); const b = open.querySelector('[data-theme-menu]'); if (b) b.focus(); }
  });

  apply(state);
  return { get: get, preference: preference, set: set, auto: auto, toggle: toggle, buttonHTML: buttonHTML, menuHTML: menuHTML };
})();
