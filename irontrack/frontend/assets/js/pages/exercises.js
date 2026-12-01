IT.pages.exercises = {
  muscle: '',
  query: '',

  render(c) {
    this.c = c;
    c.innerHTML =
      '<header class="page-head"><div><p class="eyebrow">Biblioteca</p><h1>Ejercicios</h1><p class="sub">' + IT.exercises.length + ' ejercicios organizados por grupo muscular</p></div></header>' +
      '<div class="toolbar"><input type="search" id="ex-q" placeholder="Buscar ejercicio..." aria-label="Buscar ejercicio" value="' + IT.esc(this.query) + '"></div>' +
      '<div class="chips" id="ex-chips" style="margin-bottom:20px" role="group" aria-label="Filtrar por grupo muscular"></div>' +
      '<div class="ex-grid" id="ex-grid"></div>';

    const chips = IT.$('#ex-chips', c);
    chips.innerHTML = ['Todos'].concat(IT.MUSCLES).map(m => {
      const val = m === 'Todos' ? '' : m;
      return '<button class="chip' + (val === this.muscle ? ' active' : '') + '" data-m="' + val + '" aria-pressed="' + (val === this.muscle) + '">' + m + '</button>';
    }).join('');
    chips.onclick = e => {
      const b = e.target.closest('[data-m]');
      if (!b) return;
      this.muscle = b.dataset.m;
      IT.$$('.chip', chips).forEach(x => { const on = x.dataset.m === this.muscle; x.classList.toggle('active', on); x.setAttribute('aria-pressed', on); });
      this.grid();
    };
    IT.$('#ex-q', c).oninput = e => { this.query = e.target.value; this.grid(); };
    IT.$('#ex-grid', c).onclick = e => {
      const b = e.target.closest('[data-id]');
      if (b) this.detail(b.dataset.id);
    };
    this.grid();
  },

  grid() {
    const q = IT.slug(this.query).replace(/-/g, '');
    const list = IT.exercises.filter(e => (!this.muscle || e.muscle === this.muscle) &&
      (!q || IT.slug(e.name + e.equipment).replace(/-/g, '').indexOf(q) !== -1));
    const prs = IT.analytics.prs();
    IT.$('#ex-grid', this.c).innerHTML = list.length ? list.map(e => {
      const pr = prs[e.id];
      return '<button class="card hoverable ex-card" data-id="' + e.id + '"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><span class="badge">' + e.muscle + '</span>' +
        (pr ? '<span class="badge ok">' + IT.icon('trophy', 12) + ' ' + IT.fmtNum(pr.weight) + ' kg</span>' : '') + '</div>' +
        '<h3>' + IT.esc(e.name) + '</h3><p>' + IT.esc(e.equipment) + '</p><p class="rec">' + e.rec + '</p></button>';
    }).join('') : '<div class="empty" style="grid-column:1/-1"><h3>Sin resultados</h3><p>Prueba con otro nombre o grupo muscular.</p></div>';
  },

  detail(id) {
    const e = IT.exById(id);
    const hist = IT.analytics.history(id);
    const pr = IT.analytics.prs()[id];
    const m = IT.modal.open({
      title: e.name,
      html: '<span class="badge">' + e.muscle + '</span>' +
        '<p style="margin-top:14px">' + IT.esc(e.desc) + '</p>' +
        '<dl class="kv"><dt>Equipamiento</dt><dd>' + IT.esc(e.equipment) + '</dd><dt>Recomendado</dt><dd>' + e.rec + ' (series × repeticiones)</dd>' +
        '<dt>Marca personal</dt><dd>' + (pr ? '<b>' + IT.fmtNum(pr.weight) + ' kg × ' + pr.reps + '</b> · ' + IT.fmtDate(pr.date) : 'Todavía sin registros') + '</dd></dl>' +
        '<p class="field-label" style="margin-bottom:8px">Evolución</p><div class="chart" id="ex-ch"></div>' +
        (hist.length ? '<div class="table-wrap" style="margin-top:16px"><table><thead><tr><th>Fecha</th><th>Mejor serie</th><th>Volumen</th></tr></thead><tbody>' +
          hist.slice().reverse().slice(0, 8).map(h => '<tr><td>' + IT.fmtDate(h.date) + '</td><td>' + IT.fmtNum(h.weight) + ' kg × ' + h.reps + (pr && h.date === pr.date && h.weight === pr.weight ? ' <span class="badge">PR</span>' : '') + '</td><td>' + IT.fmtNum(h.volume) + ' kg</td></tr>').join('') +
          '</tbody></table></div>' : '')
    });
    IT.charts.line(IT.$('#ex-ch', m.body), hist.map(h => ({ label: IT.fmtDate(h.date, { day: 'numeric', month: 'short' }), value: h.weight })), { unit: 'kg', label: 'Evolución del peso máximo', empty: 'Registra este ejercicio al menos dos veces para ver tu evolución.' });
  }
};
