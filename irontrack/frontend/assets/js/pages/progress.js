IT.pages.progress = {
  metric: 'weight',
  METRICS: {
    weight: { label: 'Peso', unit: 'kg' },
    fat: { label: 'Grasa', unit: '%' },
    waist: { label: 'Cintura', unit: 'cm' },
    chest: { label: 'Pecho', unit: 'cm' },
    arms: { label: 'Brazos', unit: 'cm' },
    legs: { label: 'Piernas', unit: 'cm' }
  },
  photo: null, // foto pendiente de guardar (dataURL)

  render(c) {
    this.c = c;
    this.photo = null;
    const M = this.METRICS;
    const list = IT.db.body.all().sort((a, b) => b.date.localeCompare(a.date));

    c.innerHTML =
      '<header class="page-head"><div><p class="eyebrow">Evolución</p><h1>Progreso físico</h1></div></header>' +
      '<div class="grid-2">' +
        '<section class="card"><div class="card-title"><h2>Nuevo registro</h2></div>' +
          '<form id="bform" novalidate>' +
            '<div class="grid-fields"><div class="field"><label for="b-date">Fecha</label><input type="date" id="b-date" value="' + IT.today() + '" max="' + IT.today() + '"></div>' +
            '<div class="field"><label for="b-weight">Peso (kg)</label><input type="number" id="b-weight" step="0.1" min="20" max="300" inputmode="decimal"></div>' +
            '<div class="field"><label for="b-fat">Grasa corporal (%) <span class="muted">opcional</span></label><input type="number" id="b-fat" step="0.1" min="2" max="70" inputmode="decimal"></div></div>' +
            '<div class="grid-fields"><div class="field"><label for="b-waist">Cintura (cm)</label><input type="number" id="b-waist" step="0.1" min="30" max="250" inputmode="decimal"></div>' +
            '<div class="field"><label for="b-chest">Pecho (cm)</label><input type="number" id="b-chest" step="0.1" min="30" max="250" inputmode="decimal"></div>' +
            '<div class="field"><label for="b-arms">Brazos (cm)</label><input type="number" id="b-arms" step="0.1" min="10" max="100" inputmode="decimal"></div>' +
            '<div class="field"><label for="b-legs">Piernas (cm)</label><input type="number" id="b-legs" step="0.1" min="20" max="150" inputmode="decimal"></div></div>' +
            '<div class="field"><label for="b-photo">Foto de evolución <span class="muted">opcional</span></label><input type="file" id="b-photo" accept="image/*"><div id="b-prev" class="muted" style="font-size:13px"></div></div>' +
            '<p class="form-error" role="alert"></p>' +
            '<div class="form-actions"><button type="submit" class="btn btn-primary">' + IT.icon('plus', 18) + ' Guardar registro</button></div>' +
          '</form></section>' +
        '<section class="card"><div class="card-title"><h2>Evolución</h2></div>' +
          '<div class="chips" id="b-tabs" style="margin-bottom:16px" role="group" aria-label="Métrica">' +
          Object.keys(M).map(k => '<button class="chip' + (k === this.metric ? ' active' : '') + '" data-k="' + k + '" aria-pressed="' + (k === this.metric) + '">' + M[k].label + '</button>').join('') + '</div>' +
          '<div class="chart" id="b-chart"></div></section>' +
      '</div>' +

      '<section class="card" style="margin-bottom:16px"><div class="card-title"><h2>Comparar fechas</h2></div>' +
        (list.length >= 2 ? '<div class="grid-fields"><div class="field"><label for="c-a">Desde</label><select id="c-a">' + opts(list, list.length - 1) + '</select></div>' +
          '<div class="field"><label for="c-b">Hasta</label><select id="c-b">' + opts(list, 0) + '</select></div></div><div id="c-out"></div>'
          : '<p class="muted">Necesitas al menos dos registros para comparar.</p>') + '</section>' +

      '<section class="card"><div class="card-title"><h2>Historial</h2></div>' +
        (list.length ? '<div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Peso</th><th>Grasa</th><th>Cintura</th><th>Pecho</th><th>Brazos</th><th>Piernas</th><th></th></tr></thead><tbody>' +
          list.map(b => '<tr><td>' + IT.fmtDate(b.date) + (b.photo ? ' ' + IT.icon('camera', 14) : '') + '</td>' + ['weight', 'fat', 'waist', 'chest', 'arms', 'legs'].map(k => '<td>' + (b[k] != null ? IT.fmtNum(b[k]) : '—') + '</td>').join('') +
            '<td><button class="icon-btn danger" data-del="' + b.id + '" aria-label="Eliminar registro del ' + IT.fmtDate(b.date) + '">' + IT.icon('trash', 16) + '</button></td></tr>').join('') +
          '</tbody></table></div>' : '<p class="muted">Todavía no hay registros. Guarda el primero con el formulario.</p>') + '</section>' +

      (list.some(b => b.photo) ? '<section class="card" style="margin-top:16px"><div class="card-title"><h2>Fotos</h2></div><div class="photo-gallery">' +
        list.filter(b => b.photo).map(b => '<figure><img src="' + b.photo + '" alt="Foto del ' + IT.fmtDate(b.date) + '" loading="lazy"><figcaption>' + IT.fmtDate(b.date, { day: 'numeric', month: 'short', year: '2-digit' }) + '</figcaption></figure>').join('') + '</div></section>' : '');

    function opts(l, sel) { return l.map((b, i) => '<option value="' + b.id + '"' + (i === sel ? ' selected' : '') + '>' + IT.fmtDate(b.date) + '</option>').join(''); }

    this.chart();
    if (list.length >= 2) {
      const a = IT.$('#c-a', c), b = IT.$('#c-b', c);
      const go = () => this.compare(a.value, b.value);
      a.onchange = go; b.onchange = go; go();
    }

    IT.$('#b-tabs', c).onclick = e => {
      const t = e.target.closest('[data-k]');
      if (!t) return;
      this.metric = t.dataset.k;
      IT.$$('#b-tabs .chip', c).forEach(x => { const on = x.dataset.k === this.metric; x.classList.toggle('active', on); x.setAttribute('aria-pressed', on); });
      this.chart();
    };

    IT.$('#b-photo', c).onchange = async e => {
      const f = e.target.files[0], prev = IT.$('#b-prev', c);
      this.photo = null; prev.textContent = '';
      if (!f) return;
      if (!/^image\//.test(f.type)) { prev.textContent = 'El archivo no es una imagen.'; e.target.value = ''; return; }
      try { this.photo = await this.compress(f); prev.textContent = 'Foto lista para guardar.'; }
      catch (err) { prev.textContent = 'No se pudo leer la imagen.'; }
    };

    IT.$('#bform', c).onsubmit = e => { e.preventDefault(); this.save(); };

    c.onclick = async e => {
      const d = e.target.closest('[data-del]');
      if (d && await IT.modal.confirm('¿Eliminar este registro?')) { IT.db.body.remove(d.dataset.del); IT.toast('Registro eliminado', 'info'); this.render(c); }
    };
  },

  save() {
    const c = this.c, err = IT.$('.form-error', c);
    const v = id => IT.num(IT.$('#b-' + id, c).value);
    const rec = { date: IT.$('#b-date', c).value, weight: v('weight'), fat: v('fat'), waist: v('waist'), chest: v('chest'), arms: v('arms'), legs: v('legs'), photo: this.photo };
    const ranges = { weight: [20, 300, 'El peso'], fat: [2, 70, 'La grasa corporal'], waist: [30, 250, 'La cintura'], chest: [30, 250, 'El pecho'], arms: [10, 100, 'Los brazos'], legs: [20, 150, 'Las piernas'] };
    if (!rec.date) { err.textContent = 'Elige una fecha.'; return; }
    if (rec.date > IT.today()) { err.textContent = 'La fecha no puede ser futura.'; return; }
    if (!Object.keys(ranges).some(k => rec[k] != null) && !rec.photo) { err.textContent = 'Introduce al menos un dato o una foto.'; return; }
    for (const k of Object.keys(ranges)) {
      if (rec[k] != null && (rec[k] < ranges[k][0] || rec[k] > ranges[k][1])) { err.textContent = ranges[k][2] + ' debe estar entre ' + ranges[k][0] + ' y ' + ranges[k][1] + '.'; return; }
    }
    // Si ya hay un registro ese día, se fusiona para no duplicar fechas
    const same = IT.db.body.all().find(b => b.date === rec.date);
    if (same) {
      const merged = Object.assign({}, same);
      Object.keys(rec).forEach(k => { if (rec[k] != null) merged[k] = rec[k]; });
      if (!IT.db.body.update(same.id, merged)) return;
    } else if (!IT.db.body.add(rec)) return;
    IT.toast('Registro guardado');
    this.render(c);
  },

  chart() {
    const k = this.metric, m = this.METRICS[k];
    const data = IT.db.body.all().filter(b => b[k] != null).sort((a, b) => a.date.localeCompare(b.date))
      .map(b => ({ label: IT.fmtDate(b.date, { day: 'numeric', month: 'short' }), value: b[k] }));
    IT.charts.line(IT.$('#b-chart', this.c), data, { unit: m.unit, label: 'Evolución de ' + m.label.toLowerCase(), empty: 'Registra al menos dos valores de ' + m.label.toLowerCase() + ' para ver la gráfica.' });
  },

  compare(idA, idB) {
    const A = IT.db.body.get(idA), B = IT.db.body.get(idB), out = IT.$('#c-out', this.c);
    if (!A || !B) return;
    const rows = Object.keys(this.METRICS).map(k => {
      const m = this.METRICS[k];
      if (A[k] == null || B[k] == null) return '<tr><td>' + m.label + '</td><td>' + (A[k] != null ? IT.fmtNum(A[k]) : '—') + '</td><td>' + (B[k] != null ? IT.fmtNum(B[k]) : '—') + '</td><td class="muted">—</td></tr>';
      const d = Math.round((B[k] - A[k]) * 10) / 10;
      return '<tr><td>' + m.label + '</td><td>' + IT.fmtNum(A[k]) + ' ' + m.unit + '</td><td>' + IT.fmtNum(B[k]) + ' ' + m.unit + '</td><td><b>' + (d > 0 ? '+' : '') + IT.fmtNum(d) + ' ' + m.unit + '</b></td></tr>';
    }).join('');
    const ph = r => '<div class="photo-box">' + (r.photo ? '<img src="' + r.photo + '" alt="Foto del ' + IT.fmtDate(r.date) + '">' : 'Sin foto') + '</div>';
    out.innerHTML = '<div class="table-wrap"><table><thead><tr><th>Medida</th><th>' + IT.fmtDate(A.date, { day: 'numeric', month: 'short' }) + '</th><th>' + IT.fmtDate(B.date, { day: 'numeric', month: 'short' }) + '</th><th>Cambio</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      ((A.photo || B.photo) ? '<div class="compare-grid">' + ph(A) + ph(B) + '</div>' : '');
  },

  // Reduce la foto para que quepa en el almacenamiento del navegador
  compress(file, max) {
    max = max || 720;
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onerror = reject;
      r.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const k = Math.min(1, max / Math.max(img.width, img.height));
          const cv = document.createElement('canvas');
          cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          resolve(cv.toDataURL('image/jpeg', 0.72));
        };
        img.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }
};
