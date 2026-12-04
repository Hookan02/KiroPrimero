/* Gráficas en SVG propio (sin librerías externas). Se adaptan al ancho del contenedor. */
IT.charts = (function () {
  const W = 640, H = 240, P = { t: 14, r: 12, b: 28, l: 44 };
  let gid = 0;

  function niceMax(v) {
    if (v <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    const n = v / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
  }
  function empty(el, msg) { el.innerHTML = '<div class="chart-empty">' + IT.esc(msg || 'Aún no hay datos para mostrar') + '</div>'; }
  const f = n => IT.fmtNum(Math.round(n * 10) / 10);

  // Barras verticales. data: [{label, value}]
  function bar(el, data, o) {
    o = o || {};
    if (!data.length || data.every(d => !d.value)) return empty(el, o.empty);
    const max = niceMax(Math.max.apply(null, data.map(d => d.value)));
    const iw = W - P.l - P.r, ih = H - P.t - P.b, step = iw / data.length, bw = Math.min(40, step * 0.6);
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + IT.esc(o.label || 'Gráfica de barras') + '">';
    for (let i = 0; i <= 4; i++) {
      const y = P.t + ih - (ih * i) / 4;
      s += '<line class="g" x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + y + '" y2="' + y + '"/>' +
        '<text x="' + (P.l - 8) + '" y="' + (y + 4) + '" text-anchor="end">' + f((max * i) / 4) + '</text>';
    }
    const every = data.length > 14 ? 3 : data.length > 8 ? 2 : 1;
    data.forEach((d, i) => {
      const h = (ih * d.value) / max, x = P.l + step * i + (step - bw) / 2;
      if (d.value > 0) {
        s += '<rect class="chart-bar" style="animation-delay:' + i * 40 + 'ms" x="' + x + '" y="' + (P.t + ih - h) + '" width="' + bw + '" height="' + h + '" rx="3">' +
          '<title>' + IT.esc(d.label) + ': ' + f(d.value) + (o.unit ? ' ' + o.unit : '') + '</title></rect>';
      }
      if (i % every === 0) s += '<text x="' + (x + bw / 2) + '" y="' + (H - 8) + '" text-anchor="middle">' + IT.esc(d.label) + '</text>';
    });
    el.innerHTML = s + '</svg>';
  }

  // Línea con área. data: [{label, value}]
  function line(el, data, o) {
    o = o || {};
    if (data.length < 2) return empty(el, o.empty || 'Necesitas al menos 2 registros para ver la evolución');
    const vals = data.map(d => d.value);
    let min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
    if (min === max) { min -= 1; max += 1; }
    const pad = (max - min) * 0.15; min -= pad; max += pad;
    const iw = W - P.l - P.r, ih = H - P.t - P.b;
    const X = i => P.l + (iw * i) / (data.length - 1);
    const Y = v => P.t + ih - (ih * (v - min)) / (max - min);
    const id = 'lg' + (++gid);
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + IT.esc(o.label || 'Gráfica de evolución') + '">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--accent)" stop-opacity=".35"/><stop offset="1" style="stop-color:var(--accent)" stop-opacity="0"/></linearGradient></defs>';
    for (let i = 0; i <= 4; i++) {
      const v = min + ((max - min) * i) / 4, y = Y(v);
      s += '<line class="g" x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + y + '" y2="' + y + '"/>' +
        '<text x="' + (P.l - 8) + '" y="' + (y + 4) + '" text-anchor="end">' + f(v) + '</text>';
    }
    const pts = data.map((d, i) => X(i) + ',' + Y(d.value)).join(' ');
    s += '<polygon points="' + P.l + ',' + (P.t + ih) + ' ' + pts + ' ' + (W - P.r) + ',' + (P.t + ih) + '" fill="url(#' + id + ')"/>';
    s += '<polyline class="chart-line" points="' + pts + '"/>';
    const every = data.length > 10 ? Math.ceil(data.length / 6) : 1;
    data.forEach((d, i) => {
      s += '<circle class="chart-dot" cx="' + X(i) + '" cy="' + Y(d.value) + '" r="4"><title>' + IT.esc(d.label) + ': ' + f(d.value) + (o.unit ? ' ' + o.unit : '') + '</title></circle>';
      if (i % every === 0 || i === data.length - 1) s += '<text x="' + X(i) + '" y="' + (H - 8) + '" text-anchor="middle">' + IT.esc(d.label) + '</text>';
    });
    el.innerHTML = s + '</svg>';
  }

  // Barras horizontales (HTML). data: [{label, value}]
  function hbar(el, data, o) {
    o = o || {};
    if (!data.length) return empty(el, o.empty);
    const max = Math.max.apply(null, data.map(d => d.value)) || 1;
    el.innerHTML = data.map(d =>
      '<div class="hbar-row"><span class="name" title="' + IT.esc(d.label) + '">' + IT.esc(d.label) + '</span>' +
      '<div class="bar"><i style="width:' + Math.round((d.value / max) * 100) + '%"></i></div>' +
      '<span class="val">' + f(d.value) + (o.unit || '') + '</span></div>'
    ).join('');
  }

  return { bar: bar, line: line, hbar: hbar };
})();
