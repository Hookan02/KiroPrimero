IT.pages.stats = {
  exId: '',

  render(c) {
    this.c = c;
    const A = IT.analytics;
    const all = A.sortedWorkouts();

    if (!all.length) {
      c.innerHTML = '<header class="page-head"><div><p class="eyebrow">Rendimiento</p><h1>Estadísticas</h1></div></header>' +
        '<div class="empty"><h3>Aún no hay datos</h3><p>Registra entrenamientos para ver tu volumen, fuerza, frecuencia y récords. También puedes cargar datos de ejemplo.</p>' +
        '<div class="head-actions" style="justify-content:center"><a class="btn btn-primary" href="#/train">Entrenar ahora</a><button class="btn btn-ghost" data-demo>Cargar datos de ejemplo</button></div></div>';
      c.onclick = e => { if (e.target.closest('[data-demo]')) { IT.seedDemo(); IT.toast('Datos de ejemplo cargados'); IT.app.refresh(); } };
      return;
    }

    const totalVol = all.reduce((a, w) => a + A.volume(w), 0);
    const totalMin = all.reduce((a, w) => a + (w.duration || 0), 0);
    const prs = Object.values(A.prs(all)).sort((a, b) => b.date.localeCompare(a.date));

    // Ejercicios más realizados (por número de series) y grupos musculares (series)
    const exCount = {}, muscleCount = {};
    all.forEach(w => (w.exercises || []).forEach(e => {
      const n = A.validSets(e).length;
      exCount[e.name] = (exCount[e.name] || 0) + n;
      const ex = IT.exById(e.exId);
      const mu = ex ? ex.muscle : w.muscle;
      muscleCount[mu] = (muscleCount[mu] || 0) + n;
    }));
    const topEx = Object.keys(exCount).map(k => ({ label: k, value: exCount[k] })).sort((a, b) => b.value - a.value).slice(0, 6);
    const muscles = Object.keys(muscleCount).map(k => ({ label: k, value: muscleCount[k] })).sort((a, b) => b.value - a.value);

    const trained = Array.from(new Set(all.flatMap(w => (w.exercises || []).map(e => e.exId)))).map(IT.exById).filter(Boolean);
    if (!this.exId || !trained.some(e => e.id === this.exId)) this.exId = (topEx[0] && IT.exByName(topEx[0].label) ? IT.exByName(topEx[0].label).id : trained[0].id);

    const weeks = A.weeks(8);
    const perWeek = all.length / Math.max(1, Math.ceil((IT.parseDate(all[all.length - 1].date) - IT.parseDate(all[0].date)) / (7 * 86400000)) || 1);

    c.innerHTML =
      '<header class="page-head"><div><p class="eyebrow">Rendimiento</p><h1>Estadísticas</h1></div></header>' +
      '<div class="stat-grid">' +
        stat('dumbbell', 'Entrenamientos totales', all.length, '', 'Desde ' + IT.fmtDate(all[0].date, { day: 'numeric', month: 'short', year: 'numeric' })) +
        stat('flame', 'Volumen total', IT.fmtNum(totalVol / 1000), 't', 'Peso total levantado') +
        stat('clock', 'Tiempo total', IT.fmtNum(totalMin / 60), 'h', 'Media ' + IT.fmtDur(totalMin / all.length) + ' por sesión') +
        stat('trophy', 'Récords personales', prs.length, '', 'Frecuencia media: ' + IT.fmtNum(perWeek) + ' / semana') +
      '</div>' +
      '<div class="grid-2">' +
        '<section class="card"><div class="card-title"><h2>Entrenamientos semanales</h2><span class="muted">últimas 8 semanas</span></div><div class="chart" id="s-weeks"></div></section>' +
        '<section class="card"><div class="card-title"><h2>Volumen semanal</h2><span class="muted">kg</span></div><div class="chart" id="s-vol"></div></section>' +
      '</div>' +
      '<section class="card" style="margin-bottom:16px"><div class="card-title"><h2>Evolución de fuerza</h2>' +
        '<select id="s-ex" class="select-sm" aria-label="Ejercicio">' + trained.map(e => '<option value="' + e.id + '"' + (e.id === this.exId ? ' selected' : '') + '>' + IT.esc(e.name) + '</option>').join('') + '</select></div>' +
        '<div class="chart" id="s-str"></div></section>' +
      '<div class="grid-2">' +
        '<section class="card"><div class="card-title"><h2>Ejercicios más realizados</h2><span class="muted">series</span></div><div id="s-top"></div></section>' +
        '<section class="card"><div class="card-title"><h2>Grupos musculares</h2><span class="muted">series</span></div><div id="s-mus"></div></section>' +
      '</div>' +
      '<div class="grid-2">' +
        '<section class="card"><div class="card-title"><h2>Frecuencia</h2><span class="muted">últimas 12 semanas</span></div><div class="heat" id="s-heat" aria-label="Mapa de días entrenados"></div>' +
          '<div class="heat-legend"><span>Menos</span><span>Más</span></div></section>' +
        '<section class="card"><div class="card-title"><h2>Récords personales</h2></div><div class="table-wrap" style="max-height:320px;overflow:auto"><table><thead><tr><th>Ejercicio</th><th>Marca</th><th>Fecha</th></tr></thead><tbody>' +
          prs.slice(0, 12).map(p => '<tr><td>' + IT.esc(p.name) + '</td><td><b>' + IT.fmtNum(p.weight) + ' kg</b> × ' + p.reps + '</td><td class="muted">' + IT.fmtDate(p.date, { day: 'numeric', month: 'short' }) + '</td></tr>').join('') + '</tbody></table></div></section>' +
      '</div>';

    IT.charts.bar(IT.$('#s-weeks', c), weeks.map(w => ({ label: w.label, value: w.workouts.length })), { unit: 'entrenos', label: 'Entrenamientos por semana' });
    IT.charts.bar(IT.$('#s-vol', c), weeks.map(w => ({ label: w.label, value: Math.round(w.workouts.reduce((a, x) => a + A.volume(x), 0)) })), { unit: 'kg', label: 'Volumen semanal' });
    IT.charts.hbar(IT.$('#s-top', c), topEx);
    IT.charts.hbar(IT.$('#s-mus', c), muscles);
    this.strength();
    this.heat(all);

    IT.$('#s-ex', c).onchange = e => { this.exId = e.target.value; this.strength(); };

    function stat(icon, label, value, unit, note) {
      return '<div class="card stat hoverable"><div class="stat-icon">' + IT.icon(icon) + '</div><div style="min-width:0"><p class="stat-label">' + label + '</p>' +
        '<p class="stat-value">' + value + (unit ? '<small>' + unit + '</small>' : '') + '</p><div class="stat-note">' + note + '</div></div></div>';
    }
  },

  strength() {
    const h = IT.analytics.history(this.exId);
    IT.charts.line(IT.$('#s-str', this.c), h.map(x => ({ label: IT.fmtDate(x.date, { day: 'numeric', month: 'short' }), value: x.weight })), { unit: 'kg', label: 'Peso máximo por sesión', empty: 'Entrena este ejercicio al menos dos veces para ver la evolución.' });
  },

  // Mapa de calor: 12 semanas x 7 días (columnas = semanas)
  heat(all) {
    const counts = {};
    all.forEach(w => { counts[w.date] = (counts[w.date] || 0) + 1; });
    const start = IT.addDays(IT.startOfWeek(new Date()), -7 * 11);
    let html = '';
    for (let i = 0; i < 84; i++) {
      const d = IT.addDays(start, i), iso = IT.toISO(d), n = counts[iso] || 0;
      const future = d > new Date();
      html += '<i class="' + (n >= 3 ? 'l3' : n === 2 ? 'l2' : n === 1 ? 'l1' : '') + '" style="' + (future ? 'opacity:.3' : '') + '" title="' + IT.fmtDate(iso) + ': ' + n + (n === 1 ? ' entrenamiento' : ' entrenamientos') + '"></i>';
    }
    IT.$('#s-heat', this.c).innerHTML = html;
  }
};
