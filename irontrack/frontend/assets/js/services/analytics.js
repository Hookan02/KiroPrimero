/* Cálculos sobre los datos: volumen, récords, historial, semanas... */
IT.analytics = {
  // Series válidas: las marcadas como hechas (o sin marca) con repeticiones
  validSets(ex) { return (ex.sets || []).filter(s => s.done !== false && Number(s.reps) > 0); },

  // Volumen = suma de repeticiones x peso
  volume(w) {
    let v = 0;
    (w.exercises || []).forEach(e => this.validSets(e).forEach(s => { v += Number(s.reps) * (Number(s.weight) || 0); }));
    return v;
  },
  setCount(w) { return (w.exercises || []).reduce((a, e) => a + this.validSets(e).length, 0); },

  sortedWorkouts() { return IT.db.workouts.all().sort((a, b) => a.date.localeCompare(b.date)); },

  // Mejor serie de cada ejercicio (mayor peso; a igualdad, más repeticiones)
  prs(workouts) {
    const map = {};
    (workouts || this.sortedWorkouts()).forEach(w => (w.exercises || []).forEach(e => {
      this.validSets(e).forEach(s => {
        const weight = Number(s.weight) || 0, reps = Number(s.reps);
        const cur = map[e.exId];
        if (!cur || weight > cur.weight || (weight === cur.weight && reps > cur.reps)) {
          map[e.exId] = { exId: e.exId, name: e.name, weight: weight, reps: reps, date: w.date };
        }
      });
    }));
    return map;
  },

  // Mejor serie por fecha para un ejercicio (orden cronológico)
  history(exId) {
    const out = [];
    this.sortedWorkouts().forEach(w => (w.exercises || []).forEach(e => {
      if (e.exId !== exId) return;
      const sets = this.validSets(e);
      if (!sets.length) return;
      let best = sets[0];
      sets.forEach(s => { if ((Number(s.weight) || 0) > (Number(best.weight) || 0)) best = s; });
      out.push({ date: w.date, weight: Number(best.weight) || 0, reps: Number(best.reps), volume: sets.reduce((a, s) => a + Number(s.reps) * (Number(s.weight) || 0), 0) });
    }));
    return out;
  },

  // Último rendimiento registrado de un ejercicio
  last(exId) {
    const h = this.history(exId);
    return h.length ? h[h.length - 1] : null;
  },

  // Entrenamientos agrupados por semana (las últimas n, de la más antigua a la actual)
  weeks(n) {
    const start = IT.startOfWeek(new Date());
    const all = IT.db.workouts.all();
    const out = [];
    for (let i = n - 1; i >= 0; i--) {
      const s = IT.addDays(start, -7 * i), e = IT.addDays(s, 7);
      out.push({
        start: s,
        label: s.getDate() + '/' + (s.getMonth() + 1),
        workouts: all.filter(w => { const d = IT.parseDate(w.date); return d >= s && d < e; })
      });
    }
    return out;
  },

  // Entrenamientos de la semana que empieza en `start`
  inWeek(workouts, start) {
    const end = IT.addDays(start, 7);
    return workouts.filter(w => { const d = IT.parseDate(w.date); return d >= start && d < end; });
  },

  latestBody(field) {
    const list = IT.db.body.all().filter(b => b[field] != null).sort((a, b) => b.date.localeCompare(a.date));
    return list[0] || null;
  }
};
