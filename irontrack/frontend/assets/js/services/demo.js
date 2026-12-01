/* Datos de ejemplo para ver la app con contenido. Se pueden borrar desde el perfil. */
IT.seedDemo = function () {
  const days = {
    push: ['Press de banca', 'Press inclinado con mancuernas', 'Press militar', 'Extensión en polea'],
    pull: ['Dominadas', 'Remo con barra', 'Curl con barra'],
    legs: ['Sentadilla', 'Peso muerto rumano', 'Prensa de piernas']
  };
  const meta = {
    push: { name: 'Empuje · Pecho y hombros', muscle: 'Pecho' },
    pull: { name: 'Tirón · Espalda y bíceps', muscle: 'Espalda' },
    legs: { name: 'Pierna', muscle: 'Piernas' }
  };
  const base = {
    'Press de banca': 60, 'Press inclinado con mancuernas': 22, 'Press militar': 35, 'Extensión en polea': 25,
    'Dominadas': 0, 'Remo con barra': 55, 'Curl con barra': 30,
    'Sentadilla': 80, 'Peso muerto rumano': 70, 'Prensa de piernas': 140
  };
  const step = { 'Dominadas': 0, 'Prensa de piernas': 5, 'Sentadilla': 2.5, 'Peso muerto rumano': 2.5 };

  const workouts = [], body = [];
  const monday = IT.startOfWeek(new Date());
  const order = ['push', 'pull', 'legs'];
  let k = 0;

  for (let wk = 9; wk >= 0; wk--) {
    [0, 2, 4].forEach((off, di) => {
      const date = IT.addDays(monday, -7 * wk + off);
      if (date > new Date()) return;
      if (wk === 4 && di === 1) return; // un hueco realista
      const type = order[k++ % 3];
      const progress = 9 - wk;
      workouts.push({
        id: IT.uid(), name: meta[type].name, muscle: meta[type].muscle, date: IT.toISO(date),
        duration: 55 + ((progress + di) % 4) * 5, notes: '',
        exercises: days[type].map(n => {
          const ex = IT.exByName(n);
          const w = (base[n] || 0) + progress * (step[n] != null ? step[n] : 1.25);
          return {
            exId: ex.id, name: ex.name,
            sets: [0, 1, 2, 3].map(i => ({ reps: i === 3 ? 7 : 9 - (i > 1 ? 1 : 0), weight: w, rest: 90, done: true }))
          };
        })
      });
    });

    const d = IT.addDays(monday, -7 * wk);
    const p = 9 - wk;
    body.push({
      id: IT.uid(), date: IT.toISO(d), weight: Math.round((82 - p * 0.35) * 10) / 10,
      fat: Math.round((18.5 - p * 0.3) * 10) / 10, waist: Math.round((87 - p * 0.4) * 10) / 10,
      chest: Math.round((101 + p * 0.25) * 10) / 10, arms: Math.round((35 + p * 0.15) * 10) / 10,
      legs: Math.round((58 + p * 0.2) * 10) / 10, photo: null
    });
  }

  IT.db.workouts.replaceAll(workouts);
  IT.db.body.replaceAll(body);

  if (!IT.db.routines.all().length) {
    const item = (n, s, r) => ({ exId: IT.exByName(n).id, sets: s, reps: r });
    IT.db.routines.replaceAll([{
      id: IT.uid(), name: 'Empuje / Tirón / Pierna', fav: true,
      days: [
        { name: 'Día 1 · Empuje', items: [item('Press de banca', 4, 8), item('Press inclinado con mancuernas', 3, 10), item('Press militar', 3, 8), item('Extensión en polea', 3, 12)] },
        { name: 'Día 2 · Tirón', items: [item('Dominadas', 4, 8), item('Remo con barra', 4, 8), item('Curl con barra', 3, 10)] },
        { name: 'Día 3 · Pierna', items: [item('Sentadilla', 4, 6), item('Peso muerto rumano', 3, 10), item('Prensa de piernas', 3, 12)] }
      ]
    }]);
  }
  if (!IT.settings.get().targetWeight) IT.settings.set({ targetWeight: 78 });
};
