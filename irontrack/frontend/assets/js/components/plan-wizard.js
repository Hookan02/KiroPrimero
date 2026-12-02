/*
 * Asistente para crear un plan: objetivo -> nivel -> horario y material -> prioridad -> vista previa.
 * El plan se guarda como una rutina normal (se puede editar y usar en el modo Entrenar).
 */
IT.planWizard = {
  open(onDone) {
    const S = { step: 0, goal: null, level: null, days: 4, minutes: 60, equip: 'gym', focus: [], plan: null, name: '' };
    const TOTAL = 5;
    const P = IT.planner;
    // Atajos de enfoque: rellenan las zonas por ti. "Equilibrado" no prioriza ninguna.
    const PRESETS = [
      { id: 'gp', label: 'Glúteos y piernas', zones: ['Glúteos', 'Piernas'] },
      { id: 'torso', label: 'Pecho y espalda', zones: ['Pecho', 'Espalda'] },
      { id: 'brazos', label: 'Brazos', zones: ['Bíceps', 'Tríceps'] },
      { id: 'hombros', label: 'Hombros y abdomen', zones: ['Hombros', 'Abdomen'] },
      { id: 'core', label: 'Abdomen y core', zones: ['Abdomen'] },
      { id: 'eq', label: 'Equilibrado (todo por igual)', zones: [] }
    ];
    const m = IT.modal.open({ title: 'Crear plan con asistente', wide: true, html: '<div id="pw"></div>' });
    const box = IT.$('#pw', m.body);

    const opt = (group, value, title, desc, active) =>
      '<button type="button" class="opt' + (active ? ' active' : '') + '" data-group="' + group + '" data-value="' + value + '" aria-pressed="' + !!active + '"><b>' + title + '</b><span>' + desc + '</span></button>';
    const chip = (group, value, label, active) =>
      '<button type="button" class="chip' + (active ? ' active' : '') + '" data-group="' + group + '" data-value="' + value + '" aria-pressed="' + !!active + '">' + label + '</button>';

    function body() {
      if (S.step === 0) {
        return '<h3 class="pw-q">¿Cuál es tu objetivo?</h3><div class="opt-grid">' +
          Object.keys(P.GOALS).map(k => opt('goal', k, P.GOALS[k].label, P.GOALS[k].desc, S.goal === k)).join('') + '</div>';
      }
      if (S.step === 1) {
        return '<h3 class="pw-q">¿Qué nivel tienes?</h3><div class="opt-grid">' +
          opt('level', 'principiante', 'Principiante', 'Menos de 6 meses entrenando, o vuelves tras mucho tiempo.', S.level === 'principiante') +
          opt('level', 'intermedio', 'Intermedio', 'Entre 6 meses y 2 años entrenando con regularidad.', S.level === 'intermedio') +
          opt('level', 'avanzado', 'Avanzado', 'Más de 2 años de entrenamiento constante.', S.level === 'avanzado') + '</div>';
      }
      if (S.step === 2) {
        return '<h3 class="pw-q">¿Cuántos días puedes entrenar por semana?</h3><div class="chips">' +
          [2, 3, 4, 5, 6].map(d => chip('days', d, d + ' días', S.days === d)).join('') + '</div>' +
          (S.level === 'principiante' && S.days > 4 ? '<p class="hint" style="margin-top:10px">Siendo principiante, 3 o 4 días suelen ser suficientes para progresar y recuperarte bien.</p>' : '') +
          '<h3 class="pw-q" style="margin-top:22px">¿Cuánto tiempo tienes por sesión?</h3><div class="chips">' +
          [45, 60, 90].map(t => chip('minutes', t, t + ' min', S.minutes === t)).join('') + '</div>' +
          '<h3 class="pw-q" style="margin-top:22px">¿Dónde vas a entrenar?</h3><div class="opt-grid">' +
          opt('equip', 'gym', 'Gimnasio completo', 'Barras, máquinas, poleas y mancuernas.', S.equip === 'gym') +
          opt('equip', 'casa', 'En casa', 'Mancuernas y peso corporal, sin máquinas.', S.equip === 'casa') + '</div>';
      }
      if (S.step === 3) {
        const same = list => list.length === S.focus.length && list.every(x => S.focus.indexOf(x) !== -1);
        return '<h3 class="pw-q">¿Qué quieres trabajar con más intensidad?</h3>' +
          '<p class="hint">Las zonas que elijas se entrenan más veces por semana, con una serie extra y al principio de cada sesión.</p>' +
          '<p class="field-label" style="margin-bottom:8px">Atajos</p><div class="chips" style="margin-bottom:18px">' +
          PRESETS.map(p => chip('preset', p.id, p.label, same(p.zones))).join('') + '</div>' +
          '<p class="field-label" style="margin-bottom:8px">O elige tú hasta 2 zonas</p><div class="chips">' +
          Object.keys(P.FOCUS).map(k => chip('focus', k, k, S.focus.indexOf(k) !== -1)).join('') + '</div>';
      }
      const plan = S.plan;
      return '<h3 class="pw-q">Tu plan</h3>' +
        '<div class="field"><label for="pw-name">Nombre de la rutina</label><input type="text" id="pw-name" maxlength="50" value="' + IT.esc(S.name) + '"></div>' +
        '<div class="plan-days">' + plan.days.map(d =>
          '<section class="plan-day"><h4>' + IT.esc(d.name) + '</h4><ul class="ex-list">' + d.items.map(i => {
            const ex = IT.exById(i.exId);
            return '<li><span>' + IT.esc(ex.name) + (i.priority ? ' <span class="badge">Prioridad</span>' : '') + '</span><span>' + i.sets + ' × ' + i.range + '</span></li>';
          }).join('') + '</ul></section>').join('') + '</div>' +
        '<details><summary>Ver guía del plan</summary><ul class="guide-list">' + plan.guide.map(l => '<li>' + IT.esc(l) + '</li>').join('') + '</ul></details>' +
        '<p class="hint" style="margin-top:14px">Plan orientativo para personas sanas. Si estás embarazada o en posparto, o tienes lesiones o alguna condición médica, consúltalo con un profesional antes de empezar.</p>';
    }

    function paint() {
      const last = S.step === TOTAL - 1;
      box.innerHTML =
        '<div class="pw-progress"><span>Paso ' + (S.step + 1) + ' de ' + TOTAL + '</span><div class="bar"><i style="width:' + ((S.step + 1) / TOTAL) * 100 + '%"></i></div></div>' +
        body() +
        '<p class="form-error" role="alert"></p>' +
        '<div class="form-actions">' + (S.step > 0 ? '<button type="button" class="btn btn-ghost" data-nav="back">Atrás</button>' : '<button type="button" class="btn btn-ghost" data-close>Cancelar</button>') +
        (last ? '<button type="button" class="btn btn-ghost" data-nav="save">Guardar rutina</button><button type="button" class="btn btn-primary" data-nav="train">Guardar y entrenar</button>'
              : '<button type="button" class="btn btn-primary" data-nav="next">Siguiente</button>') + '</div>';
    }

    function generate() {
      S.plan = P.build({ goal: S.goal, level: S.level, days: S.days, minutes: S.minutes, equip: S.equip, focus: S.focus });
      if (!S.name) S.name = 'Plan ' + P.GOALS[S.goal].short.toLowerCase() + ' · ' + S.days + ' días';
    }

    function save(thenTrain) {
      const name = (IT.$('#pw-name', box).value || '').trim();
      if (!name) { IT.$('.form-error', box).textContent = 'Ponle un nombre a la rutina.'; return; }
      const routine = IT.db.routines.add({
        name: name, fav: false, guide: S.plan.guide,
        plan: { goal: S.goal, level: S.level, days: S.days, minutes: S.minutes, equip: S.equip, focus: S.focus },
        days: S.plan.days.map(d => ({ name: d.name, items: d.items.map(i => ({ exId: i.exId, sets: i.sets, reps: i.reps, rest: i.rest, range: i.range, priority: i.priority })) }))
      });
      if (!routine) return;
      IT.toast('Plan creado y guardado en Rutinas');
      m.close();
      if (thenTrain) { IT.store.set('trainPick', { routineId: routine.id, day: 0 }); IT.go('#/train'); }
      else if (onDone) onDone(routine);
    }

    box.addEventListener('click', e => {
      const err = IT.$('.form-error', box);
      const o = e.target.closest('[data-group]');
      if (o) {
        const g = o.dataset.group, v = o.dataset.value;
        if (g === 'goal' || g === 'level' || g === 'equip') S[g] = v;
        if (g === 'days' || g === 'minutes') S[g] = Number(v);
        if (g === 'preset') S.focus = PRESETS.filter(p => p.id === v)[0].zones.slice();
        if (g === 'focus') {
          if (v === '__none') S.focus = [];
          else if (S.focus.indexOf(v) !== -1) S.focus = S.focus.filter(x => x !== v);
          else if (S.focus.length < 2) S.focus.push(v);
          else { paint(); IT.$('.form-error', box).textContent = 'Puedes elegir como máximo 2 zonas. Quita una para elegir otra.'; return; }
        }
        paint();
        return;
      }
      const nav = e.target.closest('[data-nav]');
      if (!nav) return;
      const a = nav.dataset.nav;
      if (a === 'back') { if (S.step === TOTAL - 1) S.name = ''; S.step--; paint(); }
      if (a === 'next') {
        if (S.step === 0 && !S.goal) { err.textContent = 'Elige un objetivo para continuar.'; return; }
        if (S.step === 1 && !S.level) { err.textContent = 'Elige tu nivel para continuar.'; return; }
        S.step++;
        if (S.step === TOTAL - 1) generate();
        paint();
      }
      if (a === 'save') save(false);
      if (a === 'train') save(true);
    });

    paint();
    return m;
  }
};
