IT.pages.dashboard = {
  render(c) {
    this.c = c;
    const A = IT.analytics, s = IT.settings.get();
    const all = IT.db.workouts.all().sort((a, b) => b.date.localeCompare(a.date));
    const weekStart = IT.startOfWeek(new Date());
    const week = A.inWeek(all, weekStart);
    const prev = A.inWeek(all, IT.addDays(weekStart, -7));

    const mins = week.reduce((a, w) => a + (w.duration || 0), 0);
    const vol = week.reduce((a, w) => a + A.volume(w), 0);
    const pvol = prev.reduce((a, w) => a + A.volume(w), 0);
    const goal = Math.max(1, Number(s.weeklyGoal) || 4);
    const bw = A.latestBody('weight');
    const last = all[0];

    const h = new Date().getHours();
    const greet = h < 6 ? 'Buenas noches' : h < 13 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches';
    const name = s.name ? ', ' + IT.esc(s.name) : '';

    let volNote = 'Aún sin datos de la semana anterior';
    if (pvol > 0 && vol > 0) {
      const pct = Math.round(((vol - pvol) / pvol) * 100);
      volNote = '<span class="' + (pct >= 0 ? 'up' : 'down') + '">' + (pct >= 0 ? '+' : '') + pct + '%</span> frente a la semana pasada';
    }

    const empty = !all.length && !IT.db.body.all().length;
    const target = Number(s.targetWeight);
    const diff = bw && target ? Math.round((bw.weight - target) * 10) / 10 : null;

    c.innerHTML =
      '<header class="page-head"><div>' +
        '<p class="eyebrow">' + IT.esc(new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })) + '</p>' +
        '<h1>' + greet + name + '</h1>' +
        '<p class="sub">Objetivo: <b style="color:var(--text)">' + IT.esc(s.goal) + '</b></p></div>' +
        '<div class="head-actions">' +
          '<button class="btn btn-ghost" data-act="profile">' + IT.icon('user', 18) + ' Perfil</button>' +
          '<a class="btn btn-primary" href="#/train">' + IT.icon('play', 18) + ' Iniciar entrenamiento</a>' +
        '</div></header>' +

      (empty ? '<div class="card" style="margin-bottom:16px;display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap">' +
        '<div><h3>Empieza aquí</h3><p class="muted">Registra tu primer entrenamiento o carga datos de ejemplo para ver cómo luce la app.</p></div>' +
        '<button class="btn btn-ghost" data-act="demo">Cargar datos de ejemplo</button></div>' : '') +

      '<div class="stat-grid">' +
        stat('dumbbell', 'Entrenamientos esta semana', week.length, '/ ' + goal, '<div class="bar" style="margin-top:8px"><i style="width:' + Math.min(100, (week.length / goal) * 100) + '%"></i></div>') +
        stat('clock', 'Tiempo entrenado', mins >= 60 ? IT.fmtNum(mins / 60) : mins, mins >= 60 ? 'h' : 'min', 'Esta semana') +
        stat('scale', 'Peso corporal', bw ? IT.fmtNum(bw.weight) : '—', bw ? 'kg' : '', bw ? 'Registrado el ' + IT.fmtDate(bw.date, { day: 'numeric', month: 'short' }) : 'Sin registros') +
        stat('target', 'Peso objetivo', target ? IT.fmtNum(target) : '—', target ? 'kg' : '', diff == null ? 'Defínelo en tu perfil' : (diff === 0 ? 'Objetivo alcanzado' : Math.abs(diff) + ' kg ' + (diff > 0 ? 'por perder' : 'por ganar'))) +
      '</div>' +

      '<div class="grid-2">' +
        '<section class="card"><div class="card-title"><h2>Actividad semanal</h2><span class="muted">minutos por día</span></div><div class="chart" id="ch-week"></div></section>' +
        '<section class="card"><div class="card-title"><h2>Último entrenamiento</h2>' + (last ? '<a class="btn btn-ghost btn-sm" href="#/workouts">Ver todos</a>' : '') + '</div>' + lastWorkout(last) + '</section>' +
      '</div>' +

      '<div class="grid-2">' +
        '<section class="card"><div class="card-title"><h2>Evolución del peso</h2><a class="btn btn-ghost btn-sm" href="#/progress">Registrar</a></div><div class="chart" id="ch-weight"></div></section>' +
        '<section class="card"><div class="card-title"><h2>Resumen de progresión</h2></div>' + progression(week, vol, volNote, all) + '</section>' +
      '</div>';

    // Gráfica de minutos por día de la semana actual
    const labels = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
    IT.charts.bar(IT.$('#ch-week', c), labels.map((l, i) => {
      const iso = IT.toISO(IT.addDays(weekStart, i));
      return { label: l, value: week.filter(w => w.date === iso).reduce((a, w) => a + (w.duration || 0), 0) };
    }), { unit: 'min', label: 'Minutos entrenados por día', empty: 'Aún no has entrenado esta semana' });

    const bodyList = IT.db.body.all().filter(b => b.weight != null).sort((a, b) => a.date.localeCompare(b.date)).slice(-12);
    IT.charts.line(IT.$('#ch-weight', c), bodyList.map(b => ({ label: IT.fmtDate(b.date, { day: 'numeric', month: 'short' }), value: b.weight })), { unit: 'kg', label: 'Evolución del peso corporal' });

    c.onclick = e => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      if (b.dataset.act === 'profile') this.profile();
      if (b.dataset.act === 'demo') { IT.seedDemo(); IT.toast('Datos de ejemplo cargados'); IT.app.refresh(); }
    };

    function stat(icon, label, value, unit, note) {
      return '<div class="card stat hoverable"><div class="stat-icon">' + IT.icon(icon) + '</div><div style="flex:1;min-width:0">' +
        '<p class="stat-label">' + label + '</p><p class="stat-value">' + value + (unit ? '<small>' + unit + '</small>' : '') + '</p>' +
        '<div class="stat-note">' + note + '</div></div></div>';
    }
    function lastWorkout(w) {
      if (!w) return '<div class="empty" style="padding:28px 12px"><p style="margin:0 0 14px">Todavía no has registrado ningún entrenamiento.</p><a class="btn btn-primary btn-sm" href="#/train">Empezar ahora</a></div>';
      const exs = (w.exercises || []).slice(0, 4).map(e => '<li><span>' + IT.esc(e.name) + '</span><span>' + A.validSets(e).length + ' series</span></li>').join('');
      return '<h3>' + IT.esc(w.name) + '</h3><p class="muted" style="margin:4px 0 14px">' + IT.fmtDate(w.date) + ' · <span class="badge">' + IT.esc(w.muscle) + '</span></p>' +
        '<div class="workout-meta" style="margin-bottom:14px"><span><b>' + IT.fmtDur(w.duration || 0) + '</b></span><span><b>' + IT.fmtNum(A.volume(w)) + '</b> kg de volumen</span></div>' +
        '<ul class="ex-list">' + exs + '</ul>';
    }
    function progression(week, vol, volNote, all) {
      const prs = Object.values(A.prs(all.slice().reverse()));
      const limit = IT.toISO(IT.addDays(new Date(), -30));
      const recent = prs.filter(p => p.date >= limit);
      const top = recent.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
      return '<div class="stat-label">Volumen esta semana</div><p class="stat-value">' + IT.fmtNum(vol) + '<small>kg</small></p><p class="stat-note" style="margin-bottom:16px">' + volNote + '</p>' +
        '<div class="stat-label" style="margin-bottom:8px">Récords personales (30 días)</div>' +
        (top.length ? '<ul class="pr-list">' + top.map(p => '<li>' + IT.icon('trophy', 18) + '<span>' + IT.esc(p.name) + ' · ' + IT.fmtNum(p.weight) + ' kg × ' + p.reps + '</span></li>').join('') + '</ul>' : '<p class="muted">Aún no hay récords recientes.</p>');
    }
  },

  profile() {
    const s = IT.settings.get();
    const m = IT.modal.open({
      title: 'Tu perfil',
      html: '<form id="pf" novalidate>' +
        '<div class="field"><label for="pf-name">Nombre</label><input type="text" id="pf-name" maxlength="30" value="' + IT.esc(s.name) + '" placeholder="Tu nombre"></div>' +
        '<div class="field"><label for="pf-goal">Objetivo físico</label><select id="pf-goal">' + IT.GOALS.map(g => '<option' + (g === s.goal ? ' selected' : '') + '>' + g + '</option>').join('') + '</select></div>' +
        '<div class="grid-fields"><div class="field"><label for="pf-tw">Peso objetivo (kg)</label><input type="number" id="pf-tw" step="0.1" min="20" max="300" value="' + (s.targetWeight || '') + '"></div>' +
        '<div class="field"><label for="pf-wg">Entrenos por semana</label><input type="number" id="pf-wg" min="1" max="14" value="' + (s.weeklyGoal || 4) + '"></div></div>' +
        '<p class="form-error" role="alert"></p>' +
        '<div class="form-actions"><button type="submit" class="btn btn-primary">Guardar</button></div></form>' +
        '<hr style="border:none;border-top:1px solid var(--border);margin:20px 0">' +
        '<p class="field-label" style="margin-bottom:10px">Datos</p>' +
        '<div class="head-actions"><button class="btn btn-ghost btn-sm" data-act="demo">Cargar datos de ejemplo</button>' +
        '<button class="btn btn-danger btn-sm" data-act="wipe">Borrar todos mis datos</button></div>'
    });
    const err = IT.$('.form-error', m.body);
    IT.$('#pf', m.body).onsubmit = e => {
      e.preventDefault();
      const tw = IT.num(IT.$('#pf-tw', m.body).value), wg = IT.num(IT.$('#pf-wg', m.body).value);
      if (tw != null && (tw < 20 || tw > 300)) { err.textContent = 'El peso objetivo debe estar entre 20 y 300 kg.'; return; }
      if (wg == null || wg < 1 || wg > 14) { err.textContent = 'Indica entre 1 y 14 entrenamientos por semana.'; return; }
      IT.settings.set({ name: IT.$('#pf-name', m.body).value.trim(), goal: IT.$('#pf-goal', m.body).value, targetWeight: tw, weeklyGoal: Math.round(wg) });
      IT.toast('Perfil guardado'); m.close(); IT.app.refresh();
    };
    m.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      if (b.dataset.act === 'demo') {
        if (IT.db.workouts.all().length && !(await IT.modal.confirm('Esto reemplazará tus entrenamientos y registros corporales actuales por datos de ejemplo. ¿Continuar?', 'Reemplazar'))) return;
        IT.seedDemo(); IT.toast('Datos de ejemplo cargados'); m.close(); IT.app.refresh();
      }
      if (b.dataset.act === 'wipe') {
        if (!(await IT.modal.confirm('Se borrarán todos tus entrenamientos, rutinas, medidas y fotos. No se puede deshacer.', 'Borrar todo'))) return;
        IT.store.clearAll(); IT.toast('Datos borrados', 'info'); m.close(); IT.app.refresh();
      }
    });
  }
};
