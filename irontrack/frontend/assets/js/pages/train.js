/*
 * Modo entrenamiento: pensado para usarse con una mano en el móvil.
 * La sesión en curso se guarda en localStorage ('session'), así no se pierde si recargas la página.
 */
IT.pages.train = {
  timer: null,
  wakeLock: null,
  DEFAULT_REST: 90,

  render(c) {
    this.c = c;
    const s = IT.store.get('session', null);
    if (s && s.exercises) this.active(); else this.picker();
  },

  destroy() {
    clearInterval(this.timer); this.timer = null;
    if (this.wakeLock) { try { this.wakeLock.release(); } catch (e) { /* nada */ } this.wakeLock = null; }
  },

  /* ---------- Pantalla de selección ---------- */
  picker() {
    this.destroy();
    const c = this.c;
    const routines = IT.db.routines.all().sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0));
    const pick = IT.store.get('trainPick', null);
    IT.store.remove('trainPick');
    let rid = pick && routines.some(r => r.id === pick.routineId) ? pick.routineId : (routines[0] ? routines[0].id : '');
    let day = pick && pick.routineId === rid ? pick.day : 0;

    c.innerHTML =
      '<header class="page-head"><div><p class="eyebrow">Modo entrenamiento</p><h1>Entrenar</h1><p class="sub">Elige una rutina o empieza un entrenamiento libre.</p></div></header>' +
      '<section class="card" style="max-width:560px"><div class="field"><label for="t-r">Rutina</label><select id="t-r"><option value="">Entrenamiento libre</option>' +
      routines.map(r => '<option value="' + r.id + '"' + (r.id === rid ? ' selected' : '') + '>' + (r.fav ? '★ ' : '') + IT.esc(r.name) + '</option>').join('') + '</select></div>' +
      '<div class="field" id="t-day-wrap"><label for="t-d">Día</label><select id="t-d"></select></div>' +
      '<div id="t-preview" class="hint"></div>' +
      '<button class="btn btn-primary btn-lg btn-block" id="t-start">' + IT.icon('play', 20) + ' Comenzar entrenamiento</button></section>' +
      (routines.length ? '' : '<p class="muted" style="margin-top:16px">Aún no tienes rutinas. Puedes <a href="#/routines" style="color:var(--accent)">crear una</a> o entrenar en modo libre.</p>');

    const selR = IT.$('#t-r', c), selD = IT.$('#t-d', c), prev = IT.$('#t-preview', c), wrap = IT.$('#t-day-wrap', c);
    const paintDays = () => {
      const r = IT.db.routines.get(selR.value);
      wrap.style.display = r ? '' : 'none';
      if (!r) { prev.textContent = 'Añadirás los ejercicios sobre la marcha.'; return; }
      selD.innerHTML = r.days.map((d, i) => '<option value="' + i + '"' + (i === day ? ' selected' : '') + '>' + IT.esc(d.name) + '</option>').join('');
      paintPrev();
    };
    const paintPrev = () => {
      const r = IT.db.routines.get(selR.value);
      if (!r) return;
      const d = r.days[Number(selD.value)];
      prev.innerHTML = d.items.map(i => IT.esc(IT.exById(i.exId).name) + ' <span class="muted">' + i.sets + '×' + i.reps + '</span>').join('<br>');
    };
    selR.onchange = () => { day = 0; paintDays(); };
    selD.onchange = () => { day = Number(selD.value); paintPrev(); };
    paintDays();

    IT.$('#t-start', c).onclick = () => {
      const r = IT.db.routines.get(selR.value);
      this.start(r, r ? Number(selD.value) : 0);
    };
  },

  newSet(exId, def) {
    const last = IT.analytics.last(exId);
    return { weight: last ? last.weight : 0, reps: last ? last.reps : def, done: false };
  },

  start(routine, dayIdx) {
    let name = 'Entrenamiento libre', exercises = [];
    if (routine) {
      const d = routine.days[dayIdx];
      name = d.name;
      exercises = d.items.map(it => {
        const ex = IT.exById(it.exId);
        return { exId: ex.id, name: ex.name, muscle: ex.muscle, rest: it.rest || this.DEFAULT_REST, range: it.range || '', priority: !!it.priority, sets: Array.from({ length: it.sets }, () => this.newSet(ex.id, it.reps)) };
      });
    }
    IT.store.set('session', { name: name, startedAt: Date.now(), cur: 0, exercises: exercises, restEnd: null, restTotal: 0 });
    this.active();
  },

  /* ---------- Entrenamiento en curso ---------- */
  active() {
    const c = this.c;
    let S = IT.store.get('session');
    const save = () => IT.store.set('session', S);
    this.destroy();

    // Mantener la pantalla encendida mientras entrenas (si el navegador lo permite)
    if (navigator.wakeLock && navigator.wakeLock.request) {
      navigator.wakeLock.request('screen').then(l => { this.wakeLock = l; }).catch(() => {});
    }

    c.innerHTML =
      '<div class="card train-top"><div><p class="eyebrow" id="tr-name"></p><div class="train-clock" id="tr-clock" role="timer" aria-label="Tiempo de entrenamiento">0:00</div></div>' +
      '<button class="btn btn-ghost" data-act="finish">' + IT.icon('check', 18) + ' Finalizar</button></div>' +
      '<div class="ex-dots" id="tr-dots" role="tablist" aria-label="Ejercicios"></div>' +
      '<section class="card train-ex" id="tr-ex"></section>' +
      '<div id="tr-rest"></div>' +
      '<div class="train-nav"><button class="btn btn-ghost btn-lg" data-act="prev">' + IT.icon('left', 18) + ' Anterior</button>' +
      '<button class="btn btn-primary btn-lg" data-act="next">Siguiente ' + IT.icon('right', 18) + '</button></div>' +
      '<button class="btn btn-ghost btn-block" style="margin-top:12px" data-act="addex">' + IT.icon('plus', 18) + ' Añadir ejercicio</button>' +
      '<button class="btn btn-danger btn-block" style="margin-top:12px" data-act="cancel">Descartar entrenamiento</button>';

    IT.$('#tr-name', c).textContent = S.name;
    const paintDots = () => {
      IT.$('#tr-dots', c).innerHTML = S.exercises.map((e, i) => {
        const done = e.sets.length && e.sets.every(s => s.done);
        return '<button class="ex-dot' + (i === S.cur ? ' active' : '') + (done ? ' done' : '') + '" data-act="goto" data-i="' + i + '" role="tab" aria-selected="' + (i === S.cur) + '" aria-label="Ejercicio ' + (i + 1) + ': ' + IT.esc(e.name) + '">' + (done ? IT.icon('check', 16) : i + 1) + '</button>';
      }).join('');
    };

    const paintEx = () => {
      const box = IT.$('#tr-ex', c);
      const e = S.exercises[S.cur];
      if (!e) {
        box.innerHTML = '<div class="empty" style="border:none"><h3>Sin ejercicios</h3><p>Añade tu primer ejercicio para empezar a registrar series.</p></div>';
        return;
      }
      const last = IT.analytics.last(e.exId);
      box.innerHTML =
        '<div class="train-ex-top">' + IT.exAnim(IT.exById(e.exId) || { id: e.exId, name: e.name }, 'mini') +
        '<div><span class="badge">' + IT.esc(e.muscle) + '</span><h2>' + IT.esc(e.name) + '</h2>' +
        '<button class="btn btn-ghost btn-sm" data-act="technique">' + IT.icon('book', 16) + ' Ver técnica</button></div></div>' +
        '<p class="hint">' + (e.range ? 'Objetivo: ' + IT.esc(e.range) + (/s$/.test(e.range) ? '' : ' reps') + ' · ' : '') + (last ? 'Última vez: ' + IT.fmtNum(last.weight) + ' kg × ' + last.reps : 'Primera vez que registras este ejercicio') + ' · Ejercicio ' + (S.cur + 1) + ' de ' + S.exercises.length + '</p>' +
        '<div class="set-head"><span>#</span><span>Peso (kg)</span><span>Reps</span><span></span></div>' +
        e.sets.map((s, i) => '<div class="set-row' + (s.done ? ' done' : '') + '" data-i="' + i + '"><span class="set-n">' + (i + 1) + '</span>' +
          '<input type="number" inputmode="decimal" step="0.5" min="0" data-f="weight" value="' + s.weight + '" aria-label="Peso de la serie ' + (i + 1) + '">' +
          '<input type="number" inputmode="numeric" min="0" max="100" data-f="reps" value="' + s.reps + '" aria-label="Repeticiones de la serie ' + (i + 1) + '">' +
          '<button class="set-check" data-act="toggle" aria-pressed="' + s.done + '" aria-label="Marcar serie ' + (i + 1) + ' como completada">' + IT.icon('check', 26) + '</button></div>').join('') +
        '<div class="set-tools"><button class="btn btn-ghost btn-sm" data-act="addset">' + IT.icon('plus', 16) + ' Serie</button>' +
        '<button class="btn btn-ghost btn-sm" data-act="rmset"' + (e.sets.length <= 1 ? ' disabled' : '') + '>' + IT.icon('minus', 16) + ' Serie</button>' +
        '<span style="flex:1"></span><span class="muted" style="align-self:center;font-size:13px">Descanso ' + e.rest + ' s</span>' +
        '<button class="icon-btn" data-act="restminus" aria-label="Menos descanso">' + IT.icon('minus', 16) + '</button>' +
        '<button class="icon-btn" data-act="restplus" aria-label="Más descanso">' + IT.icon('plus', 16) + '</button></div>';
    };

    const paintRest = () => {
      const box = IT.$('#tr-rest', c);
      if (!S.restEnd) { box.innerHTML = ''; return; }
      box.innerHTML = '<div class="rest-panel" role="status"><div><div class="stat-label">Descanso</div><div class="time" id="tr-rest-t">0:00</div><div class="bar"><i id="tr-rest-b" style="width:100%"></i></div></div>' +
        '<div class="rest-btns"><button class="btn btn-ghost" data-act="rest-15" aria-label="Quitar 15 segundos">−15</button>' +
        '<button class="btn btn-ghost" data-act="rest+15" aria-label="Añadir 15 segundos">+15</button>' +
        '<button class="btn btn-primary" data-act="rest-skip">Saltar</button></div></div>';
    };

    const full = () => { paintDots(); paintEx(); paintRest(); };

    const tick = () => {
      IT.$('#tr-clock', c).textContent = IT.fmtClock((Date.now() - S.startedAt) / 1000);
      if (S.restEnd) {
        const left = (S.restEnd - Date.now()) / 1000;
        if (left <= 0) {
          S.restEnd = null; save(); paintRest(); this.alarm();
        } else {
          const t = IT.$('#tr-rest-t', c), b = IT.$('#tr-rest-b', c);
          if (t) t.textContent = IT.fmtClock(Math.ceil(left));
          if (b) b.style.width = Math.max(0, Math.min(100, (left / S.restTotal) * 100)) + '%';
        }
      }
    };

    // Lee los inputs visibles y los guarda en la sesión
    const readInputs = () => {
      const e = S.exercises[S.cur];
      if (!e) return;
      IT.$$('.set-row', c).forEach(row => {
        const s = e.sets[Number(row.dataset.i)];
        if (!s) return;
        s.weight = IT.num(IT.$('[data-f=weight]', row).value) || 0;
        s.reps = Math.round(IT.num(IT.$('[data-f=reps]', row).value) || 0);
      });
      save();
    };

    c.oninput = e => { if (e.target.matches('.set-row input')) readInputs(); };
    c.onclick = async e => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const act = b.dataset.act, ex = S.exercises[S.cur];
      readInputs();

      if (act === 'toggle' && ex) {
        const i = Number(b.closest('.set-row').dataset.i), s = ex.sets[i];
        s.done = !s.done;
        if (s.done) {
          S.restEnd = Date.now() + ex.rest * 1000; S.restTotal = ex.rest;
          if (navigator.vibrate) navigator.vibrate(30);
        } else { S.restEnd = null; }
        save(); full(); tick();
      }
      else if (act === 'technique' && ex) { IT.pages.exercises.detail(ex.exId); }
      else if (act === 'addset' && ex) { const l = ex.sets[ex.sets.length - 1]; ex.sets.push({ weight: l ? l.weight : 0, reps: l ? l.reps : 10, done: false }); save(); paintEx(); paintDots(); }
      else if (act === 'rmset' && ex && ex.sets.length > 1) { ex.sets.pop(); save(); paintEx(); paintDots(); }
      else if (act === 'restplus' && ex) { ex.rest = Math.min(600, ex.rest + 15); save(); paintEx(); }
      else if (act === 'restminus' && ex) { ex.rest = Math.max(15, ex.rest - 15); save(); paintEx(); }
      else if (act === 'rest-15' || act === 'rest+15') {
        if (S.restEnd) { const d = act === 'rest+15' ? 15000 : -15000; S.restEnd += d; S.restTotal = Math.max(1, S.restTotal + d / 1000); save(); tick(); }
      }
      else if (act === 'rest-skip') { S.restEnd = null; save(); paintRest(); }
      else if (act === 'goto') { S.cur = Number(b.dataset.i); save(); full(); tick(); }
      else if (act === 'prev') { if (S.cur > 0) { S.cur--; save(); full(); tick(); window.scrollTo({ top: 0, behavior: 'smooth' }); } }
      else if (act === 'next') {
        if (S.cur < S.exercises.length - 1) { S.cur++; save(); full(); tick(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
        else IT.toast('Es el último ejercicio. Pulsa Finalizar cuando termines.', 'info');
      }
      else if (act === 'addex') {
        this.addExercise(exId => {
          const x = IT.exById(exId);
          S.exercises.push({ exId: x.id, name: x.name, muscle: x.muscle, rest: this.DEFAULT_REST, sets: Array.from({ length: x.defSets }, () => this.newSet(x.id, x.defReps)) });
          S.cur = S.exercises.length - 1; save(); full(); tick();
        });
      }
      else if (act === 'cancel') {
        if (await IT.modal.confirm('¿Descartar este entrenamiento? Se perderán las series registradas.', 'Descartar')) {
          IT.store.remove('session'); IT.app.refresh();
        }
      }
      else if (act === 'finish') this.finish(S);
    };

    full(); tick();
    this.timer = setInterval(tick, 500);
  },

  addExercise(cb) {
    const m = IT.modal.open({
      title: 'Añadir ejercicio',
      html: '<div class="field"><label for="ae-s">Ejercicio</label><select id="ae-s">' + IT.exOptions() + '</select></div>' +
        '<div class="form-actions"><button class="btn btn-ghost" data-close>Cancelar</button><button class="btn btn-primary" id="ae-ok">Añadir</button></div>'
    });
    IT.$('#ae-ok', m.body).onclick = () => { cb(IT.$('#ae-s', m.body).value); m.close(); };
  },

  alarm() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = new Ctx(), o = ctx.createOscillator(), g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination); o.frequency.value = 880; g.gain.value = 0.15;
      o.start(); setTimeout(() => { o.stop(); ctx.close(); }, 350);
    } catch (e) { /* sin audio */ }
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    IT.toast('Descanso terminado. A por la siguiente serie.', 'info');
  },

  /* ---------- Finalizar y resumen ---------- */
  async finish(S) {
    const A = IT.analytics;
    const done = S.exercises
      .map(e => ({ exId: e.exId, name: e.name, muscle: e.muscle, sets: e.sets.filter(s => s.done && s.reps > 0).map(s => ({ reps: s.reps, weight: s.weight, rest: e.rest, done: true })) }))
      .filter(e => e.sets.length);

    if (!done.length) {
      if (await IT.modal.confirm('No has completado ninguna serie. ¿Salir sin guardar el entrenamiento?', 'Salir sin guardar')) { IT.store.remove('session'); IT.app.refresh(); }
      return;
    }

    const before = A.prs();
    const minutes = Math.max(1, Math.round((Date.now() - S.startedAt) / 60000));
    const groups = Array.from(new Set(done.map(e => e.muscle)));
    const workout = {
      name: S.name, muscle: groups.length === 1 ? groups[0] : (groups.length > 2 ? 'Cuerpo completo' : groups[0]),
      date: IT.today(), duration: minutes, notes: '',
      exercises: done.map(e => ({ exId: e.exId, name: e.name, sets: e.sets }))
    };
    if (!IT.db.workouts.add(workout)) return;

    // Récords nuevos: mayor peso que el máximo anterior
    const newPrs = [];
    workout.exercises.forEach(e => {
      const top = e.sets.reduce((a, s) => Math.max(a, s.weight), 0);
      const old = before[e.exId];
      if (top > 0 && old && top > old.weight) newPrs.push({ name: e.name, weight: top });
    });

    IT.store.remove('session');
    this.destroy();

    const m = IT.modal.open({
      title: 'Entrenamiento completado',
      html: '<div class="summary-grid"><div><b>' + IT.fmtDur(minutes) + '</b><span>Duración</span></div><div><b>' + A.setCount(workout) + '</b><span>Series</span></div><div><b>' + IT.fmtNum(A.volume(workout)) + '</b><span>Volumen (kg)</span></div></div>' +
        (newPrs.length ? '<p class="field-label" style="margin-bottom:8px">Nuevos récords</p><ul class="pr-list">' + newPrs.map(p => '<li>' + IT.icon('trophy', 18) + '<span>' + IT.esc(p.name) + ' · ' + IT.fmtNum(p.weight) + ' kg</span></li>').join('') + '</ul>' : '') +
        '<ul class="ex-list" style="margin-bottom:20px">' + workout.exercises.map(e => '<li><span>' + IT.esc(e.name) + '</span><span>' + e.sets.length + ' series · máx ' + IT.fmtNum(Math.max.apply(null, e.sets.map(s => s.weight))) + ' kg</span></li>').join('') + '</ul>' +
        '<div class="form-actions"><button class="btn btn-ghost" data-close>Cerrar</button><a class="btn btn-primary" href="#/workouts" data-close>Ver historial</a></div>',
      onClose: () => IT.app.refresh()
    });
    IT.toast('Entrenamiento guardado');
    return m;
  }
};
