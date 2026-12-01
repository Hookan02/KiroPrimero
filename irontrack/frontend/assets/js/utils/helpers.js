/* Utilidades generales. Todo cuelga del objeto global IT para evitar choques de nombres. */
window.IT = { pages: {} };

IT.$ = (sel, root) => (root || document).querySelector(sel);
IT.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

// Escapa texto antes de meterlo en HTML (evita que un nombre con "<" rompa la página)
IT.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

IT.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
IT.pad = n => String(n).padStart(2, '0');

// Fechas: se guardan como texto 'AAAA-MM-DD' para evitar problemas de zona horaria
IT.toISO = d => d.getFullYear() + '-' + IT.pad(d.getMonth() + 1) + '-' + IT.pad(d.getDate());
IT.today = () => IT.toISO(new Date());
IT.parseDate = s => { const p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
IT.fmtDate = (s, opts) => IT.parseDate(s).toLocaleDateString('es-ES', opts || { day: 'numeric', month: 'short', year: 'numeric' });
IT.addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
IT.startOfWeek = d => { // lunes
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
};

IT.fmtNum = n => Number(n).toLocaleString('es-ES', { maximumFractionDigits: 1 });
IT.fmtDur = min => {
  min = Math.round(min);
  if (min < 60) return min + ' min';
  const h = Math.floor(min / 60), m = min % 60;
  return h + ' h' + (m ? ' ' + m + ' min' : '');
};
IT.fmtClock = sec => {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return (h ? h + ':' + IT.pad(m) : m) + ':' + IT.pad(s);
};

// Convierte un valor de input a número (acepta coma decimal). Devuelve null si está vacío o no es válido.
IT.num = v => {
  if (v === '' || v == null) return null;
  const n = Number(String(v).replace(',', '.'));
  return isFinite(n) ? n : null;
};

IT.go = hash => { location.hash = hash; };
