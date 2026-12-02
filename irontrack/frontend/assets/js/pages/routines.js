IT.pages.routines = {
  render(c) {
    this.c = c;
    const list = IT.db.routines.all().sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || a.name.localeCompare(b.name));

    c.innerHTML =
      '<header class="page-head"><div><p class="eyebrow">Planificación</p><h1>Rutinas</h1></div>' +
      '<div class="head-actions"><button class="btn btn-ghost" data-act="new">' + IT.icon('plus', 18) + ' Nueva rutina</button>' +
      '<button class="btn btn-primary" data-act="wizard">' + IT.icon('target', 18) + ' Crear plan con asistente</button></div></header>' +
      (list.length ? '<div class="ex-grid" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">' + list.map(card).join('') + '</div>' :
        '<div class="empty"><h3>Aún no tienes rutinas</h3><p>Deja que el asistente te diseñe un plan según tu objetivo, o crea una rutina a mano por días y úsala en el modo Entrenar.</p>' +
        '<div class="head-actions" style="justify-content:center"><button class="btn btn-primary" data-act="wizard">Crear plan con asistente</button>' +
        '<button class="btn btn-ghost" data-act="new">Crear rutina a mano</button></div></div>');

    c.onclick = async e => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const id = b.dataset.id, a = b.dataset.act;
      if (a === 'new') this.edit();
      if (a === 'wizard') IT.planWizard.open(() => this.render(c));
      if (a === 'guide') {
        const r = IT.db.routines.get(id);
        IT.modal.open({ title: 'Guía del plan', html: '<ol class="steps">' + r.guide.map(l => '<li>' + IT.esc(l) + '</li>').join('') + '</ol>' });
      }
      if (a === 'edit') this.edit(IT.db.routines.get(id));
      if (a === 'fav') { const r = IT.db.routines.get(id); IT.db.routines.update(id, { fav: !r.fav }); IT.toast(r.fav ? 'Quitada de favoritas' : 'Añadida a favoritas', 'info'); this.render(c); }
      if (a === 'del') {
        if (await IT.modal.confirm('¿Eliminar la rutina "' + IT.db.routines.get(id).name + '"?')) { IT.db.routines.remove(id); IT.toast('Rutina eliminada', 'info'); this.render(c); }
      }
      if (a === 'use') { IT.store.set('trainPick', { routineId: id, day: Number(b.dataset.day || 0) }); IT.go('#/train'); }
    };

    function card(r) {
      return '<article class="card hoverable"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px"><h3>' + IT.esc(r.name) + '</h3>' +
        '<button class="icon-btn' + (r.fav ? ' fav' : '') + '" data-act="fav" data-id="' + r.id + '" aria-pressed="' + !!r.fav + '" aria-label="' + (r.fav ? 'Quitar de favoritas' : 'Marcar como favorita') + '">' +
        IT.icon('star', 20).replace('fill="none"', 'fill="' + (r.fav ? 'currentColor' : 'none') + '"') + '</button></div>' +
        (r.plan ? '<p class="muted" style="font-size:13px;margin-top:4px">' + IT.esc(IT.planner.GOALS[r.plan.goal] ? IT.planner.GOALS[r.plan.goal].short : '') + ' · ' + r.plan.days + ' días · ' + (r.plan.equip === 'gym' ? 'Gimnasio' : 'En casa') + (r.plan.focus && r.plan.focus.length ? ' · Prioridad: ' + IT.esc(r.plan.focus.join(', ')) : '') + '</p>' : '') +
        '<div class="routine-days">' + r.days.map((d, i) => '<div><b>' + IT.esc(d.name) + '</b> · ' + d.items.length + ' ejercicios ' +
          '<button class="btn btn-ghost btn-sm" style="margin-left:6px" data-act="use" data-id="' + r.id + '" data-day="' + i + '" aria-label="Entrenar ' + IT.esc(d.name) + '">' + IT.icon('play', 12) + '</button></div>').join('') + '</div>' +
        '<div class="routine-actions">' + (r.guide ? '<button class="btn btn-ghost btn-sm" data-act="guide" data-id="' + r.id + '">' + IT.icon('book', 14) + ' Guía</button>' : '') + '<span class="spacer"></span>' +
        '<button class="icon-btn" data-act="edit" data-id="' + r.id + '" aria-label="Editar rutina">' + IT.icon('edit', 18) + '</button>' +
        '<button class="icon-btn danger" data-act="del" data-id="' + r.id + '" aria-label="Eliminar rutina">' + IT.icon('trash', 18) + '</button></div></article>';
    }
  },

  // Crear o editar una rutina
  edit(routine) {
    const isNew = !routine;
    const row = (it) => {
      it = it || {};
      const ex = it.exId ? IT.exById(it.exId) : null;
      return '<div class="item-row" data-item data-rest="' + (it.rest || '') + '" data-range="' + IT.esc(it.range || '') + '" data-priority="' + (it.priority ? '1' : '') + '"><select data-f="ex" aria-label="Ejercicio">' + IT.exOptions(it.exId) + '</select>' +
        '<input type="number" data-f="sets" min="1" max="20" value="' + (it.sets || (ex ? ex.defSets : 3)) + '" aria-label="Series">' +
        '<span class="muted" style="text-align:center">×</span>' +
        '<input type="number" data-f="reps" min="1" max="100" value="' + (it.reps || (ex ? ex.defReps : 10)) + '" aria-label="Repeticiones">' +
        '<span class="mv"><button type="button" class="icon-btn" data-mv="up" aria-label="Subir">' + IT.icon('up', 16) + '</button>' +
        '<button type="button" class="icon-btn" data-mv="down" aria-label="Bajar">' + IT.icon('down', 16) + '</button>' +
        '<button type="button" class="icon-btn danger" data-rm-item aria-label="Quitar">' + IT.icon('x', 16) + '</button></span></div>';
    };
    const day = d => {
      d = d || { name: '', items: [{}] };
      return '<div class="day-block" data-day><div class="day-head"><input type="text" data-f="dayname" maxlength="40" placeholder="Nombre del día (ej: Pecho y tríceps)" aria-label="Nombre del día" value="' + IT.esc(d.name) + '">' +
        '<button type="button" class="icon-btn danger" data-rm-day aria-label="Quitar día">' + IT.icon('trash', 18) + '</button></div>' +
        '<div data-items>' + d.items.map(row).join('') + '</div>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-add-item>' + IT.icon('plus', 16) + ' Ejercicio</button></div>';
    };

    const m = IT.modal.open({
      title: isNew ? 'Nueva rutina' : 'Editar rutina', wide: true,
      html: '<form id="rform" novalidate><div class="field"><label for="r-name">Nombre de la rutina</label><input type="text" id="r-name" maxlength="50" placeholder="Ej: Empuje / Tirón / Pierna" value="' + IT.esc(routine ? routine.name : '') + '"></div>' +
        '<label class="check" style="margin-bottom:16px"><input type="checkbox" id="r-fav"' + (routine && routine.fav ? ' checked' : '') + '> Marcar como favorita</label>' +
        '<p class="field-label" style="margin-bottom:8px">Días de entrenamiento</p><div id="r-days">' + (routine ? routine.days.map(day).join('') : day()) + '</div>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-add-day style="margin-bottom:16px">' + IT.icon('plus', 16) + ' Añadir día</button>' +
        '<p class="form-error" role="alert"></p>' +
        '<div class="form-actions"><button type="button" class="btn btn-ghost" data-close>Cancelar</button><button type="submit" class="btn btn-primary">Guardar rutina</button></div></form>'
    });

    const days = IT.$('#r-days', m.body), err = IT.$('.form-error', m.body);
    m.body.addEventListener('click', e => {
      const t = e.target;
      if (t.closest('[data-add-day]')) days.insertAdjacentHTML('beforeend', day());
      const rmDay = t.closest('[data-rm-day]');
      if (rmDay) { if (IT.$$('[data-day]', days).length > 1) rmDay.closest('[data-day]').remove(); else err.textContent = 'La rutina necesita al menos un día.'; }
      const add = t.closest('[data-add-item]');
      if (add) IT.$('[data-items]', add.closest('[data-day]')).insertAdjacentHTML('beforeend', row());
      const rm = t.closest('[data-rm-item]');
      if (rm) { const items = rm.closest('[data-items]'); if (IT.$$('[data-item]', items).length > 1) rm.closest('[data-item]').remove(); else err.textContent = 'Cada día necesita al menos un ejercicio.'; }
      const mv = t.closest('[data-mv]');
      if (mv) {
        const r = mv.closest('[data-item]');
        if (mv.dataset.mv === 'up' && r.previousElementSibling) r.parentNode.insertBefore(r, r.previousElementSibling);
        if (mv.dataset.mv === 'down' && r.nextElementSibling) r.parentNode.insertBefore(r.nextElementSibling, r);
      }
    });

    IT.$('#rform', m.body).onsubmit = e => {
      e.preventDefault();
      const name = IT.$('#r-name', m.body).value.trim();
      if (!name) { err.textContent = 'Ponle un nombre a la rutina.'; return; }
      const out = [];
      for (const d of IT.$$('[data-day]', days)) {
        const dn = IT.$('[data-f=dayname]', d).value.trim();
        if (!dn) { err.textContent = 'Todos los días necesitan un nombre.'; return; }
        const items = [];
        for (const r of IT.$$('[data-item]', d)) {
          const sets = IT.num(IT.$('[data-f=sets]', r).value), reps = IT.num(IT.$('[data-f=reps]', r).value);
          if (!sets || sets < 1 || !reps || reps < 1) { err.textContent = 'Series y repeticiones deben ser al menos 1 (día "' + dn + '").'; return; }
          const item = { exId: IT.$('[data-f=ex]', r).value, sets: Math.round(sets), reps: Math.round(reps) };
          if (r.dataset.rest) item.rest = Number(r.dataset.rest);
          if (r.dataset.range) item.range = r.dataset.range;
          if (r.dataset.priority) item.priority = true;
          items.push(item);
        }
        out.push({ name: dn, items: items });
      }
      const data = { name: name, fav: IT.$('#r-fav', m.body).checked, days: out };
      if (isNew) IT.db.routines.add(data); else IT.db.routines.update(routine.id, data);
      IT.toast(isNew ? 'Rutina creada' : 'Rutina actualizada');
      m.close();
      this.render(this.c);
    };
  }
};
