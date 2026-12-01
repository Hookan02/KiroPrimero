IT.pages.workouts = {
  filter: '',

  render(c) {
    this.c = c;
    const A = IT.analytics;
    const all = IT.db.workouts.all().sort((a, b) => b.date.localeCompare(a.date));
    const list = this.filter ? all.filter(w => w.muscle === this.filter) : all;

    c.innerHTML =
      '<header class="page-head"><div><p class="eyebrow">Historial</p><h1>Entrenamientos</h1></div>' +
      '<div class="head-actions"><select id="wf" class="select-sm" aria-label="Filtrar por grupo muscular"><option value="">Todos los grupos</option>' +
      IT.MUSCLES.concat(['Cuerpo completo']).map(m => '<option' + (m === this.filter ? ' selected' : '') + '>' + m + '</option>').join('') + '</select>' +
      '<button class="btn btn-primary" data-act="new">' + IT.icon('plus', 18) + ' Registrar</button></div></header>' +
      (list.length ? '<div class="stack">' + list.map(card).join('') + '</div>' :
        '<div class="empty"><h3>' + (all.length ? 'Sin resultados' : 'Aún no hay entrenamientos') + '</h3>' +
        '<p>' + (all.length ? 'No hay entrenamientos de ese grupo muscular.' : 'Registra uno manualmente o usa el modo Entrenar para anotarlo en tiempo real.') + '</p>' +
        '<button class="btn btn-primary" data-act="new">Registrar entrenamiento</button></div>');

    IT.$('#wf', c).onchange = e => { this.filter = e.target.value; this.render(c); };
    c.onclick = async e => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      if (b.dataset.act === 'new') this.form();
      if (b.dataset.act === 'del') {
        if (await IT.modal.confirm('¿Eliminar este entrenamiento? No se puede deshacer.')) {
          IT.db.workouts.remove(b.dataset.id); IT.toast('Entrenamiento eliminado', 'info'); this.render(c);
        }
      }
    };

    function card(w) {
      const sets = A.setCount(w);
      return '<article class="card hoverable"><div class="workout-main"><div><h3>' + IT.esc(w.name) + '</h3>' +
        '<p class="muted">' + IT.fmtDate(w.date) + ' · <span class="badge">' + IT.esc(w.muscle) + '</span></p></div>' +
        '<div class="workout-meta"><span><b>' + IT.fmtDur(w.duration || 0) + '</b></span><span><b>' + IT.fmtNum(A.volume(w)) + '</b> kg</span><span><b>' + sets + '</b> series</span>' +
        '<button class="icon-btn danger" data-act="del" data-id="' + w.id + '" aria-label="Eliminar entrenamiento ' + IT.esc(w.name) + '">' + IT.icon('trash', 18) + '</button></div></div>' +
        '<details><summary>Ver ejercicios</summary><ul class="ex-list">' +
        (w.exercises || []).map(e => '<li><span>' + IT.esc(e.name) + '</span><span>' +
          A.validSets(e).map(s => s.reps + '×' + IT.fmtNum(s.weight || 0) + 'kg').join(' · ') + '</span></li>').join('') +
        '</ul>' + (w.notes ? '<p class="note">' + IT.esc(w.notes) + '</p>' : '') + '</details></article>';
    }
  },

  form() {
    const block = () => '<div class="ex-block" data-ex><div class="ex-block-head"><select data-f="ex" aria-label="Ejercicio">' + IT.exOptions() + '</select>' +
      '<button type="button" class="icon-btn danger" data-rm aria-label="Quitar ejercicio">' + IT.icon('trash', 18) + '</button></div>' +
      '<div class="ex-fields"><label>Series<input type="number" data-f="sets" min="1" max="20" value="3"></label>' +
      '<label>Reps<input type="number" data-f="reps" min="1" max="100" value="10"></label>' +
      '<label>Peso (kg)<input type="number" data-f="weight" min="0" step="0.5" value="0"></label>' +
      '<label>Descanso (s)<input type="number" data-f="rest" min="0" max="600" step="5" value="90"></label></div></div>';

    const m = IT.modal.open({
      title: 'Registrar entrenamiento', wide: true,
      html: '<form id="wform" novalidate>' +
        '<div class="grid-fields"><div class="field" style="grid-column:span 2"><label for="w-name">Nombre</label><input type="text" id="w-name" maxlength="50" placeholder="Ej: Pecho y tríceps"></div>' +
        '<div class="field"><label for="w-muscle">Grupo muscular</label><select id="w-muscle">' + IT.MUSCLES.concat(['Cuerpo completo']).map(g => '<option>' + g + '</option>').join('') + '</select></div></div>' +
        '<div class="grid-fields"><div class="field"><label for="w-date">Fecha</label><input type="date" id="w-date" value="' + IT.today() + '" max="' + IT.today() + '"></div>' +
        '<div class="field"><label for="w-dur">Duración (min)</label><input type="number" id="w-dur" min="1" max="600" value="60"></div></div>' +
        '<p class="field-label" style="margin-bottom:8px">Ejercicios</p><div id="w-exs">' + block() + '</div>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-add style="margin-bottom:16px">' + IT.icon('plus', 16) + ' Añadir ejercicio</button>' +
        '<div class="field"><label for="w-notes">Notas personales</label><textarea id="w-notes" maxlength="500" placeholder="Sensaciones, molestias, ideas para la próxima vez..."></textarea></div>' +
        '<p class="form-error" role="alert"></p>' +
        '<div class="form-actions"><button type="button" class="btn btn-ghost" data-close>Cancelar</button><button type="submit" class="btn btn-primary">Guardar entrenamiento</button></div></form>'
    });

    const exs = IT.$('#w-exs', m.body), err = IT.$('.form-error', m.body);
    m.body.addEventListener('click', e => {
      if (e.target.closest('[data-add]')) exs.insertAdjacentHTML('beforeend', block());
      const rm = e.target.closest('[data-rm]');
      if (rm) { if (IT.$$('[data-ex]', exs).length > 1) rm.closest('[data-ex]').remove(); else err.textContent = 'Debe quedar al menos un ejercicio.'; }
    });

    IT.$('#wform', m.body).onsubmit = e => {
      e.preventDefault();
      const name = IT.$('#w-name', m.body).value.trim();
      const date = IT.$('#w-date', m.body).value;
      const dur = IT.num(IT.$('#w-dur', m.body).value);
      if (!name) { err.textContent = 'Ponle un nombre al entrenamiento.'; return; }
      if (!date) { err.textContent = 'Elige una fecha.'; return; }
      if (date > IT.today()) { err.textContent = 'La fecha no puede ser futura.'; return; }
      if (dur == null || dur < 1) { err.textContent = 'Indica la duración en minutos.'; return; }

      const exercises = [];
      for (const b of IT.$$('[data-ex]', exs)) {
        const g = f => IT.num(IT.$('[data-f=' + f + ']', b).value);
        const ex = IT.exById(IT.$('[data-f=ex]', b).value);
        const sets = g('sets'), reps = g('reps'), weight = g('weight'), rest = g('rest');
        if (!sets || sets < 1 || reps == null || reps < 1) { err.textContent = 'Revisa series y repeticiones de "' + ex.name + '": deben ser al menos 1.'; return; }
        if (weight == null || weight < 0) { err.textContent = 'El peso de "' + ex.name + '" no es válido.'; return; }
        exercises.push({
          exId: ex.id, name: ex.name,
          sets: Array.from({ length: Math.round(sets) }, () => ({ reps: Math.round(reps), weight: weight, rest: rest || 0, done: true }))
        });
      }
      const saved = IT.db.workouts.add({ name: name, muscle: IT.$('#w-muscle', m.body).value, date: date, duration: Math.round(dur), notes: IT.$('#w-notes', m.body).value.trim(), exercises: exercises });
      if (!saved) return;
      IT.toast('Entrenamiento guardado');
      m.close();
      this.render(this.c);
    };
  }
};
