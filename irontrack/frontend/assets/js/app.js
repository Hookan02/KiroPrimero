/* Arranque de la aplicación: navegación y router por hash (#/dashboard, #/train...) */
IT.app = (function () {
  const NAV = [
    { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
    { id: 'workouts', label: 'Entrenamientos', icon: 'dumbbell' },
    { id: 'routines', label: 'Rutinas', icon: 'clipboard' },
    { id: 'exercises', label: 'Ejercicios', icon: 'book' },
    { id: 'train', label: 'Entrenar', icon: 'play' },
    { id: 'progress', label: 'Progreso', icon: 'trend' },
    { id: 'stats', label: 'Estadísticas', icon: 'chart' }
  ];
  let current = null;

  function routeId() {
    const id = location.hash.replace(/^#\/?/, '').split('?')[0] || 'dashboard';
    return NAV.some(n => n.id === id) ? id : 'dashboard';
  }

  function drawSidebar(id) {
    const s = IT.settings.get(), live = !!IT.store.get('session', null);
    IT.$('#sidebar').innerHTML =
      '<div class="logo">IRON<span>TRACK</span></div>' +
      '<nav class="nav">' + NAV.map(n => '<a class="nav-link' + (n.id === id ? ' active' : '') + '" href="#/' + n.id + '"' + (n.id === id ? ' aria-current="page"' : '') + '>' + IT.icon(n.icon) + n.label + '</a>').join('') + '</nav>' +
      '<div class="sidebar-foot">' +
      (live && id !== 'train' ? '<a class="live-pill" href="#/train"><span class="live-dot"></span>Entrenamiento en curso</a>' : '') +
      IT.theme.buttonHTML('theme-toggle') +
      '<div class="user-chip"><div class="avatar">' + IT.esc((s.name || 'A').charAt(0).toUpperCase()) + '</div><div style="min-width:0"><strong>' + IT.esc(s.name || 'Atleta') + '</strong><small>' + IT.esc(s.goal) + '</small></div></div></div>';
  }

  function drawBottom(id) {
    const link = (n, cls) => '<a class="' + cls + (n.id === id ? ' active' : '') + '" href="#/' + n.id + '" aria-label="' + n.label + '"' + (n.id === id ? ' aria-current="page"' : '') + '>' + IT.icon(n.icon, cls === 'bn-train' ? 28 : 22) + (cls === 'bn-train' ? '' : '<span>' + n.label.replace('Entrenamientos', 'Historial') + '</span>') + '</a>';
    const by = k => NAV.find(n => n.id === k);
    const moreActive = ['workouts', 'exercises', 'stats'].indexOf(id) !== -1;
    IT.$('#bottom-nav').innerHTML =
      link(by('dashboard'), 'bn-link') + link(by('routines'), 'bn-link') + link(by('train'), 'bn-train') + link(by('progress'), 'bn-link') +
      '<button class="bn-link' + (moreActive ? ' active' : '') + '" data-more aria-label="Más secciones">' + IT.icon('more', 22) + '<span>Más</span></button>';
    IT.$('[data-more]').onclick = () => {
      const m = IT.modal.open({
        title: 'Más', html: '<div class="stack">' + ['workouts', 'exercises', 'stats'].map(k => '<a class="card hoverable" style="display:flex;gap:12px;align-items:center" href="#/' + k + '" data-close>' + IT.icon(by(k).icon) + by(k).label + '</a>').join('') + '</div>'
      });
      return m;
    };
  }

  // Barra superior del móvil: logo + menú de tema
  function drawTopbar() {
    IT.$('#topbar').innerHTML = '<a class="topbar-logo" href="#/dashboard" aria-label="IRONTRACK, ir al Dashboard">IRON<span>TRACK</span></a>' + IT.theme.menuHTML();
  }

  function show() {
    const id = routeId();
    if (current && IT.pages[current] && IT.pages[current].destroy) IT.pages[current].destroy();
    current = id;
    drawSidebar(id); drawBottom(id); drawTopbar();
    document.title = 'IRONTRACK · ' + NAV.find(n => n.id === id).label;

    const main = IT.$('#main');
    main.innerHTML = '<div class="page" id="page"></div>';
    try {
      IT.pages[id].render(IT.$('#page'));
    } catch (e) {
      console.error(e);
      main.innerHTML = '<div class="page"><div class="empty"><h3>Algo ha fallado</h3><p>No se pudo cargar esta sección. Recarga la página; tus datos siguen guardados.</p><a class="btn btn-primary" href="#/dashboard">Ir al Dashboard</a></div></div>';
    }
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', show);
  document.addEventListener('DOMContentLoaded', show);
  if (document.readyState !== 'loading') show();

  return { refresh: show };
})();
